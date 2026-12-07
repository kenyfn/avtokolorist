import { Link, NavLink, useNavigate } from "react-router-dom";
import { ROLE_LABELS } from "../domain/permissions";
import { useSession } from "../state/sessionStore";
import { toast } from "../state/toastStore";

export function Header() {
  const { session, status, logout } = useSession();
  const navigate = useNavigate();
  return (
    <header className="site-header">
      <Link to="/" className="brand" aria-label="АвтоКолорист — на главную">
        <span className="brand-mark" aria-hidden="true" />
        <span>
          Авто<b>Колорист</b>
        </span>
      </Link>
      <nav className="nav" aria-label="Основная навигация">
        <NavLink to="/" end className="nav-link">
          Конфигуратор
        </NavLink>
        {status === "ready" && session && (
          <NavLink to="/workspace" className="nav-link">
            Кабинет
          </NavLink>
        )}
      </nav>
      <div className="header-user">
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
                  toast.info("Вы вышли из аккаунта.");
                  navigate("/");
                }}
              >
                Выйти
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-sm">
              Вход для компаний
            </Link>
          ))}
      </div>
    </header>
  );
}
