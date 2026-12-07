import type { PartId } from "../domain/types";
import { t } from "../i18n";

export interface PartDef {
  id: PartId;
  label: string;
  hint: string;
}

export const PARTS: Record<PartId, PartDef> = {
  hood: {
    id: "hood",
    get label() {
      return t("Hood");
    },
    get hint() {
      return t("Popular for a contrast wrap");
    },
  },
  roof: {
    id: "roof",
    get label() {
      return t("Roof");
    },
    get hint() {
      return t("“Floating roof” look, often gloss black");
    },
  },
  trunk: {
    id: "trunk",
    get label() {
      return t("Trunk lid");
    },
    get hint() {
      return t("For sedans and coupes");
    },
  },
  bumpers: {
    id: "bumpers",
    get label() {
      return t("Bumpers");
    },
    get hint() {
      return t("Front and rear");
    },
  },
  mirrors: {
    id: "mirrors",
    get label() {
      return t("Mirror caps");
    },
    get hint() {
      return t("Accent matching the roof or rims");
    },
  },
  rims: {
    id: "rims",
    get label() {
      return t("Wheels");
    },
    get hint() {
      return t("Powder coating or wrap");
    },
  },
  spoiler: {
    id: "spoiler",
    get label() {
      return t("Spoiler");
    },
    get hint() {
      return t("For sport versions");
    },
  },
};

export const PART_ORDER: PartId[] = ["hood", "roof", "trunk", "bumpers", "mirrors", "rims", "spoiler"];

export function isPartId(value: unknown): value is PartId {
  return typeof value === "string" && value in PARTS;
}
