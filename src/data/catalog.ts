import type { BodyType, CatalogModel, PartId } from "../domain/types";
import { BODY_PRESETS, partsForSpec } from "./bodyPresets";
import { PART_ORDER } from "./parts";

/**
 * Демонстрационный каталог.
 *
 * Марки и модели ВЫМЫШЛЕННЫЕ и помечены как демо: 3D-модели строятся процедурно
 * (src/three/carGeometry.ts) и не копируют реальные автомобили.
 *
 * Чтобы добавить реальную модель, положите лицензированный GLB/GLTF в public/models/
 * и добавьте запись с asset.kind = "gltf" (см. пример в README, раздел «Добавление моделей»).
 */
export const CATALOG: CatalogModel[] = [
  {
    id: "demo-aurora",
    brand: "Демо Моторс",
    model: "Аврора",
    years: { from: 2019, to: 2025 },
    bodies: [
      { type: "sedan", asset: { kind: "procedural", preset: "sedan" } },
      { type: "wagon", asset: { kind: "procedural", preset: "wagon" } },
    ],
    originalPaint: { hex: "#b9bec4", finish: "metallic" },
    originalPaintName: "Серебристый металлик",
    originalRims: { hex: "#c4c8cc", finish: "metallic" },
    demo: true,
    description: "Бизнес-седан среднего класса. Доступен также универсал.",
  },
  {
    id: "demo-city",
    brand: "Демо Моторс",
    model: "Сити",
    years: { from: 2018, to: 2024 },
    bodies: [{ type: "hatchback", asset: { kind: "procedural", preset: "hatchback" } }],
    originalPaint: { hex: "#b3202a", finish: "gloss" },
    originalPaintName: "Красный глянец",
    originalRims: { hex: "#2b2d30", finish: "satin" },
    demo: true,
    description: "Компактный городской хэтчбек.",
  },
  {
    id: "demo-trail",
    brand: "Демо Моторс",
    model: "Трейл",
    years: { from: 2020, to: 2025 },
    bodies: [{ type: "suv", asset: { kind: "procedural", preset: "suv" } }],
    originalPaint: { hex: "#33413a", finish: "metallic" },
    originalPaintName: "Тёмно-зелёный металлик",
    originalRims: { hex: "#9da2a7", finish: "metallic" },
    demo: true,
    description: "Семейный кроссовер с увеличенным клиренсом и рейлингами.",
  },
  {
    id: "orient-strela",
    brand: "Ориент Демо",
    model: "Стрела",
    years: { from: 2021, to: 2025 },
    bodies: [{ type: "coupe", asset: { kind: "procedural", preset: "coupe" } }],
    originalPaint: { hex: "#f2f1ec", finish: "pearl" },
    originalPaintName: "Белый перламутр",
    originalRims: { hex: "#1a1b1d", finish: "gloss" },
    demo: true,
    description: "Двухдверное спортивное купе со спойлером.",
  },
  {
    id: "orient-voyage",
    brand: "Ориент Демо",
    model: "Вояж",
    years: { from: 2017, to: 2023 },
    bodies: [
      { type: "wagon", asset: { kind: "procedural", preset: "wagon" } },
      { type: "sedan", asset: { kind: "procedural", preset: "sedan" } },
    ],
    originalPaint: { hex: "#1f3a68", finish: "metallic" },
    originalPaintName: "Синий металлик",
    originalRims: { hex: "#c4c8cc", finish: "metallic" },
    demo: true,
    description: "Практичный универсал для дальних поездок.",
  },
];

export const DEFAULT_CAR_ID = CATALOG[0].id;

export function getModel(id: string): CatalogModel | undefined {
  return CATALOG.find((m) => m.id === id);
}

export function getModelOrDefault(id: string): CatalogModel {
  return getModel(id) ?? CATALOG[0];
}

export function listBrands(): string[] {
  return [...new Set(CATALOG.map((m) => m.brand))];
}

export function modelsByBrand(brand: string): CatalogModel[] {
  return CATALOG.filter((m) => m.brand === brand);
}

export function yearsOf(model: CatalogModel): number[] {
  const out: number[] = [];
  for (let y = model.years.to; y >= model.years.from; y--) out.push(y);
  return out;
}

export function bodyVariant(model: CatalogModel, body: BodyType) {
  return model.bodies.find((b) => b.type === body) ?? model.bodies[0];
}

/** Детали, которые можно перекрасить отдельно у выбранного варианта кузова. */
export function availableParts(model: CatalogModel, body: BodyType): PartId[] {
  const asset = bodyVariant(model, body).asset;
  if (asset.kind === "procedural") return partsForSpec(BODY_PRESETS[asset.preset]);
  const mapped = new Set(asset.partMap.map((r) => r.part));
  return PART_ORDER.filter((p) => mapped.has(p));
}

export function carLabel(model: CatalogModel, year: number, bodyLabel: string): string {
  return `${model.brand} ${model.model}, ${year}, ${bodyLabel.toLowerCase()}`;
}
