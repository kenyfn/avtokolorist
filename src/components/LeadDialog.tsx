import { useEffect, useId, useState, type FormEvent } from "react";
import { describeCar, describeConfig } from "../domain/describe";
import type { Lead } from "../domain/types";
import { formatPhone, isEmail, normalizePhone, required } from "../domain/validation";
import { api, DEMO_WORKSPACE_ID, errorMessage } from "../services";
import { useConfigurator } from "../state/configuratorStore";
import { useSession } from "../state/sessionStore";
import { useUi } from "../state/uiStore";
import { Dialog } from "./ui/Dialog";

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
    if (!required(form.name, 100)) e.name = "Укажите имя.";
    if (!normalizePhone(form.phone)) e.phone = "Укажите телефон: 10–15 цифр, например +7 900 123-45-67.";
    if (form.email && !isEmail(form.email)) e.email = "Проверьте адрес e-mail.";
    if (!form.consent) e.consent = "Нужно согласие на обработку данных.";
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
    <Dialog open={leadOpen} title="Запрос расчёта стоимости" onClose={closeDialogs}>
      {lead ? (
        <div className="stack" role="status">
          <p className="success-big">✓ Заявка №{lead.number} отправлена</p>
          <p>
            {companyName ? `Компания «${companyName}»` : "Менеджер"} свяжется с вами по номеру {formatPhone(lead.phone)} и рассчитает
            стоимость покраски или оклейки.
          </p>
          <p className="small muted">Демо-режим: заявка сохранена в браузере и видна в кабинете компании на этом устройстве.</p>
          <button type="button" className="btn btn-primary" onClick={closeDialogs}>
            Закрыть
          </button>
        </div>
      ) : (
        <form className="stack" onSubmit={submit} noValidate>
          <div className="summary-card compact">
            <strong>Выбранная конфигурация</strong>
            <ul className="summary-lines">
              {describeConfig(config).map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
          <label className="field" htmlFor={`${id}-name`}>
            <span>Имя *</span>
            <input {...field("name")} autoComplete="name" maxLength={100} />
            {errors.name && <em id={`${id}-name-err`} className="field-error">{errors.name}</em>}
          </label>
          <label className="field" htmlFor={`${id}-phone`}>
            <span>Телефон *</span>
            <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" placeholder="+7 900 123-45-67" />
            {errors.phone && <em id={`${id}-phone-err`} className="field-error">{errors.phone}</em>}
          </label>
          <label className="field" htmlFor={`${id}-email`}>
            <span>E-mail (необязательно)</span>
            <input {...field("email")} type="email" autoComplete="email" />
            {errors.email && <em id={`${id}-email-err`} className="field-error">{errors.email}</em>}
          </label>
          <label className="field">
            <span>Комментарий</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={form.comment}
              placeholder="Покраска или плёнка, сроки, удобное время для звонка"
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
            <span>Согласен на обработку персональных данных для расчёта стоимости *</span>
          </label>
          {errors.consent && <em className="field-error">{errors.consent}</em>}
          {serverError && (
            <p className="field-error" role="alert">
              {serverError}
            </p>
          )}
          <div className="row">
            <button type="submit" className="btn btn-accent" disabled={busy}>
              {busy ? "Отправляем…" : "Отправить заявку"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={closeDialogs}>
              Отмена
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
