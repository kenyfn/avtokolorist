import { FINISHES } from "../../data/finishes";
import type { Paint } from "../../domain/types";

/** Круглая плашка цвета с имитацией покрытия. */
export function Swatch({ paint, size = 28, label }: { paint: Paint; size?: number; label?: string }) {
  return (
    <span
      className="swatch-dot"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        width: size,
        height: size,
        backgroundColor: paint.hex,
        backgroundImage: FINISHES[paint.finish].previewOverlay,
      }}
    />
  );
}
