import { useEffect, useState, type FormEvent } from "react";
import { describeCar, describePaint } from "../domain/describe";
import type { SavedConfig } from "../domain/types";
import { useShare } from "../hooks/useShare";
import { api, errorMessage } from "../services";
import { useConfigurator } from "../state/configuratorStore";
import { useSession } from "../state/sessionStore";
import { toast } from "../state/toastStore";
import { useUi, viewerRef } from "../state/uiStore";
import { Dialog } from "./ui/Dialog";
import { t } from "../i18n";

export function SaveDialog() {
  const { saveOpen, closeDialogs, bumpSaved } = useUi();
  const config = useConfigurator((s) => s.config);
  const session = useSession((s) => s.session);
  const { copyLink } = useShare();
  const [form, setForm] = useState({ name: "", clientName: "", clientPhone: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedConfig | null>(null);

  useEffect(() => {
    if (saveOpen) {
      setForm({ name: `${describeCar(config).split(",")[0]} — ${describePaint(config.paint).split(",")[0]}`, clientName: "", clientPhone: "", note: "" });
      setError(null);
      setSaved(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveOpen]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const thumbnail = viewerRef.current?.capture() ?? null;
      const item = await api.saveConfig({ ...form, config, thumbnail });
      setSaved(item);
      bumpSaved();
      toast.success(t("Variant saved."));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <Dialog open={saveOpen} title={t("Save variant")} onClose={closeDialogs}>
      {saved ? (
        <div className="stack">
          <p>
            {session
              ? t("Variant “{name}” saved to the “{company}” workspace.", { name: saved.name, company: session.workspace.name })
              : t("Variant “{name}” saved in this browser.", { name: saved.name })}
          </p>
          <div className="row wrap">
            <button type="button" className="btn btn-primary" onClick={() => copyLink(saved.config, saved.name)}>
              {t("Copy link for the client")}
            </button>
            <button type="button" className="btn" onClick={closeDialogs}>
              {t("Done")}
            </button>
          </div>
        </div>
      ) : (
        <form className="stack" onSubmit={submit} noValidate>
          <label className="field">
            <span>{t("Variant name *")}</span>
            <input value={form.name} onChange={set("name")} required maxLength={120} autoFocus />
          </label>
          {session && (
            <div className="grid-2">
              <label className="field">
                <span>{t("Client name")}</span>
                <input value={form.clientName} onChange={set("clientName")} maxLength={100} autoComplete="off" />
              </label>
              <label className="field">
                <span>{t("Client phone")}</span>
                <input value={form.clientPhone} onChange={set("clientPhone")} inputMode="tel" placeholder="+7 900 000-00-00" autoComplete="off" />
              </label>
            </div>
          )}
          <label className="field">
            <span>{t("Note")}</span>
            <textarea value={form.note} onChange={set("note")} rows={2} maxLength={500} />
          </label>
          <p className="small muted">{t("A snapshot of the current 3D view will be attached to the variant.")}</p>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="row">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? t("Saving…") : t("Save")}
            </button>
            <button type="button" className="btn btn-ghost" onClick={closeDialogs}>
              {t("Cancel")}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
