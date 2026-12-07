import { useEffect, useState } from "react";
import { describeConfig } from "../../domain/describe";
import type { SavedConfig } from "../../domain/types";
import { canNativeShare, copyText } from "../../lib/clipboard";
import { useShare } from "../../hooks/useShare";
import { api, errorMessage } from "../../services";
import { useConfigurator } from "../../state/configuratorStore";
import { useSession } from "../../state/sessionStore";
import { toast } from "../../state/toastStore";
import { useUi } from "../../state/uiStore";
import { SavedList } from "../SavedList";

export function SaveTab() {
  const config = useConfigurator((s) => s.config);
  const session = useSession((s) => s.session);
  const { openSave, openLead, savedVersion } = useUi();
  const { copyLink, nativeShare } = useShare();
  const [items, setItems] = useState<SavedConfig[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setError(null);
    api
      .listConfigs()
      .then((list) => alive && setItems(list))
      .catch((e) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [savedVersion, session]);

  const lines = describeConfig(config);

  return (
    <div className="tab-body">
      <section className="summary-card" aria-label="Текущая конфигурация">
        <h3>Текущий вариант</h3>
        <ul className="summary-lines">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <div className="row wrap">
          <button type="button" className="btn btn-primary" onClick={openSave}>
            Сохранить вариант
          </button>
          <button type="button" className="btn" onClick={() => copyLink(config)}>
            Скопировать ссылку
          </button>
          {canNativeShare() && (
            <button type="button" className="btn" onClick={() => nativeShare(config)}>
              Поделиться…
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              if (await copyText(lines.join("\n"))) toast.success("Описание скопировано.");
            }}
          >
            Копировать описание
          </button>
          <button type="button" className="btn btn-accent" onClick={openLead}>
            Запросить расчёт
          </button>
        </div>
        {!session && (
          <p className="small muted">
            Вы не вошли: варианты сохраняются только в этом браузере. Компании могут войти, чтобы хранить варианты клиентов в
            рабочем пространстве.
          </p>
        )}
      </section>

      <section aria-label="Сохранённые варианты">
        <h3>{session ? `Варианты компании «${session.workspace.name}»` : "Мои сохранённые варианты"}</h3>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        {!items && !error && <p className="muted" role="status">Загрузка…</p>}
        {items && <SavedList items={items} compact />}
      </section>
    </div>
  );
}
