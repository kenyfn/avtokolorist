import type { BodyType, CatalogModel, ModelAsset, PartId } from "../domain/types";
import { BODY_PRESETS, partsForSpec } from "./bodyPresets";
import { PART_ORDER } from "./parts";

const MATERIAL_NAMES: Record<PartId | "body", string> = {
  body: "Paint_Body",
  hood: "Paint_Hood",
  roof: "Paint_Roof",
  trunk: "Paint_Trunk",
  bumpers: "Paint_Bumpers",
  mirrors: "Paint_Mirrors",
  rims: "Paint_Rims",
  spoiler: "Paint_Spoiler",
};

const OWN_MODEL = "Собственная модель проекта (scripts/blender/build_cars.py), без эмблем и надписей";

/**
 * GLB-модель, собранная генератором scripts/blender/build_cars.py.
 * Окрашиваемые детали определяются по именам материалов Paint_*.
 */
function blenderModel(file: string, parts: PartId[]): ModelAsset {
  return {
    kind: "gltf",
    url: `./models/${file}.glb`,
    license: OWN_MODEL,
    partMap: [
      ...parts.map((part) => ({ part, match: `\\b${MATERIAL_NAMES[part]}\\b` })),
      { part: "body" as const, match: `\\b${MATERIAL_NAMES.body}\\b` },
    ],
  };
}

const SEDAN_PARTS: PartId[] = ["hood", "roof", "trunk", "bumpers", "mirrors", "rims"];
const OPEN_PARTS: PartId[] = ["hood", "roof", "bumpers", "mirrors", "rims"];
const SPORT_PARTS: PartId[] = [...SEDAN_PARTS, "spoiler"];

/**
 * Каталог. 3D-модели построены в Blender скриптом scripts/blender/build_cars.py.
 *
 * «Демо Моторс» и «Ориент Демо» — вымышленные марки. Ferrari F40, Audi R8, Toyota Land Cruiser 200
 * и Prado 150 — упрощённые модели по габаритам и чертежам, без логотипов; перед коммерческим
 * показом проверьте права на использование образа автомобиля (см. README).
 * Свою лицензированную модель можно добавить записью с asset.kind = "gltf".
 */
export const CATALOG: CatalogModel[] = [
  {
    id: "demo-aurora",
    brand: "Демо Моторс",
    model: "Аврора",
    years: { from: 2019, to: 2025 },
    bodies: [
      { type: "sedan", asset: blenderModel("demo-aurora-sedan", SEDAN_PARTS) },
      { type: "wagon", asset: blenderModel("demo-aurora-wagon", OPEN_PARTS) },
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
    bodies: [{ type: "hatchback", asset: blenderModel("demo-city-hatchback", OPEN_PARTS) }],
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
    bodies: [{ type: "suv", asset: blenderModel("demo-trail-suv", OPEN_PARTS) }],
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
    bodies: [{ type: "coupe", asset: blenderModel("orient-strela-coupe", SPORT_PARTS) }],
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
      { type: "wagon", asset: blenderModel("orient-voyage-wagon", OPEN_PARTS) },
      { type: "sedan", asset: blenderModel("orient-voyage-sedan", SEDAN_PARTS) },
    ],
    originalPaint: { hex: "#1f3a68", finish: "metallic" },
    originalPaintName: "Синий металлик",
    originalRims: { hex: "#c4c8cc", finish: "metallic" },
    demo: true,
    description: "Практичный универсал для дальних поездок.",
  },
  {
    id: "ferrari-f40",
    brand: "Ferrari",
    model: "F40",
    years: { from: 1987, to: 1992 },
    bodies: [{ type: "coupe", asset: blenderModel("ferrari-f40", SPORT_PARTS) }],
    originalPaint: { hex: "#c1121f", finish: "gloss" },
    originalPaintName: "Красный глянец",
    originalRims: { hex: "#c4c8cc", finish: "metallic" },
    demo: false,
    description: "Среднемоторный суперкар с большим антикрылом. Упрощённая 3D-модель по чертежам, без эмблем.",
  },
  {
    id: "audi-r8",
    brand: "Audi",
    model: "R8 (1-е поколение)",
    years: { from: 2006, to: 2015 },
    bodies: [{ type: "coupe", asset: blenderModel("audi-r8", SEDAN_PARTS) }],
    originalPaint: { hex: "#b9bec4", finish: "metallic" },
    originalPaintName: "Серебристый металлик",
    originalRims: { hex: "#9da2a7", finish: "metallic" },
    demo: false,
    description: "Среднемоторное купе с контрастной боковой вставкой. Упрощённая 3D-модель по чертежам, без эмблем.",
  },
  {
    id: "toyota-lc200",
    brand: "Toyota",
    model: "Land Cruiser 200",
    years: { from: 2007, to: 2021 },
    bodies: [{ type: "suv", asset: blenderModel("toyota-lc200", OPEN_PARTS) }],
    originalPaint: { hex: "#0d0e10", finish: "gloss" },
    originalPaintName: "Чёрный глянец",
    originalRims: { hex: "#b9bec4", finish: "metallic" },
    demo: false,
    description: "Полноразмерный внедорожник. Упрощённая 3D-модель по чертежам, без эмблем.",
  },
  {
    id: "toyota-prado-150",
    brand: "Toyota",
    model: "Land Cruiser Prado 150",
    years: { from: 2009, to: 2023 },
    bodies: [{ type: "suv", asset: blenderModel("toyota-prado-150", OPEN_PARTS) }],
    originalPaint: { hex: "#f2f1ec", finish: "pearl" },
    originalPaintName: "Белый перламутр",
    originalRims: { hex: "#4a4f55", finish: "metallic" },
    demo: false,
    description: "Внедорожник с запасным колесом на двери, расширителями арок и подножками. Упрощённая 3D-модель, без эмблем.",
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
