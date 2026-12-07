import { ExtrudeGeometry, Shape } from "three";
import type { BodySpec } from "../data/bodyPresets";

/**
 * Процедурная демонстрационная модель автомобиля.
 * Боковой профиль каждой панели задаётся 2D-фигурой и выдавливается по ширине
 * со скруглением кромок — получаются отдельные панели с естественными зазорами.
 */

/** Выдавливание фигуры по оси z на полную ширину width (с учётом фаски), по центру. */
function extrude(shape: Shape, width: number, bevel: number, curveSegments = 24): ExtrudeGeometry {
  const geo = new ExtrudeGeometry(shape, {
    depth: Math.max(0.01, width - 2 * bevel),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 5,
    curveSegments,
  });
  geo.translate(0, 0, -(width - 2 * bevel) / 2);
  geo.computeVertexNormals();
  return geo;
}

export interface CarGeometry {
  body: ExtrudeGeometry;
  hood: ExtrudeGeometry;
  cabin: ExtrudeGeometry;
  roof: ExtrudeGeometry;
  trunk: ExtrudeGeometry | null;
  cabinWidth: number;
}

export function buildCarGeometry(s: BodySpec): CarGeometry {
  const f = s.length / 2;
  const r = -s.length / 2;
  const cy = s.wheelRadius;
  const ar = s.wheelRadius + 0.07; // радиус колёсной арки
  const bodyBevel = 0.06;

  // --- Нижняя часть кузова (борта, крылья, нос и корма) с вырезами арок ---
  const b = new Shape();
  b.moveTo(r + 0.2, s.clearance);
  b.lineTo(s.rearAxle - ar, s.clearance);
  b.absarc(s.rearAxle, cy, ar, Math.PI, 0, true);
  b.lineTo(s.rearAxle + ar, s.clearance);
  b.lineTo(s.frontAxle - ar, s.clearance);
  b.absarc(s.frontAxle, cy, ar, Math.PI, 0, true);
  b.lineTo(s.frontAxle + ar, s.clearance);
  b.lineTo(f - 0.2, s.clearance);
  b.quadraticCurveTo(f, s.clearance, f, s.clearance + 0.2);
  b.lineTo(f, s.noseY - 0.14);
  b.quadraticCurveTo(f, s.noseY - 0.06, f - 0.12, s.noseY - 0.06);
  b.lineTo(s.cowlX, s.beltY - 0.02);
  b.lineTo(s.rearGlassBottomX, s.beltY - 0.02);
  b.lineTo(r + 0.14, s.tailY - 0.06);
  b.quadraticCurveTo(r, s.tailY - 0.06, r, s.tailY - 0.2);
  b.lineTo(r, s.clearance + 0.2);
  b.quadraticCurveTo(r, s.clearance, r + 0.2, s.clearance);
  const body = extrude(b, s.width, bodyBevel, 32);

  // --- Капот: слегка выпуклая панель от носа до основания лобового стекла ---
  const h = new Shape();
  h.moveTo(f - 0.1, s.noseY - 0.1);
  h.lineTo(s.cowlX + 0.02, s.beltY - 0.06);
  h.lineTo(s.cowlX + 0.02, s.cowlY - 0.02);
  h.quadraticCurveTo((f + s.cowlX) / 2, (s.noseY + s.cowlY) / 2 + 0.06, f - 0.16, s.noseY);
  h.quadraticCurveTo(f - 0.07, s.noseY - 0.01, f - 0.1, s.noseY - 0.1);
  const hood = extrude(h, s.width - 0.16, 0.035);

  // --- Салон (остекление): тёмная «капсула», поверх которой лежит крыша ---
  const cabinBevel = 0.05;
  const cabinWidth = s.width - 2 * s.cabinInset;
  const c = new Shape();
  c.moveTo(s.cowlX, s.beltY - 0.03);
  c.lineTo(s.cowlX, s.cowlY);
  c.lineTo(s.roofFrontX + 0.14, s.roofY - 0.05);
  c.quadraticCurveTo(s.roofFrontX, s.roofY, s.roofFrontX - 0.16, s.roofY);
  c.lineTo(s.roofBackX + 0.16, s.roofY);
  c.quadraticCurveTo(s.roofBackX, s.roofY, s.roofBackX - 0.06, s.roofY - 0.08);
  c.lineTo(s.rearGlassBottomX, s.deckY);
  c.lineTo(s.rearGlassBottomX, s.beltY - 0.03);
  const cabin = extrude(c, cabinWidth, cabinBevel);

  // --- Крыша: отдельная панель поверх салона ---
  const roofBottom = s.roofY + cabinBevel - 0.02;
  const rf = new Shape();
  rf.moveTo(s.roofFrontX - 0.06, roofBottom);
  rf.lineTo(s.roofBackX + 0.06, roofBottom);
  rf.lineTo(s.roofBackX + 0.08, roofBottom + 0.03);
  rf.quadraticCurveTo((s.roofFrontX + s.roofBackX) / 2, roofBottom + 0.055, s.roofFrontX - 0.08, roofBottom + 0.03);
  const roof = extrude(rf, cabinWidth + 0.04, 0.025);

  // --- Крышка багажника (только седан/купе) ---
  let trunk: ExtrudeGeometry | null = null;
  if (s.hasTrunk) {
    const t = new Shape();
    t.moveTo(s.rearGlassBottomX - 0.03, s.beltY - 0.04);
    t.lineTo(s.rearGlassBottomX - 0.03, s.deckY);
    t.lineTo(r + 0.18, s.tailY);
    t.quadraticCurveTo(r + 0.04, s.tailY, r + 0.06, s.tailY - 0.1);
    t.lineTo(r + 0.16, s.tailY - 0.1);
    trunk = extrude(t, s.width - 0.2, 0.03);
  }

  return { body, hood, cabin, roof, trunk, cabinWidth };
}

export function disposeCarGeometry(g: CarGeometry) {
  g.body.dispose();
  g.hood.dispose();
  g.cabin.dispose();
  g.roof.dispose();
  g.trunk?.dispose();
}
