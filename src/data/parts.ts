import type { PartId } from "../domain/types";

export interface PartDef {
  id: PartId;
  label: string;
  hint: string;
}

export const PARTS: Record<PartId, PartDef> = {
  hood: { id: "hood", label: "Капот", hint: "Популярно для контрастной оклейки" },
  roof: { id: "roof", label: "Крыша", hint: "Эффект «парящей крыши», часто — чёрный глянец" },
  trunk: { id: "trunk", label: "Крышка багажника", hint: "Для седанов и купе" },
  bumpers: { id: "bumpers", label: "Бамперы", hint: "Передний и задний" },
  mirrors: { id: "mirrors", label: "Корпуса зеркал", hint: "Акцент в цвет крыши или дисков" },
  rims: { id: "rims", label: "Колёсные диски", hint: "Порошковая покраска или плёнка" },
  spoiler: { id: "spoiler", label: "Спойлер", hint: "Для спортивных версий" },
};

export const PART_ORDER: PartId[] = ["hood", "roof", "trunk", "bumpers", "mirrors", "rims", "spoiler"];

export function isPartId(value: unknown): value is PartId {
  return typeof value === "string" && value in PARTS;
}
