import { Color, MeshPhysicalMaterial } from "three";
import { FINISHES } from "../data/finishes";
import type { Paint } from "../domain/types";

/** JSX-материал краски: все параметры задаются явно, чтобы смена покрытия не оставляла «хвостов». */
export function PaintMaterial({ paint }: { paint: Paint }) {
  const m = FINISHES[paint.finish].material;
  return (
    <meshPhysicalMaterial
      color={paint.hex}
      metalness={m.metalness}
      roughness={m.roughness}
      clearcoat={m.clearcoat}
      clearcoatRoughness={m.clearcoatRoughness}
      iridescence={m.iridescence}
      iridescenceIOR={m.iridescenceIOR}
      iridescenceThicknessRange={[180, 520]}
      sheen={m.sheen}
      sheenColor="#ffffff"
      sheenRoughness={0.4}
      envMapIntensity={m.envMapIntensity}
    />
  );
}

/** То же для императивного применения к мешам GLB-моделей. */
export function applyPaintToMaterial(mat: MeshPhysicalMaterial, paint: Paint) {
  const m = FINISHES[paint.finish].material;
  mat.color = new Color(paint.hex);
  mat.metalness = m.metalness;
  mat.roughness = m.roughness;
  mat.clearcoat = m.clearcoat;
  mat.clearcoatRoughness = m.clearcoatRoughness;
  mat.iridescence = m.iridescence;
  mat.iridescenceIOR = m.iridescenceIOR;
  mat.iridescenceThicknessRange = [180, 520];
  mat.sheen = m.sheen;
  mat.envMapIntensity = m.envMapIntensity;
  mat.needsUpdate = true;
}
