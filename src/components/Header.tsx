import { Link, NavLink, useNavigate } from "react-router-dom";
import { ROLE_LABELS } from "../domain/permissions";
import { useSession } from "../state/sessionStore";
import { toast } from "../state/toastStore";
import { LANGS, t, useLang } from "../i18n";

export function Header() {
  const { session, status, logout } = useSession();
  const navigate = useNavigate();
  const { lang, setLang } = useLang();
  return (
    <header className="site-header">
      <Link to="/" className="brand" aria-label={t("AutoColorist — home")}>
        <span className="brand-mark" aria-hidden="true" />
        <span>
          {t("Auto")}
          <b>{t("Colorist")}</b>
        </span>
      </Link>
      <nav className="nav" aria-label={t("Main navigation")}>
        <NavLink to="/" end className="nav-link">
          {t("Configurator")}
        </NavLink>
        {status === "ready" && session && (
          <NavLink to="/workspace" className="nav-link">
            {t("Dashboard")}
          </NavLink>
        )}
      </nav>
      <div className="header-user">
        <div className="lang-switch" role="group" aria-label={t("Language")}>
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`lang-btn${lang === l.id ? " is-active" : ""}`}
              aria-pressed={lang === l.id}
              lang={l.htmlLang}
              title={l.label}
              onClick={() => setLang(l.id)}
            >
              {l.short}
            </button>
          ))}
        </div>
        {status === "ready" &&
          (session ? (
            <>
              <span className="user-chip" title={session.user.email}>
                <span className="user-company">{session.workspace.name}</span>
                <span className="small muted">
                  {session.user.name} · {ROLE_LABELS[session.user.role]}
                </span>
              </span>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={async () => {
                  await logout();
                  toast.info(t("You have signed out."));
                  navigate("/");
                }}
              >
                {t("Sign out")}
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-sm">
              {t("Business sign-in")}
            </Link>
          ))}
      </div>
    </header>
  );
}
