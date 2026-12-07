import { PARTS } from "../../data/parts";
import { useConfigurator } from "../../state/configuratorStore";

/** Показывает, к чему применяются изменения: ко всему авто или к выбранной детали. */
export function TargetBanner() {
  const { target, setTarget, setTab } = useConfigurator();
  if (!target) {
    return (
      <p className="target-banner">
        Изменения применяются ко <strong>всему автомобилю</strong>.{" "}
        <button type="button" className="link-btn" onClick={() => setTab("parts")}>
          Выбрать деталь
        </button>
      </p>
    );
  }
  return (
    <p className="target-banner is-part">
      Редактируется деталь: <strong>{PARTS[target].label}</strong>.{" "}
      <button type="button" className="link-btn" onClick={() => setTarget(null)}>
        Перейти ко всему авто
      </button>
    </p>
  );
}
