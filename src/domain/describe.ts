import { BODY_LABELS } from "../data/bodyPresets";
import { carLabel, getModelOrDefault } from "../data/catalog";
import { findSwatchByHex } from "../data/colors";
import { FINISHES } from "../data/finishes";
import { PARTS } from "../data/parts";
import type { CarConfig, Paint, PartId } from "./types";
import { t } from "../i18n";

export function describeCar(config: CarConfig): string {
  return carLabel(getModelOrDefault(config.carId), config.year, BODY_LABELS[config.bodyType]);
}

export function describePaint(paint: Paint): string {
  const named = findSwatchByHex(paint.hex);
  return `${named ? `${named.name}, ` : ""}${paint.hex.toUpperCase()}, ${FINISHES[paint.finish].label.toLowerCase()}`;
}

/** Текстовое описание конфигурации — для заявки, письма, буфера обмена. */
export function describeConfig(config: CarConfig): string[] {
  const lines = [`${t("Car")}: ${describeCar(config)}`, `${t("Main color")}: ${describePaint(config.paint)}`];
  for (const [part, paint] of Object.entries(config.parts) as [PartId, Paint][]) {
    lines.push(`${PARTS[part].label}: ${describePaint(paint)}`);
  }
  return lines;
}
