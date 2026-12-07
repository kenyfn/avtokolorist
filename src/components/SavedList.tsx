import { useNavigate } from "react-router-dom";
import { describeCar } from "../domain/describe";
import { can } from "../domain/permissions";
import type { SavedConfig } from "../domain/types";
import { formatPhone } from "../domain/validation";
import { useShare } from "../hooks/useShare";
import { api, errorMessage } from "../services";
import { useConfigurator } from "../state/configuratorStore";
import { useSession } from "../state/sessionStore";
import { toast } from "../state/toastStore";
import { useUi } from "../state/uiStore";
import { Swatch } from "./ui/Swatch";

/** Список сохранённых вариантов с действиями «Открыть», «Ссылка», «Удалить». */
export function SavedList({ items, compact }: { items: SavedConfig[]; compact?: boolean }) {
  const applyConfig = useConfigurator((s) => s.applyConfig);
  const setTab = useConfigurator((s) => s.setTab);
  const session = useSession((s) => s.session);
  const bumpSaved = useUi((s) => s.bumpSaved);
  const { copyLink } = useShare();
  const navigate = useNavigate();

  if (items.length === 0) {
    return <p className="muted empty">Пока нет сохранённых вариантов. Настройте цвет и нажмите «Сохранить вариант».</p>;
  }

  const open = (item: SavedConfig) => {
    applyConfig(item.config);
    setTab("color");
    navigate("/");
    toast.info(`Открыт вариант «${item.name}».`);
  };

  const remove = async (item: SavedConfig) => {
    if (!window.confirm(`Удалить вариант «${item.name}»? Это действие нельзя отменить.`)) return;
    try {
      await api.deleteConfig(item.id);
      bumpSaved();
      toast.success("Вариант удалён.");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const canDelete = (item: SavedConfig) =>
    !session || item.createdBy === session.user.id || can(session.user, "configs:delete-any");

  return (
    <ul className={`saved-list${compact ? " is-compact" : ""}`} role="list">
      {items.map((item) => (
        <li key={item.id} className="saved-item">
          {item.thumbnail ? (
            <img src={item.thumbnail} alt={`Превью: ${item.name}`} className="saved-thumb" loading="lazy" />
          ) : (
            <div className="saved-thumb saved-thumb-empty" aria-hidden="true">
              <Swatch paint={item.config.paint} size={44} />
            </div>
          )}
          <div className="saved-info">
            <strong>{item.name}</strong>
            <span className="small muted">{describeCar(item.config)}</span>
            {(item.clientName || item.clientPhone) && (
              <span className="small">
                Клиент: {item.clientName || "—"}
                {item.clientPhone ? `, ${formatPhone(item.clientPhone)}` : ""}
              </span>
            )}
            {item.note && <span className="small muted">{item.note}</span>}
            <span className="small muted">{new Date(item.createdAt).toLocaleString("ru-RU")}</span>
            <div className="row wrap">
              <button type="button" className="btn btn-sm" onClick={() => open(item)}>
                Открыть
              </button>
              <button type="button" className="btn btn-sm" onClick={() => copyLink(item.config, item.name)}>
                Ссылка клиенту
              </button>
              {canDelete(item) && (
                <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(item)}>
                  Удалить
                </button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
