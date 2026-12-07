import { t } from "../i18n";

/** Ошибка с сообщением, которое можно показать пользователю как есть. */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppError";
  }
}

export function errorMessage(e: unknown, fallback?: string): string {
  if (e instanceof AppError) return e.message;
  return fallback ?? t("Something went wrong. Please try again.");
}
