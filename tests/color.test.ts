import { describe, expect, it } from "vitest";
import { hexToHsv, hexToRgb, hsvToHex, normalizeHex, readableTextOn, rgbToHex } from "../src/domain/color";

describe("color", () => {
  it("normalizes hex input", () => {
    expect(normalizeHex("#ABC")).toBe("#aabbcc");
    expect(normalizeHex(" 1565ff ")).toBe("#1565ff");
    expect(normalizeHex("#12345")).toBeNull();
    expect(normalizeHex("zzzzzz")).toBeNull();
  });

  it("converts rgb <-> hex", () => {
    expect(hexToRgb("#1565ff")).toEqual({ r: 21, g: 101, b: 255 });
    expect(rgbToHex({ r: 300, g: -5, b: 127.6 })).toBe("#ff0080");
  });

  it("round-trips through hsv", () => {
    for (const hex of ["#000000", "#ffffff", "#c1121f", "#0f5b45", "#8a8d8f", "#f6c400"]) {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    }
  });

  it("chooses readable text color", () => {
    expect(readableTextOn("#ffffff")).toBe("#000000");
    expect(readableTextOn("#0d0e10")).toBe("#ffffff");
  });
});
