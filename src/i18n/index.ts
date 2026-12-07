// Локализация интерфейса. Основной язык — английский: английская фраза служит ключом,
// а словари ru.ts и kk.ts дают перевод для каждой фразы. TypeScript проверяет, что фраза,
// переданная в t(), есть в русском словаре, а казахский словарь заполнен полностью.

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { KK } from "./kk";
import { RU, type Phrase } from "./ru";

export type Lang = "en" | "ru" | "kk";
export type { Phrase };

export const LANGS: { id: Lang; label: string; short: string; htmlLang: string }[] = [
  { id: "en", label: "English", short: "EN", htmlLang: "en" },
  { id: "ru", label: "Русский", short: "RU", htmlLang: "ru" },
  { id: "kk", label: "Қазақша", short: "KZ", htmlLang: "kk" },
];

const DICTS: Record<Exclude<Lang, "en">, Record<Phrase, string>> = { ru: RU, kk: KK };

interface LangState {
  lang: Lang;
  setLang(lang: Lang): void;
}

export const useLang = create<LangState>()(
  persist(
    (set) => ({
      lang: "en",
      setLang(lang) {
        set({ lang });
      },
    }),
    {
      name: "ccs.lang.v1",
      merge: (persisted, current) => {
        const lang = (persisted as Partial<LangState> | undefined)?.lang;
        return { ...current, lang: lang === "ru" || lang === "kk" ? lang : "en" };
      },
    },
  ),
);

export function getLang(): Lang {
  return useLang.getState().lang;
}

/** Перевод фразы на текущий язык. Параметры подставляются вместо {name}. */
export function t(phrase: Phrase, params?: Record<string, string | number>): string {
  const lang = getLang();
  let out: string = lang === "en" ? phrase : DICTS[lang][phrase] || phrase;
  if (params) {
    for (const [k, v] of Object.entries(params)) out = out.split(`{${k}}`).join(String(v));
  }
  return out;
}

/** Текст, заданный сразу на всех языках (например, описания моделей в каталоге). */
export type Localized = Record<Lang, string>;

export function loc(text: Localized): string {
  return text[getLang()] || text.en;
}

/** Локаль для форматирования дат и чисел. */
export function dateLocale(): string {
  return { en: "en-GB", ru: "ru-RU", kk: "kk-KZ" }[getLang()];
}
