// Базовые доменные типы. Не зависят от UI и от способа хранения данных,
// поэтому их можно переиспользовать на будущем сервере.

import type { Localized } from "../i18n";

export type FinishId = "gloss" | "matte" | "satin" | "metallic" | "pearl" | "chrome";

/** Детали, которые можно окрасить отдельно от основного цвета кузова. */
export type PartId = "hood" | "roof" | "trunk" | "bumpers" | "mirrors" | "rims" | "spoiler";

export type BodyType = "sedan" | "hatchback" | "suv" | "coupe" | "wagon";

export interface Paint {
  /** Цвет в формате #rrggbb (нижний регистр). */
  hex: string;
  finish: FinishId;
}

/** Полная конфигурация, которую видит клиент. Версионирована для миграций. */
export interface CarConfig {
  version: 1;
  carId: string;
  year: number;
  bodyType: BodyType;
  /** Основной цвет — применяется ко всем деталям без собственного цвета. */
  paint: Paint;
  /** Индивидуальные цвета деталей. */
  parts: Partial<Record<PartId, Paint>>;
}

// ---------- Каталог ----------

/** Правило сопоставления меша/материала GLB-модели с деталью (регулярное выражение). */
export interface GltfPartRule {
  part: PartId | "body";
  match: string;
}

export type ModelAsset =
  | { kind: "procedural"; preset: BodyType; scale?: { length?: number; width?: number; height?: number } }
  | {
      kind: "gltf";
      /** Путь к лицензированному файлу, например /models/my-car.glb (папка public/models). */
      url: string;
      partMap: GltfPartRule[];
      /** Источник и условия лицензии — обязательно для коммерческого показа. */
      license: string;
      /** Ссылка на страницу модели (для указания авторства по CC BY). */
      sourceUrl?: string;
    };

export interface BodyVariant {
  type: BodyType;
  asset: ModelAsset;
}

export interface CatalogModel {
  id: string;
  brand: string;
  model: string;
  years: { from: number; to: number };
  bodies: BodyVariant[];
  originalPaint: Paint;
  originalPaintName: Localized;
  originalRims: Paint;
  /** true — демонстрационная модель, не соответствующая реальному автомобилю. */
  demo: boolean;
  description: Localized;
}

// ---------- Бизнес-сущности ----------

export type Role = "admin" | "staff";

export interface Workspace {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  createdAt: string;
}

export interface User {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface SavedConfig {
  id: string;
  /** null — гостевое сохранение без входа в систему. */
  workspaceId: string | null;
  name: string;
  clientName: string;
  clientPhone: string;
  note: string;
  config: CarConfig;
  thumbnail: string | null;
  createdAt: string;
  createdBy: string | null;
}

export type LeadStatus = "new" | "in_progress" | "done" | "rejected";

export interface Lead {
  id: string;
  number: number;
  workspaceId: string | null;
  name: string;
  phone: string;
  email: string;
  comment: string;
  carLabel: string;
  config: CarConfig;
  status: LeadStatus;
  source: "configurator" | "shared_link";
  createdAt: string;
}

export interface SessionInfo {
  user: User;
  workspace: Workspace;
}

/** Метаданные варианта, открытого по ссылке. */
export interface SharedFrom {
  workspaceId: string | null;
  workspaceName: string | null;
  workspacePhone: string | null;
  variantName: string | null;
}
