import { ContactShadows, Environment, Lightformer, OrbitControls, useProgress } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { Vector3 } from "three";
import { BODY_PRESETS } from "../data/bodyPresets";
import { bodyVariant, getModelOrDefault } from "../data/catalog";
import type { CarConfig, GltfPartRule, PartId } from "../domain/types";
import { ErrorBoundary } from "../components/ui/ErrorBoundary";
import { DEFAULT_GLTF_RULES, GltfCar } from "./GltfCar";
import { ProceduralCar } from "./ProceduralCar";
import { t } from "../i18n";

type OrbitControlsImpl = { target: Vector3; update(): void };

export interface ViewerHandle {
  zoom(factor: number): void;
  resetView(): void;
  /** Снимок текущего ракурса в JPEG (data URL), уменьшенный до превью. */
  capture(): string | null;
}

interface Props {
  config: CarConfig;
  selected: PartId | null;
  interactive: boolean;
  autoRotate: boolean;
  customModelUrl: string | null;
  onSelect(part: PartId | null): void;
  onModelError(message: string): void;
  handleRef: Ref<ViewerHandle>;
}

const INITIAL_CAMERA = new Vector3(6.6, 2.5, 7.6);
const TARGET = new Vector3(0, 0.65, 0);
const MIN_DIST = 3.6;
const MAX_DIST = 20;

/** Начальная позиция камеры: на узких (портретных) экранах отодвигаем её, чтобы машина помещалась. */
function fittedCamera(aspect: number): Vector3 {
  const k = aspect < 1.25 ? Math.min(1.9, 1.25 / Math.max(aspect, 0.4)) : 1;
  return TARGET.clone().add(INITIAL_CAMERA.clone().sub(TARGET).multiplyScalar(k));
}

export function isWebGLAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Мост между React-интерфейсом и камерой/рендерером внутри Canvas. */
function ViewerBridge({ handleRef }: { handleRef: Ref<ViewerHandle> }) {
  const { gl, scene, camera, controls, size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const portrait = aspect < 1.25;
  // Подгоняем дистанцию при первом показе и при смене ориентации экрана. Делаем это в цикле
  // кадров, когда холст уже имеет размер и OrbitControls зарегистрированы, — иначе при
  // перезагрузке страницы камера могла остаться направленной мимо машины.
  const fitted = useRef<boolean | null>(null);
  useEffect(() => {
    fitted.current = false;
  }, [portrait]);
  useFrame(() => {
    if (fitted.current !== false || size.width === 0 || size.height === 0 || !controls) return;
    const c = controls as unknown as OrbitControlsImpl;
    camera.position.copy(fittedCamera(aspect));
    c.target.copy(TARGET);
    c.update();
    fitted.current = true;
  });
  useImperativeHandle(
    handleRef,
    () => ({
      zoom(factor) {
        const c = controls as unknown as OrbitControlsImpl | null;
        const target = c?.target ?? TARGET;
        const dir = camera.position.clone().sub(target);
        const len = Math.min(MAX_DIST, Math.max(MIN_DIST, dir.length() * factor));
        camera.position.copy(target.clone().add(dir.setLength(len)));
        c?.update();
      },
      resetView() {
        const c = controls as unknown as OrbitControlsImpl | null;
        camera.position.copy(fittedCamera(aspect));
        c?.target.copy(TARGET);
        c?.update();
      },
      capture() {
        try {
          gl.render(scene, camera);
          const src = gl.domElement;
          const w = 480;
          const h = 300;
          const out = document.createElement("canvas");
          out.width = w;
          out.height = h;
          const ctx = out.getContext("2d");
          if (!ctx) return null;
          ctx.fillStyle = "#1a1f27";
          ctx.fillRect(0, 0, w, h);
          const scale = Math.max(w / src.width, h / src.height);
          const dw = src.width * scale;
          const dh = src.height * scale;
          ctx.drawImage(src, (w - dw) / 2, (h - dh) / 2, dw, dh);
          return out.toDataURL("image/jpeg", 0.72);
        } catch {
          return null;
        }
      },
    }),
    [gl, scene, camera, controls, aspect],
  );
  return null;
}

function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      {/* Студийный свет: светящиеся панели дают красивые отражения на лаке */}
      <Lightformer intensity={2.2} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={[10, 10, 1]} />
      {[2, 0, 2, 0, 2, 0].map((x, i) => (
        <Lightformer key={i} intensity={1.2} rotation-x={Math.PI / 2} position={[x, 4, i * 4 - 10]} scale={[4, 1, 1]} />
      ))}
      <Lightformer intensity={1.8} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={[20, 0.5, 1]} />
      <Lightformer intensity={1.8} rotation-y={-Math.PI / 2} position={[10, 1, 0]} scale={[20, 1, 1]} />
      <Lightformer form="ring" color="#9ec5ff" intensity={4} scale={2} position={[10, 5, 10]} onUpdate={(self) => self.lookAt(0, 0, 0)} />
    </Environment>
  );
}

function LoadingOverlay() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <div className="viewer-loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      {t("Loading model…")} {Math.round(progress)}%
    </div>
  );
}

export function CarViewer({ config, selected, interactive, autoRotate, customModelUrl, onSelect, onModelError, handleRef }: Props) {
  const [webgl] = useState(isWebGLAvailable);
  const model = getModelOrDefault(config.carId);
  const asset = bodyVariant(model, config.bodyType).asset;

  const gltfSource: { url: string; rules: GltfPartRule[] } | null = useMemo(() => {
    if (customModelUrl) return { url: customModelUrl, rules: DEFAULT_GLTF_RULES };
    if (asset.kind === "gltf") return { url: asset.url, rules: asset.partMap };
    return null;
  }, [customModelUrl, asset]);

  const spec = BODY_PRESETS[asset.kind === "procedural" ? asset.preset : config.bodyType];

  useEffect(() => {
    if (!webgl) onModelError(t("Your browser does not support WebGL, so the 3D view is unavailable."));
  }, [webgl, onModelError]);

  if (!webgl) {
    return (
      <div className="viewer-fallback" role="alert">
        <strong>{t("3D view unavailable")}</strong>
        <p>
          {t(
            "Your browser or graphics driver does not support WebGL. Open the site in a current version of Chrome, Edge, Firefox or Safari. Everything else (color choice, saving, quote requests) still works.",
          )}
        </p>
      </div>
    );
  }

  const procedural = (
    <ProceduralCar spec={spec} config={config} selected={selected} interactive={interactive} onSelect={onSelect} />
  );

  return (
    <>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: INITIAL_CAMERA.toArray(), fov: 35, near: 0.1, far: 100 }}
        gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true }}
        aria-label={t("Interactive 3D car model. Drag to rotate; scroll or pinch to zoom.")}
        onPointerMissed={() => undefined}
      >
        <ambientLight intensity={0.25} />
        <directionalLight position={[4, 8, 5]} intensity={1.1} castShadow shadow-mapSize={[1024, 1024]} />
        <Suspense fallback={null}>
          <Studio />
        </Suspense>
        {gltfSource ? (
          <ErrorBoundary
            resetKey={gltfSource.url}
            onError={() => onModelError(t("Could not load the 3D model. A demo model is shown instead."))}
            fallback={procedural}
          >
            <Suspense fallback={null}>
              <GltfCar url={gltfSource.url} rules={gltfSource.rules} config={config} selected={selected} interactive={interactive} onSelect={onSelect} />
            </Suspense>
          </ErrorBoundary>
        ) : (
          procedural
        )}
        <ContactShadows position={[0, 0.001, 0]} opacity={0.65} scale={12} blur={2.4} far={3} resolution={512} color="#000000" />
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.002, 0]} receiveShadow>
          <circleGeometry args={[7, 64]} />
          <meshStandardMaterial color="#20252d" roughness={0.9} transparent opacity={0.55} />
        </mesh>
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={MIN_DIST}
          maxDistance={MAX_DIST}
          maxPolarAngle={Math.PI / 2.08}
          target={TARGET.toArray()}
          autoRotate={autoRotate}
          autoRotateSpeed={0.8}
          enableDamping
        />
        <ViewerBridge handleRef={handleRef} />
      </Canvas>
      <LoadingOverlay />
    </>
  );
}
