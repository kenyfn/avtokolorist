import { availableParts, getModelOrDefault } from "../../data/catalog";
import { FINISHES } from "../../data/finishes";
import { PARTS } from "../../data/parts";
import { effectivePaint } from "../../domain/config";
import { useConfigurator } from "../../state/configuratorStore";
import { Swatch } from "../ui/Swatch";

export function PartsTab() {
  const { config, target, setTarget, setPartOverride, setTab, customModel } = useConfigurator();
  const parts = availableParts(getModelOrDefault(config.carId), config.bodyType);

  return (
    <div className="tab-body">
      <p className="small muted">
        Выберите деталь в списке или кликните по ней на 3D-модели. Деталь со своим цветом не меняется при смене основного цвета.
      </p>
      {customModel && (
        <p className="small warn">Для загруженной модели детали распознаются по именам материалов — часть из них может не найтись.</p>
      )}
      <ul className="part-list" role="list">
        <li>
          <button
            type="button"
            className={`part-row${target === null ? " is-active" : ""}`}
            aria-pressed={target === null}
            onClick={() => setTarget(null)}
          >
            <Swatch paint={config.paint} />
            <span className="part-text">
              <strong>Весь автомобиль (кузов)</strong>
              <span className="small muted">
                {config.paint.hex.toUpperCase()} · {FINISHES[config.paint.finish].label}
              </span>
            </span>
          </button>
        </li>
        {parts.map((p) => {
          const own = !!config.parts[p];
          const paint = effectivePaint(config, p);
          return (
            <li key={p} className="part-item">
              <button
                type="button"
                className={`part-row${target === p ? " is-active" : ""}`}
                aria-pressed={target === p}
                onClick={() => {
                  if (!own) setPartOverride(p, true);
                  else setTarget(p);
                }}
              >
                <Swatch paint={paint} />
                <span className="part-text">
                  <strong>{PARTS[p].label}</strong>
                  <span className="small muted">
                    {own ? `Свой цвет: ${paint.hex.toUpperCase()} · ${FINISHES[paint.finish].label}` : "Как кузов"} — {PARTS[p].hint}
                  </span>
                </span>
              </button>
              {own && (
                <div className="part-actions">
                  <button type="button" className="btn btn-sm" onClick={() => (setTarget(p), setTab("color"))}>
                    Цвет
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => (setTarget(p), setTab("finish"))}>
                    Покрытие
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setPartOverride(p, false)}
                    aria-label={`${PARTS[p].label}: вернуть цвет кузова`}
                  >
                    Как кузов
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
