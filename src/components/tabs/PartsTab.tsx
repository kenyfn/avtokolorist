import { availableParts, getModelOrDefault } from "../../data/catalog";
import { FINISHES } from "../../data/finishes";
import { PARTS } from "../../data/parts";
import { effectivePaint } from "../../domain/config";
import { useConfigurator } from "../../state/configuratorStore";
import { Swatch } from "../ui/Swatch";
import { t } from "../../i18n";

export function PartsTab() {
  const { config, target, setTarget, setPartOverride, setTab, customModel } = useConfigurator();
  const parts = availableParts(getModelOrDefault(config.carId), config.bodyType);

  return (
    <div className="tab-body">
      <p className="small muted">
        {t("Pick a part in the list or click it on the 3D model. A part with its own color keeps it when the main color changes.")}
      </p>
      {customModel && (
        <p className="small warn">
          {t("For an uploaded model, parts are detected by material names, so some may not be found.")}
        </p>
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
              <strong>{t("Whole car (body)")}</strong>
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
                    {own
                      ? t("Own color: {hex} · {finish}", { hex: paint.hex.toUpperCase(), finish: FINISHES[paint.finish].label })
                      : t("Same as body")}{" "}
                    — {PARTS[p].hint}
                  </span>
                </span>
              </button>
              {own && (
                <div className="part-actions">
                  <button type="button" className="btn btn-sm" onClick={() => (setTarget(p), setTab("color"))}>
                    {t("Color")}
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => (setTarget(p), setTab("finish"))}>
                    {t("Finish")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setPartOverride(p, false)}
                    aria-label={t("{part}: use the body color", { part: PARTS[p].label })}
                  >
                    {t("Same as body")}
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
