import { useId, useRef } from "react";
import { BODY_LABELS } from "../../data/bodyPresets";
import { bodyVariant, CATALOG, getModelOrDefault, listBrands, modelsByBrand, yearsOf } from "../../data/catalog";
import { useConfigurator } from "../../state/configuratorStore";
import { toast } from "../../state/toastStore";
import { loc, t } from "../../i18n";

const MAX_GLB_MB = 60;

export function CarTab() {
  const { config, setCar, setYear, setBody, customModel, setCustomModel } = useConfigurator();
  const model = getModelOrDefault(config.carId);
  const bodyAsset = bodyVariant(model, config.bodyType).asset;
  const fileRef = useRef<HTMLInputElement>(null);
  const ids = { brand: useId(), model: useId(), year: useId(), file: useId() };

  const onBrand = (brand: string) => {
    const first = modelsByBrand(brand)[0];
    if (first) setCar(first.id);
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    const ok = /\.(glb|gltf)$/i.test(file.name);
    if (!ok) return toast.error(t("Only .glb and .gltf files are supported (a .gltf must have all resources embedded)."));
    if (file.size > MAX_GLB_MB * 1024 * 1024) return toast.error(t("The file is larger than {mb} MB. Please reduce the model.", { mb: MAX_GLB_MB }));
    setCustomModel({ url: URL.createObjectURL(file), fileName: file.name });
    toast.info(t("Loading the model. Meshes named paint, body and similar will be painted."));
  };

  return (
    <div className="tab-body">
      <div className="grid-2">
        <label className="field" htmlFor={ids.brand}>
          <span>{t("Make")}</span>
          <select id={ids.brand} value={model.brand} onChange={(e) => onBrand(e.target.value)}>
            {listBrands().map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label className="field" htmlFor={ids.model}>
          <span>{t("Model")}</span>
          <select id={ids.model} value={model.id} onChange={(e) => setCar(e.target.value)}>
            {modelsByBrand(model.brand).map((m) => (
              <option key={m.id} value={m.id}>
                {m.model}
              </option>
            ))}
          </select>
        </label>
        <label className="field" htmlFor={ids.year}>
          <span>{t("Year")}</span>
          <select id={ids.year} value={config.year} onChange={(e) => setYear(Number(e.target.value))}>
            {yearsOf(model).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="chips-field">
        <legend>{t("Body type")}</legend>
        <div className="chips">
          {model.bodies.map((b) => (
            <label key={b.type} className={`chip${config.bodyType === b.type ? " is-active" : ""}`}>
              <input
                type="radio"
                name="body"
                value={b.type}
                checked={config.bodyType === b.type}
                onChange={() => setBody(b.type)}
              />
              {BODY_LABELS[b.type]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="info-card">
        <div className="info-card-head">
          <strong>
            {model.brand} {model.model}
          </strong>
          {model.demo && <span className="badge badge-demo">{t("Demo model")}</span>}
        </div>
        <p>{loc(model.description)}</p>
        <p className="muted small">
          {t("Factory color: {color}. Model years: {from}–{to}.", {
            color: loc(model.originalPaintName),
            from: model.years.from,
            to: model.years.to,
          })}
        </p>
        {model.demo && (
          <p className="muted small">
            {t("“Demo Motors” is a fictional brand: a generic model with no real-world prototype.")}
          </p>
        )}
        {bodyAsset.kind === "gltf" && (
          <p className="muted small">
            {t("3D model:")}{" "}
            {bodyAsset.sourceUrl ? (
              <a href={bodyAsset.sourceUrl} target="_blank" rel="noopener noreferrer">
                {bodyAsset.license}
              </a>
            ) : (
              bodyAsset.license
            )}
          </p>
        )}
      </div>

      <details className="details">
        <summary>{t("Upload your own 3D model (GLB/GLTF)")}</summary>
        <p className="small muted">
          {t(
            "For previewing a licensed model. The file never leaves your browser and is not saved. Use only models you have the rights to.",
          )}
        </p>
        <input
          ref={fileRef}
          id={ids.file}
          type="file"
          accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
          className="visually-hidden"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="row">
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            {t("Choose file…")}
          </button>
          {customModel && (
            <button type="button" className="btn btn-ghost" onClick={() => setCustomModel(null)}>
              {t("Back to the catalog model")}
            </button>
          )}
        </div>
        {customModel && <p className="small">{t("Showing model: {name}", { name: customModel.fileName })}</p>}
      </details>

      <p className="small muted">{t("Models in the catalog: {n}.", { n: CATALOG.length })}</p>
    </div>
  );
}
