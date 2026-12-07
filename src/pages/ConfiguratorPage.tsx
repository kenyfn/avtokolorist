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
import { loc, t } from "../i18n";

const TABS: { id: TabId; label: () => string; step: number }[] = [
  { id: "car", label: () => t("Car"), step: 1 },
  { id: "color", label: () => t("Color"), step: 2 },
  { id: "finish", label: () => t("Finish"), step: 3 },
  { id: "parts", label: () => t("Parts"), step: 4 },
  { id: "save", label: () => t("Save"), step: 5 },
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
    if (window.confirm(t("Reset colors and finishes to the factory ones for this model?"))) {
      s.resetAll();
      toast.info(t("Settings reset to the factory color."));
    }
  };

  return (
    <div className="configurator">
      <section className="viewer" aria-label={t("3D car view")}>
        <ErrorBoundary
          resetKey={`${s.config.carId}-${s.config.bodyType}`}
          fallback={(_e, retry) => (
            <div className="viewer-fallback" role="alert">
              <strong>{t("Could not display the 3D scene")}</strong>
              <p>{t("Try reloading the page. Everything else still works.")}</p>
              <button type="button" className="btn" onClick={retry}>
                {t("Retry")}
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
              {s.sharedFrom.variantName
                ? t("Variant “{name}” from", { name: s.sharedFrom.variantName })
                : t("Variant from")}{" "}
              <strong>{s.sharedFrom.workspaceName}</strong>
              {s.sharedFrom.workspacePhone ? ` · ${formatPhone(s.sharedFrom.workspacePhone)}` : ""}
            </span>
            <button type="button" className="icon-btn" onClick={s.clearShared} aria-label={t("Hide company info")}>
              ✕
            </button>
          </div>
        )}

        <div className="viewer-summary" aria-live="polite">
          <Swatch paint={s.compare ? shownConfig.paint : paint} size={36} />
          <div>
            <div className="viewer-summary-title">
              {s.compare ? (
                <>{t("Original: {color}", { color: loc(model.originalPaintName) })}</>
              ) : (
                <>
                  {s.target ? `${PARTS[s.target].label}: ` : ""}
                  {named?.name ?? t("Custom color")}
                </>
              )}
            </div>
            <div className="viewer-summary-sub">
              <code>{(s.compare ? shownConfig.paint : paint).hex.toUpperCase()}</code> ·{" "}
              {FINISHES[(s.compare ? shownConfig.paint : paint).finish].label}
            </div>
            <div className="viewer-summary-car">
              {describeCar(s.config)}
              {s.customModel ? ` · ${t("own model")}` : model.demo ? ` · ${t("demo model")}` : ""}
            </div>
          </div>
        </div>

        {s.compare && <div className="compare-badge">{t("Compare mode: factory color")}</div>}

        <div className="viewer-tools" role="toolbar" aria-label={t("View controls")}>
          <button type="button" className="tool-btn" onClick={() => viewerRef.current?.zoom(0.8)} aria-label={t("Zoom in")}>
            ＋
          </button>
          <button type="button" className="tool-btn" onClick={() => viewerRef.current?.zoom(1.25)} aria-label={t("Zoom out")}>
            −
          </button>
          <button type="button" className="tool-btn" onClick={() => viewerRef.current?.resetView()} aria-label={t("Reset view")}>
            ⟲
          </button>
          <button
            type="button"
            className={`tool-btn${autoRotate ? " is-active" : ""}`}
            aria-pressed={autoRotate}
            onClick={() => setAutoRotate((v) => !v)}
            aria-label={t("Auto-rotate")}
          >
            ↻
          </button>
        </div>
        <p className="viewer-hint" aria-hidden="true">
          {t("Drag to rotate · scroll/pinch to zoom · click a part to select it")}
        </p>
      </section>

      <section className="panel" aria-label={t("Settings")}>
        <div className="tabs" role="tablist" aria-label={t("Setup steps")}>
          {TABS.map((tab, i) => (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`tab-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={s.activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              tabIndex={s.activeTab === tab.id ? 0 : -1}
              className={`tab${s.activeTab === tab.id ? " is-active" : ""}`}
              onClick={() => s.setTab(tab.id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <span className="tab-step" aria-hidden="true">
                {tab.step}
              </span>
              {tab.label()}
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
            {t("Reset")}
          </button>
          <button
            type="button"
            className={`btn${s.compare ? " is-active" : ""}`}
            aria-pressed={s.compare}
            onClick={() => s.setCompare(!s.compare)}
          >
            {s.compare ? t("Back to my variant") : t("Compare with original")}
          </button>
          <button type="button" className="btn btn-primary" onClick={openSave}>
            {t("Save variant")}
          </button>
          <button type="button" className="btn btn-accent" onClick={openLead}>
            {t("Request a quote")}
          </button>
        </div>
      </section>
    </div>
  );
}
