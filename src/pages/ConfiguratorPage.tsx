import { useCallback, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { getModelOrDefault } from "../data/catalog";
import { FINISHES } from "../data/finishes";
import { PARTS } from "../data/parts";
import { findSwatchByHex } from "../data/colors";
import { effectivePaint, originalConfigFor } from "../domain/config";
import { describeCar } from "../domain/describe";
import { formatPhone } from "../domain/validation";
import { CarTab } from "../components/tabs/CarTab";
import { ColorTab } from "../components/tabs/ColorTab";
import { FinishTab } from "../components/tabs/FinishTab";
import { PartsTab } from "../components/tabs/PartsTab";
import { SaveTab } from "../components/tabs/SaveTab";
import { Swatch } from "../components/ui/Swatch";
import { ErrorBoundary } from "../components/ui/ErrorBoundary";
import { CarViewer } from "../three/CarViewer";
import { useConfigurator, type TabId } from "../state/configuratorStore";
import { toast } from "../state/toastStore";
import { useUi, viewerRef } from "../state/uiStore";

const TABS: { id: TabId; label: string; step: number }[] = [
  { id: "car", label: "Автомобиль", step: 1 },
  { id: "color", label: "Цвет", step: 2 },
  { id: "finish", label: "Покрытие", step: 3 },
  { id: "parts", label: "Детали", step: 4 },
  { id: "save", label: "Сохранить", step: 5 },
];

export function ConfiguratorPage() {
  const s = useConfigurator();
  const { openSave, openLead } = useUi();
  const [autoRotate, setAutoRotate] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const shownConfig = useMemo(() => (s.compare ? originalConfigFor(s.config) : s.config), [s.compare, s.config]);
  const model = getModelOrDefault(s.config.carId);
  const paint = effectivePaint(s.config, s.target);
  const named = findSwatchByHex(paint.hex);

  const onSelectPart = useCallback(
    (part: typeof s.target) => {
      if (part && !s.config.parts[part]) s.setPartOverride(part, true);
      else s.setTarget(part);
      if (s.activeTab === "car" || s.activeTab === "save") s.setTab("parts");
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.config.parts, s.activeTab],
  );

  const onModelError = useCallback((msg: string) => toast.error(msg), []);

  const onTabKey = (e: KeyboardEvent, index: number) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (index + 1) % TABS.length;
    if (e.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = TABS.length - 1;
    if (next >= 0) {
      e.preventDefault();
      s.setTab(TABS[next].id);
      tabRefs.current[next]?.focus();
    }
  };

  const reset = () => {
    if (window.confirm("Сбросить цвета и покрытия к заводским для этой модели?")) {
      s.resetAll();
      toast.info("Настройки сброшены к заводскому цвету.");
    }
  };

  return (
    <div className="configurator">
      <section className="viewer" aria-label="3D-просмотр автомобиля">
        <ErrorBoundary
          resetKey={`${s.config.carId}-${s.config.bodyType}`}
          fallback={(_e, retry) => (
            <div className="viewer-fallback" role="alert">
              <strong>Не удалось отобразить 3D-сцену</strong>
              <p>Попробуйте обновить страницу. Остальные функции продолжают работать.</p>
              <button type="button" className="btn" onClick={retry}>
                Повторить
              </button>
            </div>
          )}
        >
          <CarViewer
            handleRef={viewerRef}
            config={shownConfig}
            selected={s.target}
            interactive={!s.compare}
            autoRotate={autoRotate}
            customModelUrl={s.customModel?.url ?? null}
            onSelect={onSelectPart}
            onModelError={onModelError}
          />
        </ErrorBoundary>

        {s.sharedFrom?.workspaceName && (
          <div className="shared-banner" role="note">
            <span>
              Вариант {s.sharedFrom.variantName ? `«${s.sharedFrom.variantName}» ` : ""}от <strong>{s.sharedFrom.workspaceName}</strong>
              {s.sharedFrom.workspacePhone ? ` · ${formatPhone(s.sharedFrom.workspacePhone)}` : ""}
            </span>
            <button type="button" className="icon-btn" onClick={s.clearShared} aria-label="Скрыть информацию о компании">
              ✕
            </button>
          </div>
        )}

        <div className="viewer-summary" aria-live="polite">
          <Swatch paint={s.compare ? shownConfig.paint : paint} size={36} />
          <div>
            <div className="viewer-summary-title">
              {s.compare ? (
                <>Оригинал: {model.originalPaintName}</>
              ) : (
                <>
                  {s.target ? `${PARTS[s.target].label}: ` : ""}
                  {named?.name ?? "Свой цвет"}
                </>
              )}
            </div>
            <div className="viewer-summary-sub">
              <code>{(s.compare ? shownConfig.paint : paint).hex.toUpperCase()}</code> ·{" "}
              {FINISHES[(s.compare ? shownConfig.paint : paint).finish].label}
            </div>
            <div className="viewer-summary-car">
              {describeCar(s.config)}
              {s.customModel ? " · своя модель" : model.demo ? " · демо-модель" : ""}
            </div>
          </div>
        </div>

        {s.compare && <div className="compare-badge">Режим сравнения: заводской цвет</div>}

        <div className="viewer-tools" role="toolbar" aria-label="Управление видом">
          <button type="button" className="tool-btn" onClick={() => viewerRef.current?.zoom(0.8)} aria-label="Приблизить">
            ＋
          </button>
          <button type="button" className="tool-btn" onClick={() => viewerRef.current?.zoom(1.25)} aria-label="Отдалить">
            −
          </button>
          <button type="button" className="tool-btn" onClick={() => viewerRef.current?.resetView()} aria-label="Сбросить ракурс">
            ⟲
          </button>
          <button
            type="button"
            className={`tool-btn${autoRotate ? " is-active" : ""}`}
            aria-pressed={autoRotate}
            onClick={() => setAutoRotate((v) => !v)}
            aria-label="Автоматическое вращение"
          >
            ↻
          </button>
        </div>
        <p className="viewer-hint" aria-hidden="true">
          Вращайте мышью или пальцем · колёсико/щипок — масштаб · клик по детали — выбрать
        </p>
      </section>

      <section className="panel" aria-label="Настройки">
        <div className="tabs" role="tablist" aria-label="Шаги настройки">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={s.activeTab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={s.activeTab === t.id ? 0 : -1}
              className={`tab${s.activeTab === t.id ? " is-active" : ""}`}
              onClick={() => s.setTab(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <span className="tab-step" aria-hidden="true">
                {t.step}
              </span>
              {t.label}
            </button>
          ))}
        </div>
        <div className="tab-panel" role="tabpanel" id={`panel-${s.activeTab}`} aria-labelledby={`tab-${s.activeTab}`}>
          {s.activeTab === "car" && <CarTab />}
          {s.activeTab === "color" && <ColorTab />}
          {s.activeTab === "finish" && <FinishTab />}
          {s.activeTab === "parts" && <PartsTab />}
          {s.activeTab === "save" && <SaveTab />}
        </div>

        <div className="action-bar">
          <button type="button" className="btn" onClick={reset}>
            Сбросить
          </button>
          <button
            type="button"
            className={`btn${s.compare ? " is-active" : ""}`}
            aria-pressed={s.compare}
            onClick={() => s.setCompare(!s.compare)}
          >
            {s.compare ? "Вернуть мой вариант" : "Сравнить с оригиналом"}
          </button>
          <button type="button" className="btn btn-primary" onClick={openSave}>
            Сохранить вариант
          </button>
          <button type="button" className="btn btn-accent" onClick={openLead}>
            Запросить расчёт
          </button>
        </div>
      </section>
    </div>
  );
}
