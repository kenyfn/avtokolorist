import { describe, expect, it } from "vitest";
import { CATALOG, availableParts } from "../src/data/catalog";
import { createDefaultConfig, decodeShare, effectivePaint, encodeShare, sanitizeConfig } from "../src/domain/config";
import { normalizePhone } from "../src/domain/validation";
import { can } from "../src/domain/permissions";

describe("config", () => {
  const sedan = CATALOG[0];

  it("creates a default config with original paint", () => {
    const c = createDefaultConfig(sedan);
    expect(c.paint).toEqual(sedan.originalPaint);
    expect(c.year).toBe(sedan.years.to);
    expect(effectivePaint(c, "hood")).toEqual(sedan.originalPaint);
    expect(effectivePaint(c, "rims")).toEqual(sedan.originalRims);
  });

  it("rejects invalid data and drops unavailable parts", () => {
    expect(sanitizeConfig(null)).toBeNull();
    expect(sanitizeConfig({ version: 1, carId: "nope" })).toBeNull();
    const c = createDefaultConfig(sedan);
    expect(sanitizeConfig({ ...c, paint: { hex: "red", finish: "gloss" } })).toBeNull();
    expect(sanitizeConfig({ ...c, year: 1900 })).toBeNull();
    // У седана нет спойлера — деталь должна быть отброшена
    const withSpoiler = { ...c, parts: { ...c.parts, spoiler: { hex: "#000000", finish: "gloss" } } };
    expect(availableParts(sedan, "sedan")).not.toContain("spoiler");
    expect(sanitizeConfig(withSpoiler)?.parts.spoiler).toBeUndefined();
  });

  it("encodes and decodes a share link with unicode metadata", () => {
    const c = createDefaultConfig(CATALOG[3]);
    c.parts.roof = { hex: "#0d0e10", finish: "gloss" };
    const code = encodeShare({
      config: c,
      from: { workspaceId: "ws-1", workspaceName: "Детейлинг «Глянец»", workspacePhone: "+79990000000", variantName: "Чёрная крыша" },
    });
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    const decoded = decodeShare(code);
    expect(decoded?.config).toEqual(c);
    expect(decoded?.from.workspaceName).toBe("Детейлинг «Глянец»");
    expect(decodeShare("broken!!")).toBeNull();
  });
});

describe("validation & permissions", () => {
  it("normalizes phones", () => {
    expect(normalizePhone("8 (900) 123-45-67")).toBe("+79001234567");
    expect(normalizePhone("9001234567")).toBe("+79001234567");
    expect(normalizePhone("123")).toBeNull();
    expect(normalizePhone("+7 900 abc 45 67")).toBeNull();
  });

  it("applies role matrix", () => {
    expect(can({ role: "admin" }, "members:manage")).toBe(true);
    expect(can({ role: "staff" }, "members:manage")).toBe(false);
    expect(can({ role: "staff" }, "leads:update")).toBe(true);
    expect(can(null, "configs:create")).toBe(false);
  });
});
