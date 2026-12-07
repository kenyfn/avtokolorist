import { AppError } from "./errors";
import { t } from "../i18n";

/** Обёртка над localStorage с обработкой ошибок (приватный режим, переполнение квоты). */
export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    const quota = e instanceof DOMException && (e.name === "QuotaExceededError" || e.code === 22);
    throw new AppError(
      quota
        ? t("Not enough browser storage. Delete old variants and try again.")
        : t("The browser blocked saving data (private mode may be on)."),
    );
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* хранилище недоступно — удалять нечего */
  }
}
