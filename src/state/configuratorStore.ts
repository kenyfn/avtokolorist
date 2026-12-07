import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_CAR_ID, availableParts, getModelOrDefault } from "../data/catalog";
import { createDefaultConfig, effectivePaint, sanitizeConfig } from "../domain/config";
import type { BodyType, CarConfig, FinishId, PartId, SharedFrom } from "../domain/types";

export type TabId = "car" | "color" | "finish" | "parts" | "save";

export interface CustomModel {
  url: string;
  fileName: string;
}

interface ConfiguratorState {
  config: CarConfig;
  /** Что сейчас редактируем: null — весь автомобиль, иначе — конкретная деталь. */
  target: PartId | null;
  activeTab: TabId;
  compare: boolean;
  recentColors: string[];
  sharedFrom: SharedFrom | null;
  /** Пользовательская GLB-модель (только предпросмотр, не сохраняется). */
  customModel: CustomModel | null;

  setCar(carId: string): void;
  setYear(year: number): void;
  setBody(body: BodyType): void;
  setColor(hex: string): void;
  setFinish(finish: FinishId): void;
  applyPaint(hex: string, finish: FinishId): void;
  setTarget(part: PartId | null): void;
  setPartOverride(part: PartId, enabled: boolean): void;
  resetAll(): void;
  applyConfig(config: CarConfig, sharedFrom?: SharedFrom | null): void;
  addRecent(hex: string): void;
  setTab(tab: TabId): void;
  setCompare(on: boolean): void;
  clearShared(): void;
  setCustomModel(model: CustomModel | null): void;
}

const defaultConfig = () => createDefaultConfig(getModelOrDefault(DEFAULT_CAR_ID));

/** Удаляет переопределения деталей, которых нет у выбранного кузова. */
function keepAvailableParts(config: CarConfig): CarConfig {
  const allowed = new Set(availableParts(getModelOrDefault(config.carId), config.bodyType));
  const parts: CarConfig["parts"] = {};
  for (const [k, v] of Object.entries(config.parts) as [PartId, CarConfig["parts"][PartId]][]) {
    if (allowed.has(k) && v) parts[k] = v;
  }
  return { ...config, parts };
}

export const useConfigurator = create<ConfiguratorState>()(
  persist(
    (set, get) => ({
      config: defaultConfig(),
      target: null,
      activeTab: "car",
      compare: false,
      recentColors: [],
      sharedFrom: null,
      customModel: null,

      setCar(carId) {
        const model = getModelOrDefault(carId);
        const { config } = get();
        const next = createDefaultConfig(model);
        // Сохраняем выбранную пользователем окраску при смене модели.
        next.paint = { ...config.paint };
        next.parts = { ...next.parts, ...config.parts };
        set({ config: keepAvailableParts(next), target: null, compare: false, customModel: null });
      },
      setYear(year) {
        set((s) => ({ config: { ...s.config, year } }));
      },
      setBody(body) {
        set((s) => ({ config: keepAvailableParts({ ...s.config, bodyType: body }), target: null, customModel: null }));
      },
      setColor(hex) {
        const { config, target } = get();
        if (target) {
          const current = effectivePaint(config, target);
          set({ config: { ...config, parts: { ...config.parts, [target]: { ...current, hex } } }, compare: false });
        } else {
          set({ config: { ...config, paint: { ...config.paint, hex } }, compare: false });
        }
      },
      setFinish(finish) {
        const { config, target } = get();
        if (target) {
          const current = effectivePaint(config, target);
          set({ config: { ...config, parts: { ...config.parts, [target]: { ...current, finish } } }, compare: false });
        } else {
          set({ config: { ...config, paint: { ...config.paint, finish } }, compare: false });
        }
      },
      applyPaint(hex, finish) {
        get().setColor(hex);
        get().setFinish(finish);
      },
      setTarget(part) {
        set({ target: part });
      },
      setPartOverride(part, enabled) {
        const { config } = get();
        const parts = { ...config.parts };
        if (enabled) parts[part] = { ...effectivePaint(config, part) };
        else delete parts[part];
        set({ config: { ...config, parts }, target: enabled ? part : get().target === part ? null : get().target });
      },
      resetAll() {
        const { config } = get();
        set({
          config: createDefaultConfig(getModelOrDefault(config.carId), config.bodyType, config.year),
          target: null,
          compare: false,
        });
      },
      applyConfig(config, sharedFrom) {
        set({
          config: keepAvailableParts(config),
          target: null,
          compare: false,
          customModel: null,
          ...(sharedFrom !== undefined ? { sharedFrom } : {}),
        });
      },
      addRecent(hex) {
        set((s) => ({ recentColors: [hex, ...s.recentColors.filter((c) => c !== hex)].slice(0, 10) }));
      },
      setTab(tab) {
        set({ activeTab: tab });
      },
      setCompare(on) {
        set({ compare: on });
      },
      clearShared() {
        set({ sharedFrom: null });
      },
      setCustomModel(model) {
        const prev = get().customModel;
        if (prev && prev.url !== model?.url) URL.revokeObjectURL(prev.url);
        set({ customModel: model, target: null });
      },
    }),
    {
      name: "ccs.configurator.v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        config: s.config,
        target: s.target,
        activeTab: s.activeTab,
        recentColors: s.recentColors,
        sharedFrom: s.sharedFrom,
      }),
      // Данные из браузера могут быть устаревшими или повреждёнными — проверяем их.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ConfiguratorState>;
        const config = sanitizeConfig(p.config) ?? current.config;
        const allowed = new Set(availableParts(getModelOrDefault(config.carId), config.bodyType));
        return {
          ...current,
          config,
          target: p.target && allowed.has(p.target) ? p.target : null,
          activeTab: p.activeTab ?? current.activeTab,
          recentColors: Array.isArray(p.recentColors)
            ? p.recentColors.filter((c) => typeof c === "string" && /^#[0-9a-f]{6}$/.test(c)).slice(0, 10)
            : [],
          sharedFrom: p.sharedFrom ?? null,
        };
      },
    },
  ),
);
