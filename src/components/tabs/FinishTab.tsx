import { FINISH_LIST } from "../../data/finishes";
import { effectivePaint } from "../../domain/config";
import { useConfigurator } from "../../state/configuratorStore";
import { TargetBanner } from "./TargetBanner";

export function FinishTab() {
  const { config, target, setFinish } = useConfigurator();
  const paint = effectivePaint(config, target);
  return (
    <div className="tab-body">
      <TargetBanner />
      <div className="finish-list" role="radiogroup" aria-label="Тип покрытия">
        {FINISH_LIST.map((f) => {
          const active = paint.finish === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`finish-card${active ? " is-active" : ""}`}
              onClick={() => setFinish(f.id)}
            >
              <span className="finish-preview" style={{ backgroundColor: paint.hex, backgroundImage: f.previewOverlay }} aria-hidden="true" />
              <span className="finish-text">
                <strong>{f.label}</strong>
                <span className="small muted">{f.description}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
