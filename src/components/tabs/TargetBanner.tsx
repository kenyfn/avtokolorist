import { PARTS } from "../../data/parts";
import { useConfigurator } from "../../state/configuratorStore";
import { t } from "../../i18n";

/** Показывает, к чему применяются изменения: ко всему авто или к выбранной детали. */
export function TargetBanner() {
  const { target, setTarget, setTab } = useConfigurator();
  if (!target) {
    return (
      <p className="target-banner">
        {t("Changes apply to the whole car.")}{" "}
        <button type="button" className="link-btn" onClick={() => setTab("parts")}>
          {t("Choose a part")}
        </button>
      </p>
    );
  }
  return (
    <p className="target-banner is-part">
      {t("Editing part:")} <strong>{PARTS[target].label}</strong>.{" "}
      <button type="button" className="link-btn" onClick={() => setTarget(null)}>
        {t("Back to the whole car")}
      </button>
    </p>
  );
}
