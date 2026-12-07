import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { decodeShare } from "../domain/config";
import { api } from "../services";
import { useConfigurator } from "../state/configuratorStore";
import { toast } from "../state/toastStore";
import { t } from "../i18n";

/** Открытие варианта по ссылке: /#/v/<код>. Применяет конфигурацию и переходит в конфигуратор. */
export function SharedVariantRoute() {
  const { code = "" } = useParams();
  const applyConfig = useConfigurator((s) => s.applyConfig);
  const setTab = useConfigurator((s) => s.setTab);
  const [state, setState] = useState<"loading" | "ok" | "invalid">("loading");
  const handled = useRef<string | null>(null);

  useEffect(() => {
    // StrictMode запускает эффект дважды — применяем ссылку один раз.
    if (handled.current === code) return;
    handled.current = code;
    const payload = decodeShare(code);
    if (!payload) {
      setState("invalid");
      return;
    }
    (async () => {
      // Если компания есть в локальных данных — берём актуальные контакты.
      const ws = payload.from.workspaceId ? await api.getPublicWorkspace(payload.from.workspaceId).catch(() => null) : null;
      applyConfig(payload.config, {
        ...payload.from,
        workspaceName: ws?.name ?? payload.from.workspaceName,
        workspacePhone: ws?.phone ?? payload.from.workspacePhone,
      });
      setTab("color");
      toast.success(t("Shared variant opened. You can change it and request a quote."));
      setState("ok");
    })();
  }, [code, applyConfig, setTab]);

  if (state === "ok") return <Navigate to="/" replace />;
  if (state === "invalid") {
    return (
      <main className="page narrow">
        <h1>{t("The link is broken")}</h1>
        <p>{t("Could not read the variant: the link may have been cut off when copied, or it is outdated.")}</p>
        <Link className="btn btn-primary" to="/">
          {t("Open the configurator")}
        </Link>
      </main>
    );
  }
  return (
    <main className="page narrow" role="status">
      <span className="spinner" aria-hidden="true" /> {t("Opening the variant…")}
    </main>
  );
}
