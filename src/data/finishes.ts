import type { FinishId } from "../domain/types";
import { t } from "../i18n";

/** Параметры физического материала three.js (MeshPhysicalMaterial) для покрытия. */
export interface FinishMaterialParams {
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  iridescence: number;
  iridescenceIOR: number;
  sheen: number;
  envMapIntensity: number;
}

export interface FinishDef {
  id: FinishId;
  label: string;
  description: string;
  /** CSS-фон для иконки-превью покрытия в интерфейсе. */
  previewOverlay: string;
  material: FinishMaterialParams;
}

const base: FinishMaterialParams = {
  metalness: 0,
  roughness: 0.5,
  clearcoat: 0,
  clearcoatRoughness: 0,
  iridescence: 0,
  iridescenceIOR: 1.3,
  sheen: 0,
  envMapIntensity: 1,
};

export const FINISHES: Record<FinishId, FinishDef> = {
  gloss: {
    id: "gloss",
    get label() {
      return t("Gloss");
    },
    get description() {
      return t("Classic enamel with clear coat: bright reflections and rich color.");
    },
    previewOverlay:
      "radial-gradient(circle at 30% 25%, rgba(255,255,255,.85) 0 8%, rgba(255,255,255,.15) 22%, transparent 45%)",
    material: { ...base, metalness: 0.05, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03 },
  },
  matte: {
    id: "matte",
    get label() {
      return t("Matte");
    },
    get description() {
      return t("No shine: soft diffuse highlights that emphasize the body shape.");
    },
    previewOverlay: "linear-gradient(160deg, rgba(255,255,255,.12), rgba(0,0,0,.18))",
    material: { ...base, metalness: 0, roughness: 0.85, envMapIntensity: 0.8 },
  },
  satin: {
    id: "satin",
    get label() {
      return t("Satin");
    },
    get description() {
      return t("Semi-matte: a silky, subdued sheen between matte and gloss.");
    },
    previewOverlay:
      "radial-gradient(circle at 30% 25%, rgba(255,255,255,.35) 0 10%, rgba(255,255,255,.08) 35%, transparent 60%)",
    material: { ...base, metalness: 0.15, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.45 },
  },
  metallic: {
    id: "metallic",
    get label() {
      return t("Metallic");
    },
    get description() {
      return t("Metallic pigment: brightness shifts with the viewing angle.");
    },
    previewOverlay:
      "radial-gradient(circle at 30% 25%, rgba(255,255,255,.75) 0 7%, transparent 30%), linear-gradient(135deg, rgba(255,255,255,.25), rgba(0,0,0,.35))",
    material: { ...base, metalness: 0.72, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05 },
  },
  pearl: {
    id: "pearl",
    get label() {
      return t("Pearl");
    },
    get description() {
      return t("Pearl (chameleon effect): subtle color shifts on curves.");
    },
    previewOverlay:
      "radial-gradient(circle at 30% 25%, rgba(255,255,255,.8) 0 7%, transparent 30%), linear-gradient(135deg, rgba(255,170,240,.35), rgba(120,220,255,.35), rgba(255,240,150,.3))",
    material: {
      ...base,
      metalness: 0.35,
      roughness: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      iridescence: 1,
      iridescenceIOR: 1.4,
      sheen: 0.5,
    },
  },
  chrome: {
    id: "chrome",
    get label() {
      return t("Chrome");
    },
    get description() {
      return t("Mirror wrap: reflects the surroundings; the chosen color tints the chrome.");
    },
    previewOverlay:
      "linear-gradient(180deg, rgba(255,255,255,.9) 0%, rgba(255,255,255,.1) 45%, rgba(0,0,0,.5) 55%, rgba(255,255,255,.5) 100%)",
    material: { ...base, metalness: 1, roughness: 0.06, envMapIntensity: 1.3 },
  },
};

export const FINISH_LIST: FinishDef[] = Object.values(FINISHES);

export function isFinishId(value: unknown): value is FinishId {
  return typeof value === "string" && value in FINISHES;
}
