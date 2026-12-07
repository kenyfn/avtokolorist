import { useToasts } from "../../state/toastStore";
import { t } from "../../i18n";

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div className="toaster" aria-live="polite" aria-atomic="false">
      {toasts.map((item) => (
        <div key={item.id} className={`toast toast-${item.kind}`} role={item.kind === "error" ? "alert" : "status"}>
          <span>{item.text}</span>
          <button type="button" className="icon-btn" onClick={() => dismiss(item.id)} aria-label={t("Dismiss notification")}>
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
