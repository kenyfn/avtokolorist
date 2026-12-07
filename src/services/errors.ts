/** Ошибка с сообщением, которое можно показать пользователю как есть. */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppError";
  }
}

export function errorMessage(e: unknown, fallback = "Что-то пошло не так. Попробуйте ещё раз."): string {
  if (e instanceof AppError) return e.message;
  return fallback;
}
