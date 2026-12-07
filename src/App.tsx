import { useEffect, type ReactNode } from "react";
import { HashRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Header } from "./components/Header";
import { LeadDialog } from "./components/LeadDialog";
import { SaveDialog } from "./components/SaveDialog";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { Toaster } from "./components/ui/Toaster";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { ConfiguratorPage } from "./pages/ConfiguratorPage";
import { SharedVariantRoute } from "./pages/SharedVariantRoute";
import { WorkspacePage } from "./pages/WorkspacePage";
import { useSession } from "./state/sessionStore";
import { useUi } from "./state/uiStore";

/** Закрывает модальные окна при смене страницы (например, при открытии ссылки на вариант). */
function CloseDialogsOnNavigate() {
  const { pathname } = useLocation();
  const closeDialogs = useUi((s) => s.closeDialogs);
  useEffect(() => closeDialogs(), [pathname, closeDialogs]);
  return null;
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { status, session } = useSession();
  const location = useLocation();
  if (status === "loading") {
    return (
      <main className="page narrow" role="status">
        <span className="spinner" aria-hidden="true" /> Загрузка…
      </main>
    );
  }
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

function NotFound() {
  return (
    <main className="page narrow">
      <h1>Страница не найдена</h1>
      <Link to="/" className="btn btn-primary">
        К конфигуратору
      </Link>
    </main>
  );
}

export function App() {
  const refresh = useSession((s) => s.refresh);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <HashRouter>
      {/* В HashRouter якорь «#id» сменил бы маршрут, поэтому фокус переносим вручную. */}
      <button type="button" className="skip-link" onClick={() => document.getElementById("main-content")?.focus()}>
        Перейти к содержимому
      </button>
      <CloseDialogsOnNavigate />
      <Header />
      <div id="main-content" className="app-main" tabIndex={-1}>
        <ErrorBoundary
          fallback={
            <main className="page narrow" role="alert">
              <h1>Произошла ошибка</h1>
              <p>Обновите страницу. Ваша текущая конфигурация сохранена в браузере.</p>
              <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
                Обновить
              </button>
            </main>
          }
        >
          <Routes>
            <Route path="/" element={<ConfiguratorPage />} />
            <Route path="/v/:code" element={<SharedVariantRoute />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/workspace"
              element={
                <RequireAuth>
                  <WorkspacePage />
                </RequireAuth>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <SaveDialog />
          <LeadDialog />
        </ErrorBoundary>
      </div>
      <Toaster />
    </HashRouter>
  );
}
