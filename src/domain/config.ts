import { availableParts, bodyVariant, getModel, getModelOrDefault } from "../data/catalog";
import { isFinishId } from "../data/finishes";
import { isPartId } from "../data/parts";
import { isHex } from "./color";
import type { BodyType, CarConfig, CatalogModel, Paint, PartId, SharedFrom } from "./types";

export function createDefaultConfig(model: CatalogModel, body?: BodyType, year?: number): CarConfig {
  const variant = body ? bodyVariant(model, body) : model.bodies[0];
  const y = year && year >= model.years.from && year <= model.years.to ? year : model.years.to;
  return {
    version: 1,
    carId: model.id,
    year: y,
    bodyType: variant.type,
    paint: { ...model.originalPaint },
    parts: { rims: { ...model.originalRims } },
  };
}

/** Заводская («оригинальная») окраска для текущего автомобиля — для режима сравнения. */
export function originalConfigFor(config: CarConfig): CarConfig {
  return createDefaultConfig(getModelOrDefault(config.carId), config.bodyType, config.year);
}

export function effectivePaint(config: CarConfig, part: PartId | null): Paint {
  if (part && config.parts[part]) return config.parts[part]!;
  return config.paint;
}

function sanitizePaint(value: unknown): Paint | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const hex = typeof v.hex === "string" ? v.hex.toLowerCase() : null;
  if (!isHex(hex) || !isFinishId(v.finish)) return null;
  return { hex, finish: v.finish };
}

/**
 * Проверяет произвольные данные (localStorage, ссылка) и возвращает корректную конфигурацию
 * или null. Неизвестные детали и недоступные для кузова детали отбрасываются.
 */
export function sanitizeConfig(value: unknown): CarConfig | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (v.version !== 1 || typeof v.carId !== "string") return null;
  const model = getModel(v.carId);
  if (!model) return null;
  const body = model.bodies.find((b) => b.type === v.bodyType)?.type;
  if (!body) return null;
  const year = Number(v.year);
  if (!Number.isInteger(year) || year < model.years.from || year > model.years.to) return null;
  const paint = sanitizePaint(v.paint);
  if (!paint) return null;
  const allowed = new Set(availableParts(model, body));
  const parts: CarConfig["parts"] = {};
  if (v.parts && typeof v.parts === "object") {
    for (const [key, raw] of Object.entries(v.parts as Record<string, unknown>)) {
      if (!isPartId(key) || !allowed.has(key)) continue;
      const p = sanitizePaint(raw);
      if (p) parts[key] = p;
    }
  }
  return { version: 1, carId: model.id, year, bodyType: body, paint, parts };
}

// ---------- Ссылка «поделиться» ----------
// Вариант целиком кодируется в URL (base64url JSON), поэтому ссылка работает без сервера.

export interface SharePayload {
  config: CarConfig;
  from: SharedFrom;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(code: string): string {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeShare(payload: SharePayload): string {
  const compact = {
    c: payload.config,
    w: payload.from.workspaceId,
    wn: payload.from.workspaceName,
    wp: payload.from.workspacePhone,
    n: payload.from.variantName,
  };
  return toBase64Url(JSON.stringify(compact));
}

const str = (v: unknown, max = 120): string | null =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

export function decodeShare(code: string): SharePayload | null {
  try {
    if (!code || code.length > 6000) return null;
    const raw = JSON.parse(fromBase64Url(code)) as Record<string, unknown>;
    const config = sanitizeConfig(raw.c);
    if (!config) return null;
    return {
      config,
      from: {
        workspaceId: str(raw.w, 64),
        workspaceName: str(raw.wn),
        workspacePhone: str(raw.wp, 40),
        variantName: str(raw.n),
      },
    };
  } catch {
    return null;
  }
}

export function buildShareUrl(payload: SharePayload, base = window.location): string {
  return `${base.origin}${base.pathname}#/v/${encodeShare(payload)}`;
}
