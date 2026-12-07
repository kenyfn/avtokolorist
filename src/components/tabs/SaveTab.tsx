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
import { t } from "../../i18n";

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
      <section className="summary-card" aria-label={t("Current configuration")}>
        <h3>{t("Current variant")}</h3>
        <ul className="summary-lines">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <div className="row wrap">
          <button type="button" className="btn btn-primary" onClick={openSave}>
            {t("Save variant")}
          </button>
          <button type="button" className="btn" onClick={() => copyLink(config)}>
            {t("Copy link")}
          </button>
          {canNativeShare() && (
            <button type="button" className="btn" onClick={() => nativeShare(config)}>
              {t("Share…")}
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={async () => {
              if (await copyText(lines.join("\n"))) toast.success(t("Description copied."));
            }}
          >
            {t("Copy description")}
          </button>
          <button type="button" className="btn btn-accent" onClick={openLead}>
            {t("Request a quote")}
          </button>
        </div>
        {!session && (
          <p className="small muted">
            {t(
              "You are not signed in: variants are saved only in this browser. Companies can sign in to keep client variants in their workspace.",
            )}
          </p>
        )}
      </section>

      <section aria-label={t("Saved variants")}>
        <h3>{session ? t("Variants of “{company}”", { company: session.workspace.name }) : t("My saved variants")}</h3>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        {!items && !error && <p className="muted" role="status">{t("Loading…")}</p>}
        {items && <SavedList items={items} compact />}
      </section>
    </div>
  );
}
