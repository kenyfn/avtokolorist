import type { FinishId } from "../domain/types";

export interface ColorSwatch {
  id: string;
  name: string;
  hex: string;
  /** Покрытие, с которым образец обычно заказывают (применяется по кнопке «с покрытием»). */
  suggestedFinish: FinishId;
}

export interface SwatchGroup {
  id: string;
  label: string;
  swatches: ColorSwatch[];
}

// Демонстрационные образцы. Названия — описательные, это не коды заводских красок.
// Для реальных каталогов (RAL, плёнки производителей) добавьте группу с лицензированными данными.
export const SWATCH_GROUPS: SwatchGroup[] = [
  {
    id: "classic",
    label: "Классика",
    swatches: [
      { id: "white-pearl", name: "Белый перламутр", hex: "#f2f1ec", suggestedFinish: "pearl" },
      { id: "arctic-white", name: "Арктический белый", hex: "#f7f8fa", suggestedFinish: "gloss" },
      { id: "silver", name: "Серебристый", hex: "#b9bec4", suggestedFinish: "metallic" },
      { id: "graphite", name: "Графит", hex: "#4a4f55", suggestedFinish: "metallic" },
      { id: "gunmetal", name: "Оружейная сталь", hex: "#2f3337", suggestedFinish: "satin" },
      { id: "black", name: "Чёрный глянец", hex: "#0d0e10", suggestedFinish: "gloss" },
    ],
  },
  {
    id: "bright",
    label: "Яркие",
    swatches: [
      { id: "racing-red", name: "Гоночный красный", hex: "#c1121f", suggestedFinish: "gloss" },
      { id: "cherry", name: "Вишня", hex: "#7a0f22", suggestedFinish: "metallic" },
      { id: "orange", name: "Оранжевый", hex: "#f26b1d", suggestedFinish: "gloss" },
      { id: "yellow", name: "Солнечный жёлтый", hex: "#f6c400", suggestedFinish: "gloss" },
      { id: "lime", name: "Лайм", hex: "#8bc34a", suggestedFinish: "gloss" },
      { id: "electric-blue", name: "Электрик", hex: "#1565ff", suggestedFinish: "metallic" },
    ],
  },
  {
    id: "trend",
    label: "Тренды",
    swatches: [
      { id: "nardo", name: "Цементный серый", hex: "#8a8d8f", suggestedFinish: "gloss" },
      { id: "matte-black", name: "Матовый чёрный", hex: "#1b1c1e", suggestedFinish: "matte" },
      { id: "military", name: "Хаки", hex: "#4b5320", suggestedFinish: "matte" },
      { id: "sand", name: "Песочный", hex: "#c8b28a", suggestedFinish: "satin" },
      { id: "midnight", name: "Полночный синий", hex: "#14213d", suggestedFinish: "metallic" },
      { id: "emerald", name: "Изумрудный", hex: "#0f5b45", suggestedFinish: "pearl" },
      { id: "violet", name: "Фиолетовый хамелеон", hex: "#5b2a86", suggestedFinish: "pearl" },
      { id: "rose-gold", name: "Розовое золото", hex: "#d4a59a", suggestedFinish: "chrome" },
      { id: "chrome-silver", name: "Серебряный хром", hex: "#dfe3e8", suggestedFinish: "chrome" },
      { id: "copper", name: "Медь", hex: "#b06a3b", suggestedFinish: "metallic" },
    ],
  },
];

export const ALL_SWATCHES: ColorSwatch[] = SWATCH_GROUPS.flatMap((g) => g.swatches);

export function findSwatchByHex(hex: string): ColorSwatch | undefined {
  return ALL_SWATCHES.find((s) => s.hex === hex.toLowerCase());
}
