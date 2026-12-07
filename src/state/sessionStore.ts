import { create } from "zustand";
import type { SessionInfo, Workspace } from "../domain/types";
import { api } from "../services";
import type { RegisterInput } from "../services/backend";

interface SessionState {
  status: "loading" | "ready";
  session: SessionInfo | null;
  refresh(): Promise<void>;
  login(email: string, password: string): Promise<void>;
  register(input: RegisterInput): Promise<void>;
  logout(): Promise<void>;
  setWorkspace(ws: Workspace): void;
}

export const useSession = create<SessionState>()((set) => ({
  status: "loading",
  session: null,
  async refresh() {
    try {
      set({ session: await api.getSession(), status: "ready" });
    } catch {
      set({ session: null, status: "ready" });
    }
  },
  async login(email, password) {
    set({ session: await api.login(email, password) });
  },
  async register(input) {
    set({ session: await api.register(input) });
  },
  async logout() {
    await api.logout();
    set({ session: null });
  },
  setWorkspace(workspace) {
    set((s) => (s.session ? { session: { ...s.session, workspace } } : s));
  },
}));
