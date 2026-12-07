import { useCallback } from "react";
import { buildShareUrl } from "../domain/config";
import { describeCar } from "../domain/describe";
import type { CarConfig, SharedFrom } from "../domain/types";
import { canNativeShare, copyText } from "../lib/clipboard";
import { useConfigurator } from "../state/configuratorStore";
import { useSession } from "../state/sessionStore";
import { toast } from "../state/toastStore";
import { t } from "../i18n";

/** Формирует ссылку на вариант (с контактами компании, если пользователь вошёл) и делится ею. */
export function useShare() {
  const session = useSession((s) => s.session);
  const sharedFrom = useConfigurator((s) => s.sharedFrom);

  const linkFor = useCallback(
    (config: CarConfig, variantName: string | null = null) => {
      const from: SharedFrom = session
        ? {
            workspaceId: session.workspace.id,
            workspaceName: session.workspace.name,
            workspacePhone: session.workspace.phone,
            variantName,
          }
        : { ...(sharedFrom ?? { workspaceId: null, workspaceName: null, workspacePhone: null }), variantName };
      return buildShareUrl({ config, from });
    },
    [session, sharedFrom],
  );

  const copyLink = useCallback(
    async (config: CarConfig, variantName: string | null = null) => {
      const url = linkFor(config, variantName);
      if (await copyText(url)) toast.success(t("Link copied. Send it to the client by messenger or email."));
      else window.prompt(t("Copy the link manually:"), url);
      return url;
    },
    [linkFor],
  );

  const nativeShare = useCallback(
    async (config: CarConfig, variantName: string | null = null) => {
      const url = linkFor(config, variantName);
      if (!canNativeShare()) return copyLink(config, variantName);
      try {
        await navigator.share({ title: t("Car color variant"), text: describeCar(config), url });
      } catch (e) {
        if ((e as DOMException)?.name !== "AbortError") await copyLink(config, variantName);
      }
      return url;
    },
    [linkFor, copyLink],
  );

  return { linkFor, copyLink, nativeShare };
}
