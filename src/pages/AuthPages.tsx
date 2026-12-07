import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { PASSWORD_MIN, isEmail, normalizePhone, required } from "../domain/validation";
import { DEMO_CREDENTIALS, errorMessage } from "../services";
import { useSession } from "../state/sessionStore";
import { toast } from "../state/toastStore";
import { t } from "../i18n";

export function LoginPage() {
  const { session, login } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/workspace";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session) return <Navigate to={from} replace />;

  const doLogin = async (e: string, p: string) => {
    setBusy(true);
    setError(null);
    try {
      await login(e, p);
      toast.success(t("You are signed in to the workspace."));
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!isEmail(email) || !password) return setError(t("Enter your email and password."));
    void doLogin(email, password);
  };

  return (
    <main className="page narrow">
      <h1>{t("Business sign-in")}</h1>
      <p className="muted">
        {t("Body shops, detailing studios and dealers keep client variants and requests in their own workspace.")}
      </p>
      <form className="card stack" onSubmit={submit} noValidate>
        <label className="field">
          <span>E-mail</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          <span>{t("Password")}</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? t("Signing in…") : t("Sign in")}
        </button>
        <p className="small">
          {t("No account?")} <Link to="/register">{t("Register a company")}</Link>
        </p>
      </form>
      <section className="card stack demo-box" aria-label={t("Demo access")}>
        <h2>{t("Demo access")}</h2>
        <p className="small muted">{t("A demo company with sample variants and requests.")}</p>
        <div className="row wrap">
          <button type="button" className="btn" disabled={busy} onClick={() => doLogin(DEMO_CREDENTIALS.admin.email, DEMO_CREDENTIALS.admin.password)}>
            {t("Sign in as administrator")}
          </button>
          <button type="button" className="btn" disabled={busy} onClick={() => doLogin(DEMO_CREDENTIALS.staff.email, DEMO_CREDENTIALS.staff.password)}>
            {t("Sign in as employee")}
          </button>
        </div>
      </section>
    </main>
  );
}

export function RegisterPage() {
  const { session, register } = useSession();
  const navigate = useNavigate();
  const [f, setF] = useState({
    companyName: "",
    companyPhone: "",
    companyEmail: "",
    city: "",
    userName: "",
    email: "",
    password: "",
    password2: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session) return <Navigate to="/workspace" replace />;

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!required(f.companyName)) return setError(t("Enter the company name."));
    if (!normalizePhone(f.companyPhone)) return setError(t("Check the company phone (10–15 digits)."));
    if (!required(f.userName)) return setError(t("Enter your name."));
    if (!isEmail(f.email)) return setError(t("Check the sign-in email."));
    if (f.password.length < PASSWORD_MIN) return setError(t("Password must be at least {n} characters.", { n: PASSWORD_MIN }));
    if (f.password !== f.password2) return setError(t("Passwords do not match."));
    setBusy(true);
    setError(null);
    try {
      const { password2: _p, ...input } = f;
      await register(input);
      toast.success(t("Company registered. You are the workspace administrator."));
      navigate("/workspace");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page narrow">
      <h1>{t("Company registration")}</h1>
      <form className="card stack" onSubmit={submit} noValidate>
        <fieldset className="stack">
          <legend>{t("Company")}</legend>
          <label className="field">
            <span>{t("Company name *")}</span>
            <input value={f.companyName} onChange={set("companyName")} autoComplete="organization" maxLength={120} />
          </label>
          <div className="grid-2">
            <label className="field">
              <span>{t("Phone *")}</span>
              <input value={f.companyPhone} onChange={set("companyPhone")} type="tel" inputMode="tel" autoComplete="tel" />
            </label>
            <label className="field">
              <span>{t("Company email")}</span>
              <input value={f.companyEmail} onChange={set("companyEmail")} type="email" />
            </label>
          </div>
          <label className="field">
            <span>{t("City")}</span>
            <input value={f.city} onChange={set("city")} autoComplete="address-level2" />
          </label>
        </fieldset>
        <fieldset className="stack">
          <legend>{t("Administrator")}</legend>
          <label className="field">
            <span>{t("Your name *")}</span>
            <input value={f.userName} onChange={set("userName")} autoComplete="name" />
          </label>
          <label className="field">
            <span>{t("Sign-in email *")}</span>
            <input value={f.email} onChange={set("email")} type="email" autoComplete="username" />
          </label>
          <div className="grid-2">
            <label className="field">
              <span>{t("Password * (at least {n} characters)", { n: PASSWORD_MIN })}</span>
              <input value={f.password} onChange={set("password")} type="password" autoComplete="new-password" />
            </label>
            <label className="field">
              <span>{t("Repeat password *")}</span>
              <input value={f.password2} onChange={set("password2")} type="password" autoComplete="new-password" />
            </label>
          </div>
        </fieldset>
        <p className="small warn">
          {t("Demo version: data is stored only in this browser. Do not reuse passwords from other services.")}
        </p>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? t("Registering…") : t("Register")}
        </button>
        <p className="small">
          {t("Already have an account?")} <Link to="/login">{t("Sign in")}</Link>
        </p>
      </form>
    </main>
  );
}
