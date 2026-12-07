import { createRef } from "react";
import { create } from "zustand";
import type { ViewerHandle } from "../three/CarViewer";

interface UiState {
  saveOpen: boolean;
  leadOpen: boolean;
  /** Увеличивается после сохранения/удаления — списки перечитывают данные. */
  savedVersion: number;
  openSave(): void;
  openLead(): void;
  closeDialogs(): void;
  bumpSaved(): void;
}

export const useUi = create<UiState>()((set) => ({
  saveOpen: false,
  leadOpen: false,
  savedVersion: 0,
  openSave: () => set({ saveOpen: true, leadOpen: false }),
  openLead: () => set({ leadOpen: true, saveOpen: false }),
  closeDialogs: () => set({ saveOpen: false, leadOpen: false }),
  bumpSaved: () => set((s) => ({ savedVersion: s.savedVersion + 1 })),
}));

/** Доступ к 3D-просмотрщику (масштаб, сброс ракурса, снимок превью) из любой части UI. */
export const viewerRef = createRef<ViewerHandle>();
