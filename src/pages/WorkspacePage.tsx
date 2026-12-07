import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SavedList } from "../components/SavedList";
import { Swatch } from "../components/ui/Swatch";
import { describeConfig } from "../domain/describe";
import { ROLE_LABELS, can } from "../domain/permissions";
import type { Lead, LeadStatus, Role, SavedConfig, User } from "../domain/types";
import { PASSWORD_MIN, formatPhone } from "../domain/validation";
import { useShare } from "../hooks/useShare";
import { api, errorMessage } from "../services";
import { useConfigurator } from "../state/configuratorStore";
import { useSession } from "../state/sessionStore";
import { toast } from "../state/toastStore";
import { useUi } from "../state/uiStore";
import { dateLocale, t } from "../i18n";

type Section = "configs" | "leads" | "team" | "company";

const STATUS_LABELS: Record<LeadStatus, string> = {
  get new() {
    return t("New");
  },
  get in_progress() {
    return t("In progress");
  },
  get done() {
    return t("Completed");
  },
  get rejected() {
    return t("Rejected");
  },
};

/** Загрузка данных с состояниями «загрузка / ошибка / данные». */
function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setError(null);
    load()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, reload: useCallback(() => setTick((t) => t + 1), []) };
}

function Loadable<T>({ state, children }: { state: { data: T | null; error: string | null }; children(d: T): React.ReactNode }) {
  if (state.error) return <p className="field-error" role="alert">{state.error}</p>;
  if (state.data === null) return <p className="muted" role="status"><span className="spinner" aria-hidden="true" /> {t("Loading…")}</p>;
  return <>{children(state.data)}</>;
}

export function WorkspacePage() {
  const session = useSession((s) => s.session)!;
  const [section, setSection] = useState<Section>("configs");
  const sections: [Section, string][] = [
    ["configs", t("Client variants")],
    ["leads", t("Requests")],
    ["team", t("Team")],
    ["company", t("Company")],
  ];
  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>{session.workspace.name}</h1>
          <p className="muted">
            {session.user.name} · {ROLE_LABELS[session.user.role]}
          </p>
        </div>
        <Link to="/" className="btn btn-primary">
          {t("Open the configurator")}
        </Link>
      </div>
      <div className="segmented wide" role="tablist" aria-label={t("Dashboard sections")}>
        {sections.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={section === id} className={section === id ? "is-active" : ""} onClick={() => setSection(id)}>
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {section === "configs" && <ConfigsSection />}
        {section === "leads" && <LeadsSection />}
        {section === "team" && <TeamSection />}
        {section === "company" && <CompanySection />}
      </div>
    </main>
  );
}

function ConfigsSection() {
  const savedVersion = useUi((s) => s.savedVersion);
  const state = useAsync<SavedConfig[]>(() => api.listConfigs(), [savedVersion]);
  return (
    <section className="card">
      <h2>{t("Saved variants")}</h2>
      <p className="small muted">{t("Save variants in the configurator and they will appear here for the whole team.")}</p>
      <Loadable state={state}>{(items) => <SavedList items={items} />}</Loadable>
    </section>
  );
}

function LeadsSection() {
  const session = useSession((s) => s.session)!;
  const state = useAsync<Lead[]>(() => api.listLeads(), []);
  const applyConfig = useConfigurator((s) => s.applyConfig);
  const setTab = useConfigurator((s) => s.setTab);
  const { copyLink } = useShare();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<LeadStatus | "all">("all");

  const updateStatus = async (lead: Lead, status: LeadStatus) => {
    try {
      await api.updateLeadStatus(lead.id, status);
      state.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const remove = async (lead: Lead) => {
    if (!window.confirm(t("Delete request #{n}? This cannot be undone.", { n: lead.number }))) return;
    try {
      await api.deleteLead(lead.id);
      toast.success(t("Request deleted."));
      state.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <section className="card">
      <div className="row space-between wrap">
        <h2>{t("Quote requests")}</h2>
        <label className="field inline">
          <span>{t("Status")}</span>
          <select value={filter} onChange={(e) => setFilter(e.target.value as LeadStatus | "all")}>
            <option value="all">{t("All")}</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Loadable state={state}>
        {(leads) => {
          const list = leads.filter((l) => filter === "all" || l.status === filter);
          if (!list.length) return <p className="muted empty">{t("No requests yet.")}</p>;
          return (
            <ul className="lead-list" role="list">
              {list.map((l) => (
                <li key={l.id} className="lead-item">
                  <div className="lead-head">
                    <Swatch paint={l.config.paint} size={32} />
                    <div>
                      <strong>
                        №{l.number} · {l.name}
                      </strong>
                      <div className="small">
                        <a href={`tel:${l.phone}`}>{formatPhone(l.phone)}</a>
                        {l.email && (
                          <>
                            {" "}
                            · <a href={`mailto:${l.email}`}>{l.email}</a>
                          </>
                        )}
                      </div>
                      <div className="small muted">
                        {new Date(l.createdAt).toLocaleString(dateLocale())} ·{" "}
                        {l.source === "shared_link" ? t("via shared link") : t("from the configurator")}
                      </div>
                    </div>
                    <span className={`status status-${l.status}`}>{STATUS_LABELS[l.status]}</span>
                  </div>
                  <ul className="summary-lines small">
                    {describeConfig(l.config).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  {l.comment && <p className="small">«{l.comment}»</p>}
                  <div className="row wrap">
                    <label className="field inline">
                      <span className="visually-hidden">{t("Status of request #{n}", { n: l.number })}</span>
                      <select value={l.status} onChange={(e) => updateStatus(l, e.target.value as LeadStatus)}>
                        {Object.entries(STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        applyConfig(l.config);
                        setTab("color");
                        navigate("/");
                      }}
                    >
                      {t("Open in the configurator")}
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => copyLink(l.config)}>
                      {t("Link for client")}
                    </button>
                    {can(session.user, "leads:delete") && (
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(l)}>
                        {t("Delete")}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          );
        }}
      </Loadable>
    </section>
  );
}

function TeamSection() {
  const session = useSession((s) => s.session)!;
  const state = useAsync<User[]>(() => api.listMembers(), []);
  const isAdmin = can(session.user, "members:manage");
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "staff" as Role });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.addMember(form);
      toast.success(t("Employee added. Give them the email and password to sign in."));
      setForm({ name: "", email: "", password: "", role: "staff" });
      state.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (u: User) => {
    if (!window.confirm(t("Remove access for {name}?", { name: u.name }))) return;
    try {
      await api.removeMember(u.id);
      toast.success(t("Access removed."));
      state.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="grid-cards">
      <section className="card">
        <h2>{t("Team")}</h2>
        <Loadable state={state}>
          {(users) => (
            <ul className="member-list" role="list">
              {users.map((u) => (
                <li key={u.id} className="member">
                  <div>
                    <strong>{u.name}</strong>
                    {u.id === session.user.id && <span className="badge">{t("you")}</span>}
                    <div className="small muted">{u.email}</div>
                  </div>
                  <span className={`badge badge-${u.role}`}>{ROLE_LABELS[u.role]}</span>
                  {isAdmin && u.id !== session.user.id && (
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(u)}>
                      {t("Delete")}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Loadable>
        <div className="small muted roles-help">
          <p>
            <b>{ROLE_LABELS.admin}</b> — {t("manages the company and team, can delete any variants and requests.")}
          </p>
          <p>
            <b>{ROLE_LABELS.staff}</b> — {t("works in the configurator, saves variants and handles requests.")}
          </p>
        </div>
      </section>
      {isAdmin ? (
        <section className="card">
          <h2>{t("Add an employee")}</h2>
          <form className="stack" onSubmit={add} noValidate>
            <label className="field">
              <span>{t("Name")}</span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="field">
              <span>E-mail</span>
              <input type="email" autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="field">
              <span>{t("Temporary password (at least {n} characters)", { n: PASSWORD_MIN })}</span>
              <input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </label>
            <label className="field">
              <span>{t("Role")}</span>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                <option value="staff">{ROLE_LABELS.staff}</option>
                <option value="admin">{ROLE_LABELS.admin}</option>
              </select>
            </label>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? t("Adding…") : t("Add")}
            </button>
          </form>
        </section>
      ) : (
        <section className="card">
          <h2>{t("Team management")}</h2>
          <p className="muted">{t("Only the administrator can add and remove employees.")}</p>
        </section>
      )}
    </div>
  );
}

function CompanySection() {
  const { session, setWorkspace } = useSession();
  const ws = session!.workspace;
  const editable = can(session!.user, "workspace:edit");
  const [form, setForm] = useState({ name: ws.name, phone: ws.phone, email: ws.email, city: ws.city, address: ws.address });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setWorkspace(await api.updateWorkspace(form));
      toast.success(t("Company details saved."));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const fields: [keyof typeof form, string, string][] = [
    ["name", t("Company name"), "organization"],
    ["phone", t("Phone"), "tel"],
    ["email", "E-mail", "email"],
    ["city", t("City"), "address-level2"],
    ["address", t("Address"), "street-address"],
  ];

  return (
    <section className="card">
      <h2>{t("Company")}</h2>
      <p className="small muted">{t("The name and phone are shown to clients who open your variant link.")}</p>
      <form className="stack" onSubmit={submit} noValidate>
        <fieldset disabled={!editable || busy} className="stack">
          {fields.map(([k, label, ac]) => (
            <label key={k} className="field">
              <span>{label}</span>
              <input value={form[k]} autoComplete={ac} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            </label>
          ))}
        </fieldset>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        {editable ? (
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? t("Saving…") : t("Save")}
          </button>
        ) : (
          <p className="small muted">{t("Only the administrator can change company details.")}</p>
        )}
      </form>
      <p className="small muted">
        {t("Paid plans are not connected yet: the code has a place for a payment module (see README → Roadmap).")}
      </p>
    </section>
  );
}
