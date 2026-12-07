import type { BodyType, PartId } from "../domain/types";
import { t } from "../i18n";

/**
 * Параметрическое описание демонстрационного кузова (метры; x — вдоль машины, нос в +x;
 * y — вверх; z — ширина). По этим параметрам src/three/carGeometry.ts строит модель.
 */
export interface BodySpec {
  length: number;
  width: number;
  wheelRadius: number;
  wheelWidth: number;
  frontAxle: number;
  rearAxle: number;
  clearance: number;
  noseY: number;
  beltY: number;
  cowlX: number;
  cowlY: number;
  roofFrontX: number;
  roofBackX: number;
  roofY: number;
  rearGlassBottomX: number;
  deckY: number;
  tailY: number;
  cabinInset: number;
  doors: 2 | 4;
  hasTrunk: boolean;
  spoiler: boolean;
  roofRails: boolean;
}

export const BODY_LABELS: Record<BodyType, string> = {
  get sedan() {
    return t("Sedan");
  },
  get hatchback() {
    return t("Hatchback");
  },
  get suv() {
    return t("Crossover / SUV");
  },
  get coupe() {
    return t("Coupe");
  },
  get wagon() {
    return t("Wagon");
  },
};

export const BODY_PRESETS: Record<BodyType, BodySpec> = {
  sedan: {
    length: 4.75, width: 1.85, wheelRadius: 0.34, wheelWidth: 0.24,
    frontAxle: 1.45, rearAxle: -1.38, clearance: 0.16,
    noseY: 0.78, beltY: 0.98, cowlX: 0.85, cowlY: 1.02,
    roofFrontX: 0.05, roofBackX: -0.85, roofY: 1.44,
    rearGlassBottomX: -1.5, deckY: 1.04, tailY: 1.0,
    cabinInset: 0.13, doors: 4, hasTrunk: true, spoiler: false, roofRails: false,
  },
  hatchback: {
    length: 4.1, width: 1.78, wheelRadius: 0.32, wheelWidth: 0.22,
    frontAxle: 1.3, rearAxle: -1.25, clearance: 0.15,
    noseY: 0.8, beltY: 0.98, cowlX: 0.75, cowlY: 1.02,
    roofFrontX: 0.0, roofBackX: -1.6, roofY: 1.46,
    rearGlassBottomX: -1.9, deckY: 1.06, tailY: 1.02,
    cabinInset: 0.12, doors: 4, hasTrunk: false, spoiler: false, roofRails: false,
  },
  suv: {
    length: 4.7, width: 1.92, wheelRadius: 0.4, wheelWidth: 0.27,
    frontAxle: 1.45, rearAxle: -1.4, clearance: 0.26,
    noseY: 1.0, beltY: 1.18, cowlX: 0.8, cowlY: 1.22,
    roofFrontX: -0.02, roofBackX: -1.95, roofY: 1.74,
    rearGlassBottomX: -2.15, deckY: 1.26, tailY: 1.22,
    cabinInset: 0.12, doors: 4, hasTrunk: false, spoiler: false, roofRails: true,
  },
  coupe: {
    length: 4.55, width: 1.88, wheelRadius: 0.35, wheelWidth: 0.26,
    frontAxle: 1.4, rearAxle: -1.3, clearance: 0.13,
    noseY: 0.7, beltY: 0.88, cowlX: 0.55, cowlY: 0.92,
    roofFrontX: -0.2, roofBackX: -0.75, roofY: 1.3,
    rearGlassBottomX: -1.65, deckY: 0.98, tailY: 0.95,
    cabinInset: 0.15, doors: 2, hasTrunk: true, spoiler: true, roofRails: false,
  },
  wagon: {
    length: 4.8, width: 1.85, wheelRadius: 0.34, wheelWidth: 0.24,
    frontAxle: 1.45, rearAxle: -1.42, clearance: 0.16,
    noseY: 0.78, beltY: 0.98, cowlX: 0.85, cowlY: 1.02,
    roofFrontX: 0.05, roofBackX: -1.95, roofY: 1.46,
    rearGlassBottomX: -2.2, deckY: 1.06, tailY: 1.02,
    cabinInset: 0.13, doors: 4, hasTrunk: false, spoiler: false, roofRails: true,
  },
};

/** Детали, доступные для отдельной покраски у демонстрационного кузова. */
export function partsForSpec(spec: BodySpec): PartId[] {
  const parts: PartId[] = ["hood", "roof"];
  if (spec.hasTrunk) parts.push("trunk");
  parts.push("bumpers", "mirrors", "rims");
  if (spec.spoiler) parts.push("spoiler");
  return parts;
}
