import { Outlines, RoundedBox } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, type ReactNode } from "react";
import type { BodySpec } from "../data/bodyPresets";
import { effectivePaint } from "../domain/config";
import type { CarConfig, PartId } from "../domain/types";
import { buildCarGeometry, disposeCarGeometry } from "./carGeometry";
import { PaintMaterial } from "./PaintMaterial";

interface Props {
  spec: BodySpec;
  config: CarConfig;
  selected: PartId | null;
  interactive: boolean;
  onSelect(part: PartId | null): void;
}

const GLASS = { color: "#0b0f14", metalness: 0.2, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0 } as const;
const TRIM = { color: "#141516", metalness: 0.1, roughness: 0.6 } as const;

export function ProceduralCar({ spec, config, selected, interactive, onSelect }: Props) {
  const geo = useMemo(() => buildCarGeometry(spec), [spec]);
  useEffect(() => () => disposeCarGeometry(geo), [geo]);

  const f = spec.length / 2;
  const r = -spec.length / 2;
  const W = spec.width;

  const paintOf = (p: PartId | null) => effectivePaint(config, p);

  /** Обработчики выбора детали кликом по 3D-модели. */
  const pick = (part: PartId | null) =>
    interactive
      ? {
          onClick: (e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            onSelect(part);
          },
          onPointerOver: (e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
          },
          onPointerOut: () => {
            document.body.style.cursor = "";
          },
        }
      : {};

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  const outline = (part: PartId | null): ReactNode =>
    interactive && selected !== null && selected === part ? (
      <Outlines thickness={0.025} color="#4da3ff" screenspace={false} />
    ) : null;

  const doorXs =
    spec.doors === 4
      ? [spec.cowlX - 0.08, (spec.cowlX + spec.rearGlassBottomX) / 2 + 0.05, spec.rearAxle + spec.wheelRadius + 0.12]
      : [spec.cowlX - 0.08, (spec.cowlX + spec.rearGlassBottomX) / 2 - 0.25];
  const doorH = spec.beltY - spec.clearance - 0.16;
  const doorY = spec.clearance + 0.1 + doorH / 2;

  return (
    <group>
      {/* Кузов — основной цвет */}
      <mesh geometry={geo.body} castShadow {...pick(null)}>
        <PaintMaterial paint={paintOf(null)} />
      </mesh>
      <mesh geometry={geo.hood} castShadow {...pick("hood")}>
        <PaintMaterial paint={paintOf("hood")} />
        {outline("hood")}
      </mesh>
      <mesh geometry={geo.cabin} castShadow>
        <meshPhysicalMaterial {...GLASS} />
      </mesh>
      <mesh geometry={geo.roof} castShadow {...pick("roof")}>
        <PaintMaterial paint={paintOf("roof")} />
        {outline("roof")}
      </mesh>
      {geo.trunk && (
        <mesh geometry={geo.trunk} castShadow {...pick("trunk")}>
          <PaintMaterial paint={paintOf("trunk")} />
          {outline("trunk")}
        </mesh>
      )}

      {/* Бамперы */}
      {[f - 0.05, r + 0.05].map((x) => (
        <RoundedBox key={x} args={[0.24, 0.28, W + 0.02]} radius={0.09} smoothness={4} position={[x, spec.clearance + 0.15, 0]} castShadow {...pick("bumpers")}>
          <PaintMaterial paint={paintOf("bumpers")} />
          {outline("bumpers")}
        </RoundedBox>
      ))}
      {/* Решётка радиатора и нижний воздухозаборник */}
      <mesh position={[f + 0.005, (spec.clearance + 0.3 + spec.noseY - 0.16) / 2, 0]}>
        <boxGeometry args={[0.03, Math.max(0.06, spec.noseY - 0.16 - spec.clearance - 0.3), W * 0.42]} />
        <meshStandardMaterial {...TRIM} />
      </mesh>
      <mesh position={[f + 0.075, spec.clearance + 0.1, 0]}>
        <boxGeometry args={[0.02, 0.07, W * 0.6]} />
        <meshStandardMaterial {...TRIM} />
      </mesh>

      {/* Фары и фонари */}
      {[1, -1].map((side) => (
        <group key={side}>
          <mesh position={[f - 0.01, spec.noseY - 0.13, side * (W / 2 - 0.27)]}>
            <boxGeometry args={[0.06, 0.07, 0.4]} />
            <meshStandardMaterial color="#ffffff" emissive="#dfefff" emissiveIntensity={1.4} />
          </mesh>
          <mesh position={[r + 0.005, spec.tailY - 0.14, side * (W / 2 - 0.24)]}>
            <boxGeometry args={[0.05, 0.08, 0.42]} />
            <meshStandardMaterial color="#5a0008" emissive="#ff1a2e" emissiveIntensity={1.1} />
          </mesh>
        </group>
      ))}

      {/* Зеркала */}
      {[1, -1].map((side) => (
        <group key={`m${side}`} position={[spec.cowlX - 0.14, spec.beltY + 0.12, side * (W / 2 + 0.06)]}>
          <RoundedBox args={[0.2, 0.13, 0.17]} radius={0.05} smoothness={3} castShadow {...pick("mirrors")}>
            <PaintMaterial paint={paintOf("mirrors")} />
            {outline("mirrors")}
          </RoundedBox>
          <mesh position={[0.02, -0.07, -side * 0.07]}>
            <boxGeometry args={[0.08, 0.04, 0.08]} />
            <meshStandardMaterial {...TRIM} />
          </mesh>
        </group>
      ))}

      {/* Линии дверей и ручки */}
      {[1, -1].map((side) =>
        doorXs.map((x, i) => (
          <group key={`d${side}${i}`}>
            <mesh position={[x, doorY, side * (W / 2 + 0.002)]}>
              <boxGeometry args={[0.012, doorH, 0.004]} />
              <meshStandardMaterial color="#050506" roughness={0.9} />
            </mesh>
            {i < doorXs.length - 1 && (
              <mesh position={[x - 0.32, spec.beltY - 0.14, side * (W / 2 + 0.008)]}>
                <boxGeometry args={[0.16, 0.03, 0.02]} />
                <meshStandardMaterial color="#c9ccd0" metalness={1} roughness={0.2} />
              </mesh>
            )}
          </group>
        )),
      )}

      {/* Спойлер */}
      {spec.spoiler && (
        <group position={[r + 0.24, spec.tailY + 0.1, 0]}>
          <RoundedBox args={[0.26, 0.035, W * 0.78]} radius={0.015} smoothness={2} castShadow {...pick("spoiler")}>
            <PaintMaterial paint={paintOf("spoiler")} />
            {outline("spoiler")}
          </RoundedBox>
          {[1, -1].map((side) => (
            <mesh key={side} position={[0.02, -0.06, side * W * 0.28]}>
              <boxGeometry args={[0.06, 0.1, 0.03]} />
              <meshStandardMaterial {...TRIM} />
            </mesh>
          ))}
        </group>
      )}

      {/* Рейлинги */}
      {spec.roofRails &&
        [1, -1].map((side) => (
          <mesh key={`rail${side}`} position={[(spec.roofFrontX + spec.roofBackX) / 2, spec.roofY + 0.12, side * (geo.cabinWidth / 2 - 0.06)]}>
            <boxGeometry args={[Math.abs(spec.roofFrontX - spec.roofBackX) * 0.95, 0.035, 0.04]} />
            <meshStandardMaterial color="#1c1d1f" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}

      {/* Колёса */}
      {[spec.frontAxle, spec.rearAxle].map((x) =>
        [1, -1].map((side) => (
          <Wheel
            key={`${x}${side}`}
            position={[x, spec.wheelRadius, side * (W / 2 - spec.wheelWidth / 2 + 0.01)]}
            side={side}
            radius={spec.wheelRadius}
            width={spec.wheelWidth}
            pick={pick("rims")}
            outline={outline("rims")}
            rimPaint={paintOf("rims")}
          />
        )),
      )}
    </group>
  );
}

interface WheelProps {
  position: [number, number, number];
  side: number;
  radius: number;
  width: number;
  rimPaint: ReturnType<typeof effectivePaint>;
  pick: Record<string, unknown>;
  outline: ReactNode;
}

function Wheel({ position, side, radius, width, rimPaint, pick, outline }: WheelProps) {
  const rimR = radius * 0.64;
  const faceZ = side * (width / 2 - 0.01);
  return (
    <group position={position}>
      {/* Шина */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, width, 40, 1]} />
        <meshStandardMaterial color="#111213" roughness={0.92} />
      </mesh>
      <mesh rotation={[0, 0, 0]} position={[0, 0, side * (width / 2 - 0.02)]}>
        <torusGeometry args={[radius - 0.035, 0.035, 12, 40]} />
        <meshStandardMaterial color="#18191a" roughness={0.85} />
      </mesh>
      {/* Внутренняя часть диска */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, faceZ - side * 0.02]}>
        <cylinderGeometry args={[rimR, rimR, 0.02, 40]} />
        <meshStandardMaterial color="#0c0c0d" roughness={0.7} />
      </mesh>
      {/* Диск: обод, ступица и пять спиц */}
      <group {...pick}>
        <mesh position={[0, 0, faceZ]}>
          <torusGeometry args={[rimR, 0.028, 12, 48]} />
          <PaintMaterial paint={rimPaint} />
          {outline}
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, faceZ + side * 0.01]}>
          <cylinderGeometry args={[rimR * 0.24, rimR * 0.28, 0.05, 24]} />
          <PaintMaterial paint={rimPaint} />
          {outline}
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0, 0, faceZ]} rotation={[0, 0, (i * Math.PI * 2) / 5]}>
            <boxGeometry args={[0.055, rimR * 1.9, 0.035]} />
            <PaintMaterial paint={rimPaint} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
