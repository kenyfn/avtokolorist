import { useEffect, useId, useState } from "react";
import { SWATCH_GROUPS } from "../../data/colors";
import { FINISHES } from "../../data/finishes";
import { PARTS } from "../../data/parts";
import { hexToRgb, normalizeHex, readableTextOn, rgbToHex } from "../../domain/color";
import { effectivePaint } from "../../domain/config";
import { useConfigurator } from "../../state/configuratorStore";
import { ColorWheel } from "../ColorWheel";
import { TargetBanner } from "./TargetBanner";
import { t } from "../../i18n";

type Mode = "palette" | "wheel" | "code";

export function ColorTab() {
  const { config, target, setColor, applyPaint, addRecent, recentColors } = useConfigurator();
  const paint = effectivePaint(config, target);
  const [mode, setMode] = useState<Mode>("palette");
  const [withFinish, setWithFinish] = useState(true);

  return (
    <div className="tab-body">
      <TargetBanner />
      <div className="segmented" role="radiogroup" aria-label={t("Color picker mode")}>
        {(
          [
            ["palette", t("Palette")],
            ["wheel", t("Color wheel")],
            ["code", "HEX / RGB"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="radio" aria-checked={mode === id} className={mode === id ? "is-active" : ""} onClick={() => setMode(id)}>
            {label}
          </button>
        ))}
      </div>

      {mode === "palette" && (
        <>
          <label className="check small">
            <input type="checkbox" checked={withFinish} onChange={(e) => setWithFinish(e.target.checked)} />
            {t("Apply together with the recommended finish")}
          </label>
          {SWATCH_GROUPS.map((g) => (
            <section key={g.id} className="swatch-group" aria-label={g.label}>
              <h3>{g.label}</h3>
              <div className="swatch-grid">
                {g.swatches.map((s) => {
                  const active = paint.hex === s.hex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`swatch-btn${active ? " is-active" : ""}`}
                      aria-pressed={active}
                      title={`${s.name} · ${s.hex.toUpperCase()} · ${FINISHES[s.suggestedFinish].label}`}
                      onClick={() => {
                        if (withFinish) applyPaint(s.hex, s.suggestedFinish);
                        else setColor(s.hex);
                        addRecent(s.hex);
                      }}
                    >
                      <span
                        className="swatch-fill"
                        style={{ backgroundColor: s.hex, backgroundImage: FINISHES[s.suggestedFinish].previewOverlay }}
                        aria-hidden="true"
                      >
                        {active && <span style={{ color: readableTextOn(s.hex) }}>✓</span>}
                      </span>
                      <span className="swatch-name">{s.name}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </>
      )}

      {mode === "wheel" && (
        <ColorWheel hex={paint.hex} onChange={setColor} onCommit={addRecent} />
      )}

      {mode === "code" && <CodeInputs hex={paint.hex} onApply={(hex) => (setColor(hex), addRecent(hex))} />}

      {recentColors.length > 0 && (
        <section className="swatch-group" aria-label={t("Recent colors")}>
          <h3>{t("Recent")}</h3>
          <div className="recent-row">
            {recentColors.map((hex) => (
              <button
                key={hex}
                type="button"
                className="recent-btn"
                style={{ background: hex }}
                onClick={() => setColor(hex)}
                aria-label={t("Recent color {hex}", { hex: hex.toUpperCase() })}
                title={hex.toUpperCase()}
              />
            ))}
          </div>
        </section>
      )}

      <p className="small muted">
        {t("On-screen color depends on the display and lighting. Check the shade against a physical sample before painting.")}
        {target ? ` ${t("Now editing: {part}.", { part: PARTS[target].label.toLowerCase() })}` : ""}
      </p>
    </div>
  );
}

function CodeInputs({ hex, onApply }: { hex: string; onApply(hex: string): void }) {
  const ids = { hex: useId(), err: useId() };
  const [hexText, setHexText] = useState(hex.toUpperCase());
  const [rgb, setRgb] = useState(hexToRgb(hex));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setHexText(hex.toUpperCase());
    setRgb(hexToRgb(hex));
    setError(null);
  }, [hex]);

  const applyHex = () => {
    const n = normalizeHex(hexText);
    if (!n) return setError(t("Enter a code as #RRGGBB or #RGB, e.g. #1565FF."));
    setError(null);
    onApply(n);
  };

  const applyRgb = (next: typeof rgb) => {
    setRgb(next);
    const valid = [next.r, next.g, next.b].every((v) => Number.isInteger(v) && v >= 0 && v <= 255);
    if (!valid) return setError(t("R, G and B must be whole numbers from 0 to 255."));
    setError(null);
    onApply(rgbToHex(next));
  };

  return (
    <div className="code-inputs">
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          applyHex();
        }}
      >
        <label className="field grow" htmlFor={ids.hex}>
          <span>{t("HEX code")}</span>
          <input
            id={ids.hex}
            value={hexText}
            maxLength={7}
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={error ? ids.err : undefined}
            onChange={(e) => setHexText(e.target.value)}
            onBlur={applyHex}
          />
        </label>
        <button type="submit" className="btn">
          {t("Apply")}
        </button>
      </form>
      <div className="grid-3">
        {(["r", "g", "b"] as const).map((ch) => (
          <label key={ch} className="field">
            <span>{ch.toUpperCase()}</span>
            <input
              type="number"
              min={0}
              max={255}
              step={1}
              value={Number.isNaN(rgb[ch]) ? "" : rgb[ch]}
              onChange={(e) => applyRgb({ ...rgb, [ch]: e.target.value === "" ? NaN : Number(e.target.value) })}
            />
          </label>
        ))}
      </div>
      {error && (
        <p id={ids.err} className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="code-preview" style={{ background: hex, color: readableTextOn(hex) }}>
        {hex.toUpperCase()} · RGB {hexToRgb(hex).r}, {hexToRgb(hex).g}, {hexToRgb(hex).b}
      </div>
    </div>
  );
}
