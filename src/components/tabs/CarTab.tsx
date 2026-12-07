import { useId, useRef } from "react";
import { BODY_LABELS } from "../../data/bodyPresets";
import { CATALOG, getModelOrDefault, listBrands, modelsByBrand, yearsOf } from "../../data/catalog";
import { useConfigurator } from "../../state/configuratorStore";
import { toast } from "../../state/toastStore";

const MAX_GLB_MB = 60;

export function CarTab() {
  const { config, setCar, setYear, setBody, customModel, setCustomModel } = useConfigurator();
  const model = getModelOrDefault(config.carId);
  const fileRef = useRef<HTMLInputElement>(null);
  const ids = { brand: useId(), model: useId(), year: useId(), file: useId() };

  const onBrand = (brand: string) => {
    const first = modelsByBrand(brand)[0];
    if (first) setCar(first.id);
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    const ok = /\.(glb|gltf)$/i.test(file.name);
    if (!ok) return toast.error("Поддерживаются файлы .glb и .gltf (для .gltf все ресурсы должны быть встроены).");
    if (file.size > MAX_GLB_MB * 1024 * 1024) return toast.error(`Файл больше ${MAX_GLB_MB} МБ — уменьшите модель.`);
    setCustomModel({ url: URL.createObjectURL(file), fileName: file.name });
    toast.info("Модель загружается. Окрашиваются меши с именами paint/body/кузов и т. п.");
  };

  return (
    <div className="tab-body">
      <div className="grid-2">
        <label className="field" htmlFor={ids.brand}>
          <span>Марка</span>
          <select id={ids.brand} value={model.brand} onChange={(e) => onBrand(e.target.value)}>
            {listBrands().map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
        <label className="field" htmlFor={ids.model}>
          <span>Модель</span>
          <select id={ids.model} value={model.id} onChange={(e) => setCar(e.target.value)}>
            {modelsByBrand(model.brand).map((m) => (
              <option key={m.id} value={m.id}>
                {m.model}
              </option>
            ))}
          </select>
        </label>
        <label className="field" htmlFor={ids.year}>
          <span>Год выпуска</span>
          <select id={ids.year} value={config.year} onChange={(e) => setYear(Number(e.target.value))}>
            {yearsOf(model).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="chips-field">
        <legend>Тип кузова</legend>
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
          {model.demo && <span className="badge badge-demo">Демо-модель</span>}
        </div>
        <p>{model.description}</p>
        <p className="muted small">
          Заводской цвет: {model.originalPaintName}. Годы выпуска: {model.years.from}–{model.years.to}.
        </p>
        {model.demo && (
          <p className="muted small">
            Марки и модели в демо-каталоге вымышленные, 3D-формы построены процедурно и не повторяют реальные автомобили.
            Каталог расширяется лицензированными GLB/GLTF-моделями (см. README).
          </p>
        )}
      </div>

      <details className="details">
        <summary>Загрузить свою 3D-модель (GLB/GLTF)</summary>
        <p className="small muted">
          Для предпросмотра лицензированной модели. Файл не покидает ваш браузер и не сохраняется. Используйте только модели, на
          которые у вас есть права.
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
            Выбрать файл…
          </button>
          {customModel && (
            <button type="button" className="btn btn-ghost" onClick={() => setCustomModel(null)}>
              Вернуть демо-модель
            </button>
          )}
        </div>
        {customModel && <p className="small">Показана модель: {customModel.fileName}</p>}
      </details>

      <p className="small muted">В каталоге: {CATALOG.length} демонстрационных моделей.</p>
    </div>
  );
}
