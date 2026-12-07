import type { FinishId } from "../domain/types";
import { t } from "../i18n";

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
    get label() {
      return t("Classic");
    },
    swatches: [
      { id: "white-pearl", get name() { return t("Pearl white"); }, hex: "#f2f1ec", suggestedFinish: "pearl" },
      { id: "arctic-white", get name() { return t("Arctic white"); }, hex: "#f7f8fa", suggestedFinish: "gloss" },
      { id: "silver", get name() { return t("Silver"); }, hex: "#b9bec4", suggestedFinish: "metallic" },
      { id: "graphite", get name() { return t("Graphite"); }, hex: "#4a4f55", suggestedFinish: "metallic" },
      { id: "gunmetal", get name() { return t("Gunmetal"); }, hex: "#2f3337", suggestedFinish: "satin" },
      { id: "black", get name() { return t("Gloss black"); }, hex: "#0d0e10", suggestedFinish: "gloss" },
    ],
  },
  {
    id: "bright",
    get label() {
      return t("Bright");
    },
    swatches: [
      { id: "racing-red", get name() { return t("Racing red"); }, hex: "#c1121f", suggestedFinish: "gloss" },
      { id: "cherry", get name() { return t("Cherry"); }, hex: "#7a0f22", suggestedFinish: "metallic" },
      { id: "orange", get name() { return t("Orange"); }, hex: "#f26b1d", suggestedFinish: "gloss" },
      { id: "yellow", get name() { return t("Sunny yellow"); }, hex: "#f6c400", suggestedFinish: "gloss" },
      { id: "lime", get name() { return t("Lime"); }, hex: "#8bc34a", suggestedFinish: "gloss" },
      { id: "electric-blue", get name() { return t("Electric blue"); }, hex: "#1565ff", suggestedFinish: "metallic" },
    ],
  },
  {
    id: "trend",
    get label() {
      return t("Trending");
    },
    swatches: [
      { id: "nardo", get name() { return t("Cement gray"); }, hex: "#8a8d8f", suggestedFinish: "gloss" },
      { id: "matte-black", get name() { return t("Matte black"); }, hex: "#1b1c1e", suggestedFinish: "matte" },
      { id: "military", get name() { return t("Khaki"); }, hex: "#4b5320", suggestedFinish: "matte" },
      { id: "sand", get name() { return t("Sand"); }, hex: "#c8b28a", suggestedFinish: "satin" },
      { id: "midnight", get name() { return t("Midnight blue"); }, hex: "#14213d", suggestedFinish: "metallic" },
      { id: "emerald", get name() { return t("Emerald"); }, hex: "#0f5b45", suggestedFinish: "pearl" },
      { id: "violet", get name() { return t("Violet chameleon"); }, hex: "#5b2a86", suggestedFinish: "pearl" },
      { id: "rose-gold", get name() { return t("Rose gold"); }, hex: "#d4a59a", suggestedFinish: "chrome" },
      { id: "chrome-silver", get name() { return t("Silver chrome"); }, hex: "#dfe3e8", suggestedFinish: "chrome" },
      { id: "copper", get name() { return t("Copper"); }, hex: "#b06a3b", suggestedFinish: "metallic" },
    ],
  },
];

export const ALL_SWATCHES: ColorSwatch[] = SWATCH_GROUPS.flatMap((g) => g.swatches);

export function findSwatchByHex(hex: string): ColorSwatch | undefined {
  return ALL_SWATCHES.find((s) => s.hex === hex.toLowerCase());
}
