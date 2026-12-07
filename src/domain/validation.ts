// Валидация пользовательского ввода. Используется и формами, и слоем данных.

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/** Оставляет «+» и цифры. Возвращает null, если цифр меньше 10 или больше 15. */
export function normalizePhone(value: string): string | null {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return null;
  if (/[^\d\s()+\-]/.test(trimmed)) return null;
  // Российские номера 8XXXXXXXXXX приводим к +7XXXXXXXXXX
  if (digits.length === 11 && digits.startsWith("8")) return `+7${digits.slice(1)}`;
  if (digits.length === 10) return `+7${digits}`;
  return `+${digits}`;
}

export function formatPhone(value: string): string {
  const d = value.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("7")) {
    return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
  }
  return value;
}

export const PASSWORD_MIN = 8;

export function required(value: string, max = 200): boolean {
  const t = value.trim();
  return t.length > 0 && t.length <= max;
}
