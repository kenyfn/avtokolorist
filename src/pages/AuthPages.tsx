import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { PASSWORD_MIN, isEmail, normalizePhone, required } from "../domain/validation";
import { DEMO_CREDENTIALS, errorMessage } from "../services";
import { useSession } from "../state/sessionStore";
import { toast } from "../state/toastStore";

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
      toast.success("Вы вошли в рабочее пространство.");
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!isEmail(email) || !password) return setError("Введите e-mail и пароль.");
    void doLogin(email, password);
  };

  return (
    <main className="page narrow">
      <h1>Вход для компаний</h1>
      <p className="muted">Автосервисы, детейлинг-центры и дилеры хранят варианты клиентов и заявки в своём рабочем пространстве.</p>
      <form className="card stack" onSubmit={submit} noValidate>
        <label className="field">
          <span>E-mail</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          <span>Пароль</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Входим…" : "Войти"}
        </button>
        <p className="small">
          Нет аккаунта? <Link to="/register">Зарегистрировать компанию</Link>
        </p>
      </form>
      <section className="card stack demo-box" aria-label="Демо-доступ">
        <h2>Демо-доступ</h2>
        <p className="small muted">Демонстрационная компания с примерами вариантов и заявок.</p>
        <div className="row wrap">
          <button type="button" className="btn" disabled={busy} onClick={() => doLogin(DEMO_CREDENTIALS.admin.email, DEMO_CREDENTIALS.admin.password)}>
            Войти как администратор
          </button>
          <button type="button" className="btn" disabled={busy} onClick={() => doLogin(DEMO_CREDENTIALS.staff.email, DEMO_CREDENTIALS.staff.password)}>
            Войти как сотрудник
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
    if (!required(f.companyName)) return setError("Укажите название компании.");
    if (!normalizePhone(f.companyPhone)) return setError("Проверьте телефон компании (10–15 цифр).");
    if (!required(f.userName)) return setError("Укажите ваше имя.");
    if (!isEmail(f.email)) return setError("Проверьте e-mail для входа.");
    if (f.password.length < PASSWORD_MIN) return setError(`Пароль должен быть не короче ${PASSWORD_MIN} символов.`);
    if (f.password !== f.password2) return setError("Пароли не совпадают.");
    setBusy(true);
    setError(null);
    try {
      const { password2: _p, ...input } = f;
      await register(input);
      toast.success("Компания зарегистрирована. Вы — администратор рабочего пространства.");
      navigate("/workspace");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page narrow">
      <h1>Регистрация компании</h1>
      <form className="card stack" onSubmit={submit} noValidate>
        <fieldset className="stack">
          <legend>Компания</legend>
          <label className="field">
            <span>Название *</span>
            <input value={f.companyName} onChange={set("companyName")} autoComplete="organization" maxLength={120} />
          </label>
          <div className="grid-2">
            <label className="field">
              <span>Телефон *</span>
              <input value={f.companyPhone} onChange={set("companyPhone")} type="tel" inputMode="tel" autoComplete="tel" />
            </label>
            <label className="field">
              <span>E-mail компании</span>
              <input value={f.companyEmail} onChange={set("companyEmail")} type="email" />
            </label>
          </div>
          <label className="field">
            <span>Город</span>
            <input value={f.city} onChange={set("city")} autoComplete="address-level2" />
          </label>
        </fieldset>
        <fieldset className="stack">
          <legend>Администратор</legend>
          <label className="field">
            <span>Ваше имя *</span>
            <input value={f.userName} onChange={set("userName")} autoComplete="name" />
          </label>
          <label className="field">
            <span>E-mail для входа *</span>
            <input value={f.email} onChange={set("email")} type="email" autoComplete="username" />
          </label>
          <div className="grid-2">
            <label className="field">
              <span>Пароль * (от {PASSWORD_MIN} символов)</span>
              <input value={f.password} onChange={set("password")} type="password" autoComplete="new-password" />
            </label>
            <label className="field">
              <span>Повторите пароль *</span>
              <input value={f.password2} onChange={set("password2")} type="password" autoComplete="new-password" />
            </label>
          </div>
        </fieldset>
        <p className="small warn">
          Демо-версия: данные хранятся только в этом браузере. Не используйте пароли от других сервисов.
        </p>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Регистрируем…" : "Зарегистрировать"}
        </button>
        <p className="small">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </form>
    </main>
  );
}
