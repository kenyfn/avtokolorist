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

/**
 * GLB-модель из public/models. Модели взяты с Sketchfab (лицензии CC BY 4.0 / Free Standard) и
 * подготовлены скриптом scripts/blender/prepare_sketchfab.py: эмблемы удалены, окрашиваемые
 * детали определяются по именам материалов Paint_*.
 */
function sketchfabModel(file: string, parts: PartId[], license: string, uid: string): ModelAsset {
  return {
    kind: "gltf",
    url: `./models/${file}.glb`,
    license,
    sourceUrl: `https://sketchfab.com/models/${uid}`,
    partMap: [
      ...parts.map((part) => ({ part, match: `\\b${MATERIAL_NAMES[part]}\\b` })),
      { part: "body" as const, match: `\\b${MATERIAL_NAMES.body}\\b` },
    ],
  };
}

const ALL_PARTS: PartId[] = ["hood", "roof", "trunk", "bumpers", "mirrors", "rims"];
const NO_MIRRORS: PartId[] = ["hood", "roof", "trunk", "bumpers", "rims"];

/**
 * Каталог. «Demo Motors» — вымышленная марка (обобщённые модели без прототипа).
 * Модели реальных автомобилей показаны без эмблем; перед коммерческим использованием
 * проверьте права на товарные знаки и дизайн (см. README).
 * Свою лицензированную модель можно добавить записью с asset.kind = "gltf".
 */
export const CATALOG: CatalogModel[] = [
  {
    id: "demo-aurora",
    brand: "Demo Motors",
    model: "Aurora",
    years: { from: 2019, to: 2025 },
    bodies: [
      {
        type: "sedan",
        asset: sketchfabModel("demo-sedan", ALL_PARTS, "“Generic Sedan Car” by mmcworks, CC BY 4.0", "58c33766470d46e7b2aed542650494e5"),
      },
    ],
    originalPaint: { hex: "#1f3a68", finish: "metallic" },
    originalPaintName: { en: "Blue metallic", ru: "Синий металлик", kk: "Көк металлик" },
    originalRims: { hex: "#c4c8cc", finish: "metallic" },
    demo: true,
    description: {
      en: "Mid-size business sedan. A generic model with no real-world prototype.",
      ru: "Бизнес-седан среднего класса. Обобщённая модель без реального прототипа.",
      kk: "Орта класты бизнес-седан. Нақты прототипі жоқ жалпы модель.",
    },
  },
  {
    id: "demo-city",
    brand: "Demo Motors",
    model: "City",
    years: { from: 2018, to: 2024 },
    bodies: [
      {
        type: "hatchback",
        asset: sketchfabModel(
          "demo-hatchback",
          NO_MIRRORS,
          "“Car Generic Hatchback GameReady” by zerohitbox7, Sketchfab Free Standard",
          "9d21deaa0174412283965baf323133a1",
        ),
      },
    ],
    originalPaint: { hex: "#f26b1d", finish: "gloss" },
    originalPaintName: { en: "Orange gloss", ru: "Оранжевый глянец", kk: "Қызғылт сары жылтыр" },
    originalRims: { hex: "#c4c8cc", finish: "metallic" },
    demo: true,
    description: {
      en: "Compact city hatchback with raised ground clearance. A generic model.",
      ru: "Компактный городской хэтчбек с увеличенным клиренсом. Обобщённая модель.",
      kk: "Клиренсі биік ықшам қалалық хэтчбек. Жалпы модель.",
    },
  },
  {
    id: "ferrari-f40",
    brand: "Ferrari",
    model: "F40",
    years: { from: 1987, to: 1992 },
    bodies: [
      {
        type: "coupe",
        asset: sketchfabModel(
          "ferrari-f40",
          [...ALL_PARTS, "spoiler"],
          "“1987 Ferrari F40” by ddiaz-design, CC BY 4.0",
          "80b0cdeb364b4223a006f3be12f16dc4",
        ),
      },
    ],
    originalPaint: { hex: "#c1121f", finish: "gloss" },
    originalPaintName: { en: "Red gloss", ru: "Красный глянец", kk: "Қызыл жылтыр" },
    originalRims: { hex: "#c4c8cc", finish: "metallic" },
    demo: false,
    description: {
      en: "Mid-engine supercar with a large rear wing. Shown without badges.",
      ru: "Среднемоторный суперкар с большим антикрылом. Показан без эмблем.",
      kk: "Үлкен артқы қанаты бар орта қозғалтқышты суперкар. Эмблемаларсыз көрсетілген.",
    },
  },
  {
    id: "audi-r8",
    brand: "Audi",
    model: "R8 (1st gen)",
    years: { from: 2006, to: 2015 },
    bodies: [
      {
        type: "coupe",
        asset: sketchfabModel("audi-r8", NO_MIRRORS, "“2008 Audi R8” by niev, CC BY 4.0", "b708a43babc64830943cd4525a31e414"),
      },
    ],
    originalPaint: { hex: "#b9bec4", finish: "metallic" },
    originalPaintName: { en: "Silver metallic", ru: "Серебристый металлик", kk: "Күміс металлик" },
    originalRims: { hex: "#9da2a7", finish: "metallic" },
    demo: false,
    description: {
      en: "Mid-engine coupe with contrasting side blades. Shown without badges.",
      ru: "Среднемоторное купе с контрастной боковой вставкой. Показано без эмблем.",
      kk: "Бүйірінде контрастты қыстырмасы бар орта қозғалтқышты купе. Эмблемаларсыз көрсетілген.",
    },
  },
  {
    id: "toyota-lc200",
    brand: "Toyota",
    model: "Land Cruiser 200",
    years: { from: 2007, to: 2021 },
    bodies: [
      {
        type: "suv",
        asset: sketchfabModel("toyota-lc200", ALL_PARTS, "“2010 Toyota Land Cruiser” by niev, CC BY 4.0", "91d1e1d8e6914417b613e3b743abe1fe"),
      },
    ],
    originalPaint: { hex: "#0d0e10", finish: "gloss" },
    originalPaintName: { en: "Gloss black", ru: "Чёрный глянец", kk: "Қара жылтыр" },
    originalRims: { hex: "#b9bec4", finish: "metallic" },
    demo: false,
    description: {
      en: "Full-size SUV. Shown without badges.",
      ru: "Полноразмерный внедорожник. Показан без эмблем.",
      kk: "Толық өлшемді жол талғамайтын көлік. Эмблемаларсыз көрсетілген.",
    },
  },
  {
    id: "toyota-prado-150",
    brand: "Toyota",
    model: "Land Cruiser Prado 150",
    years: { from: 2009, to: 2023 },
    bodies: [
      {
        type: "suv",
        asset: sketchfabModel(
          "toyota-prado-150",
          ALL_PARTS,
          "“2013 Toyota Land Cruiser Prado” by Romanov13, CC BY 4.0",
          "8d2aa08e92da4c698ef922a71bae8729",
        ),
      },
    ],
    originalPaint: { hex: "#f2f1ec", finish: "pearl" },
    originalPaintName: { en: "Pearl white", ru: "Белый перламутр", kk: "Ақ інжу" },
    originalRims: { hex: "#4a4f55", finish: "metallic" },
    demo: false,
    description: {
      en: "Mid-size SUV with side steps. Shown without badges.",
      ru: "Среднеразмерный внедорожник с подножками. Показан без эмблем.",
      kk: "Баспалдақтары бар орта өлшемді жол талғамайтын көлік. Эмблемаларсыз көрсетілген.",
    },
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
