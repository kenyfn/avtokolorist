import { AppError } from "./errors";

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
        ? "Не хватает места в хранилище браузера. Удалите старые варианты и повторите."
        : "Браузер запретил сохранение данных (возможно, включён приватный режим).",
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
