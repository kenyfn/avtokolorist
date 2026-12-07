import { useGLTF } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Box3, Mesh, MeshPhysicalMaterial, Vector3, type Material, type Object3D } from "three";
import { effectivePaint } from "../domain/config";
import type { CarConfig, GltfPartRule, PartId } from "../domain/types";
import { applyPaintToMaterial } from "./PaintMaterial";

/** Правила по умолчанию для загруженных пользователем GLB: ищем «краску» по именам материалов/мешей. */
export const DEFAULT_GLTF_RULES: GltfPartRule[] = [
  { part: "rims", match: "rim|wheel_?disc|alloy|диск" },
  { part: "hood", match: "hood|bonnet|капот" },
  { part: "roof", match: "roof|крыш" },
  { part: "mirrors", match: "mirror|зеркал" },
  { part: "bumpers", match: "bumper|бампер" },
  { part: "body", match: "paint|body|carpaint|car_paint|кузов|exterior" },
];

interface Props {
  url: string;
  rules: GltfPartRule[];
  config: CarConfig;
  selected: PartId | null;
  interactive: boolean;
  onSelect(part: PartId | null): void;
  onMapped?(info: { paintedMeshes: number; totalMeshes: number }): void;
}

const TARGET_LENGTH = 4.6;

function matchPart(obj: Mesh, rules: GltfPartRule[]): PartId | "body" | null {
  const mats = (Array.isArray(obj.material) ? obj.material : [obj.material]) as Material[];
  const names = [obj.name, ...mats.map((m) => m?.name ?? "")].join(" ");
  for (const rule of rules) {
    try {
      if (new RegExp(rule.match, "i").test(names)) return rule.part;
    } catch {
      /* некорректное регулярное выражение в каталоге — пропускаем правило */
    }
  }
  return null;
}

/**
 * Загрузчик лицензированных GLB/GLTF. Модель масштабируется к длине ~4.6 м и ставится на «пол».
 * Окрашиваются только меши, совпавшие с правилами partMap.
 */
export function GltfCar({ url, rules, config, selected, interactive, onSelect, onMapped }: Props) {
  // Draco-декодер лежит локально в public/draco — сайт работает без внешних CDN.
  const gltf = useGLTF(url, "./draco/");

  const { root, painted } = useMemo(() => {
    const root: Object3D = gltf.scene.clone(true);
    const painted: { mesh: Mesh; part: PartId | "body"; material: MeshPhysicalMaterial }[] = [];
    root.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      const part = matchPart(mesh, rules);
      if (part) {
        const material = new MeshPhysicalMaterial();
        mesh.material = material;
        mesh.userData.part = part;
        painted.push({ mesh, part, material });
      }
    });
    // Нормализация размера и положения
    const box = new Box3().setFromObject(root);
    const size = box.getSize(new Vector3());
    const longest = Math.max(size.x, size.z) || 1;
    // Модели в метрах (2–7 м) оставляем в реальном масштабе, остальные приводим к ~4,6 м.
    const k = longest >= 2 && longest <= 7 ? 1 : TARGET_LENGTH / longest;
    root.scale.setScalar(k);
    // Длинная ось модели должна идти вдоль x
    if (size.z > size.x) root.rotation.y = Math.PI / 2;
    const box2 = new Box3().setFromObject(root);
    const center = box2.getCenter(new Vector3());
    root.position.set(-center.x, -box2.min.y, -center.z);
    return { root, painted };
  }, [gltf, rules]);

  useEffect(() => {
    let total = 0;
    root.traverse((o) => {
      if ((o as Mesh).isMesh) total++;
    });
    onMapped?.({ paintedMeshes: painted.length, totalMeshes: total });
  }, [root, painted, onMapped]);

  useEffect(() => {
    for (const p of painted) {
      applyPaintToMaterial(p.material, effectivePaint(config, p.part === "body" ? null : p.part));
      const isSel = interactive && selected !== null && p.part === selected;
      p.material.emissive.set(isSel ? "#1d4f99" : "#000000");
      p.material.emissiveIntensity = isSel ? 0.35 : 0;
    }
  }, [painted, config, selected, interactive]);

  useEffect(() => () => painted.forEach((p) => p.material.dispose()), [painted]);

  return (
    <primitive
      object={root}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!interactive) return;
        const part = (e.object.userData.part as PartId | "body" | undefined) ?? undefined;
        if (part === undefined) return;
        e.stopPropagation();
        onSelect(part === "body" ? null : part);
      }}
    />
  );
}
