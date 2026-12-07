import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { hexToHsv, hsvToHex, type Hsv } from "../domain/color";
import { t } from "../i18n";

interface Props {
  hex: string;
  onChange(hex: string): void;
  /** Вызывается по окончании выбора (отпускание указателя) — для истории цветов. */
  onCommit?(hex: string): void;
}

const SIZE = 220;

/** Цветовой круг (оттенок × насыщенность) + ползунок яркости. Управляется мышью, касанием и клавиатурой. */
export function ColorWheel({ hex, onChange, onCommit }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(hex));
  const dragging = useRef(false);

  // Синхронизация при внешнем изменении цвета (пресет, HEX-ввод), без потери оттенка у серых цветов.
  useEffect(() => {
    if (hsvToHex(hsv) !== hex) {
      const next = hexToHsv(hex);
      setHsv((prev) => ({ h: next.s === 0 || next.v === 0 ? prev.h : next.h, s: next.v === 0 ? prev.s : next.s, v: next.v }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const px = Math.round(SIZE * dpr);
    canvas.width = px;
    canvas.height = px;
    const img = ctx.createImageData(px, px);
    const r0 = px / 2;
    for (let y = 0; y < px; y++) {
      for (let x = 0; x < px; x++) {
        const dx = x - r0;
        const dy = y - r0;
        const d = Math.sqrt(dx * dx + dy * dy);
        const i = (y * px + x) * 4;
        if (d > r0) continue;
        const h = ((Math.atan2(-dy, dx) * 180) / Math.PI + 360) % 360;
        const hx = hsvToHex({ h, s: d / r0, v: 1 });
        img.data[i] = parseInt(hx.slice(1, 3), 16);
        img.data[i + 1] = parseInt(hx.slice(3, 5), 16);
        img.data[i + 2] = parseInt(hx.slice(5, 7), 16);
        img.data[i + 3] = d > r0 - 1 ? Math.round((r0 - d) * 255) : 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, []);

  const update = (next: Hsv) => {
    setHsv(next);
    onChange(hsvToHex(next));
  };

  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const r = rect.width / 2;
    const dx = e.clientX - rect.left - r;
    const dy = e.clientY - rect.top - r;
    const h = ((Math.atan2(-dy, dx) * 180) / Math.PI + 360) % 360;
    const s = Math.min(1, Math.sqrt(dx * dx + dy * dy) / r);
    update({ h, s, v: hsv.v === 0 ? 1 : hsv.v });
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 15 : 5;
    let next: Hsv | null = null;
    if (e.key === "ArrowLeft") next = { ...hsv, h: (hsv.h - step + 360) % 360 };
    if (e.key === "ArrowRight") next = { ...hsv, h: (hsv.h + step) % 360 };
    if (e.key === "ArrowUp") next = { ...hsv, s: Math.min(1, hsv.s + step / 100) };
    if (e.key === "ArrowDown") next = { ...hsv, s: Math.max(0, hsv.s - step / 100) };
    if (next) {
      e.preventDefault();
      update(next);
      onCommit?.(hsvToHex(next));
    }
  };

  const angle = (hsv.h * Math.PI) / 180;
  const mx = 50 + Math.cos(angle) * hsv.s * 50;
  const my = 50 - Math.sin(angle) * hsv.s * 50;

  return (
    <div className="wheel-wrap">
      <div
        className="wheel"
        role="slider"
        tabIndex={0}
        aria-label={t("Color wheel: left/right arrows change hue, up/down change saturation")}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        aria-valuetext={t("Hue {h}°, saturation {s}%", { h: Math.round(hsv.h), s: Math.round(hsv.s * 100) })}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && fromPointer(e)}
        onPointerUp={() => {
          dragging.current = false;
          onCommit?.(hsvToHex(hsv));
        }}
        onPointerCancel={() => (dragging.current = false)}
      >
        <canvas ref={canvasRef} aria-hidden="true" />
        <div className="wheel-dim" style={{ opacity: 1 - hsv.v }} aria-hidden="true" />
        <span className="wheel-marker" style={{ left: `${mx}%`, top: `${my}%`, background: hex }} aria-hidden="true" />
      </div>
      <label className="field brightness">
        <span>{t("Brightness: {v}%", { v: Math.round(hsv.v * 100) })}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(hsv.v * 100)}
          style={{ background: `linear-gradient(90deg, #000, ${hsvToHex({ ...hsv, v: 1 })})` }}
          onChange={(e) => update({ ...hsv, v: Number(e.target.value) / 100 })}
          onPointerUp={() => onCommit?.(hsvToHex(hsv))}
          onKeyUp={() => onCommit?.(hsvToHex(hsv))}
        />
      </label>
    </div>
  );
}
