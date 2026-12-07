import { useEffect, useId, useState, type FormEvent } from "react";
import { describeCar, describeConfig } from "../domain/describe";
import type { Lead } from "../domain/types";
import { formatPhone, isEmail, normalizePhone, required } from "../domain/validation";
import { api, DEMO_WORKSPACE_ID, errorMessage } from "../services";
import { useConfigurator } from "../state/configuratorStore";
import { useSession } from "../state/sessionStore";
import { useUi } from "../state/uiStore";
import { Dialog } from "./ui/Dialog";
import { t } from "../i18n";

type Errors = Partial<Record<"name" | "phone" | "email" | "consent", string>>;

export function LeadDialog() {
  const { leadOpen, closeDialogs } = useUi();
  const config = useConfigurator((s) => s.config);
  const sharedFrom = useConfigurator((s) => s.sharedFrom);
  const session = useSession((s) => s.session);
  const [form, setForm] = useState({ name: "", phone: "", email: "", comment: "", consent: false });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [lead, setLead] = useState<Lead | null>(null);
  const id = useId();

  useEffect(() => {
    if (leadOpen) {
      setErrors({});
      setServerError(null);
      setLead(null);
    }
  }, [leadOpen]);

  // Заявка попадает в компанию: вошедшего сотрудника → из ссылки клиента → демо-компанию.
  const workspaceId = session?.workspace.id ?? sharedFrom?.workspaceId ?? DEMO_WORKSPACE_ID;
  const companyName = session?.workspace.name ?? sharedFrom?.workspaceName ?? null;

  const validate = (): Errors => {
    const e: Errors = {};
    if (!required(form.name, 100)) e.name = t("Enter your name.");
    if (!normalizePhone(form.phone)) e.phone = t("Enter a phone number: 10–15 digits, e.g. +7 701 123-45-67.");
    if (form.email && !isEmail(form.email)) e.email = t("Check the email address.");
    if (!form.consent) e.consent = t("Consent to data processing is required.");
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`${id}-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    setServerError(null);
    try {
      const created = await api.createLead({
        workspaceId,
        name: form.name,
        phone: form.phone,
        email: form.email,
        comment: form.comment,
        carLabel: describeCar(config),
        config,
        source: sharedFrom && !session ? "shared_link" : "configurator",
      });
      setLead(created);
      setForm({ name: "", phone: "", email: "", comment: "", consent: false });
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const field = (k: "name" | "phone" | "email") => ({
    id: `${id}-${k}`,
    value: form[k],
    "aria-invalid": !!errors[k],
    "aria-describedby": errors[k] ? `${id}-${k}-err` : undefined,
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  return (
    <Dialog open={leadOpen} title={t("Request a price quote")} onClose={closeDialogs}>
      {lead ? (
        <div className="stack" role="status">
          <p className="success-big">✓ {t("Request #{n} sent", { n: lead.number })}</p>
          <p>
            {companyName
              ? t("“{company}” will call you at {phone} and calculate the cost of painting or wrapping.", {
                  company: companyName,
                  phone: formatPhone(lead.phone),
                })
              : t("A manager will call you at {phone} and calculate the cost of painting or wrapping.", {
                  phone: formatPhone(lead.phone),
                })}
          </p>
          <p className="small muted">
            {t("Demo mode: the request is stored in this browser and is visible in the company dashboard on this device.")}
          </p>
          <button type="button" className="btn btn-primary" onClick={closeDialogs}>
            {t("Close")}
          </button>
        </div>
      ) : (
        <form className="stack" onSubmit={submit} noValidate>
          <div className="summary-card compact">
            <strong>{t("Selected configuration")}</strong>
            <ul className="summary-lines">
              {describeConfig(config).map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
          <label className="field" htmlFor={`${id}-name`}>
            <span>{t("Name *")}</span>
            <input {...field("name")} autoComplete="name" maxLength={100} />
            {errors.name && <em id={`${id}-name-err`} className="field-error">{errors.name}</em>}
          </label>
          <label className="field" htmlFor={`${id}-phone`}>
            <span>{t("Phone *")}</span>
            <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" placeholder="+7 900 123-45-67" />
            {errors.phone && <em id={`${id}-phone-err`} className="field-error">{errors.phone}</em>}
          </label>
          <label className="field" htmlFor={`${id}-email`}>
            <span>{t("Email (optional)")}</span>
            <input {...field("email")} type="email" autoComplete="email" />
            {errors.email && <em id={`${id}-email-err`} className="field-error">{errors.email}</em>}
          </label>
          <label className="field">
            <span>{t("Comment")}</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={form.comment}
              placeholder={t("Paint or wrap, timing, best time to call")}
              onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
            />
          </label>
          <label className="check">
            <input
              id={`${id}-consent`}
              type="checkbox"
              checked={form.consent}
              aria-invalid={!!errors.consent}
              onChange={(e) => setForm((f) => ({ ...f, consent: e.target.checked }))}
            />
            <span>{t("I agree to the processing of my personal data for the quote *")}</span>
          </label>
          {errors.consent && <em className="field-error">{errors.consent}</em>}
          {serverError && (
            <p className="field-error" role="alert">
              {serverError}
            </p>
          )}
          <div className="row">
            <button type="submit" className="btn btn-accent" disabled={busy}>
              {busy ? t("Sending…") : t("Send request")}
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
