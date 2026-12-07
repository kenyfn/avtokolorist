import type { CarConfig, Lead, LeadStatus, Role, SavedConfig, SessionInfo, User, Workspace } from "../domain/types";

/**
 * Контракт слоя данных. Сейчас его реализует localBackend (localStorage),
 * позже — HTTP-клиент к серверу с базой данных: интерфейс останется тем же,
 * а UI менять не придётся. Все методы асинхронные, как у настоящего API.
 */
export interface RegisterInput {
  companyName: string;
  companyPhone: string;
  companyEmail: string;
  city: string;
  userName: string;
  email: string;
  password: string;
}

export interface NewMemberInput {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface SaveConfigInput {
  name: string;
  clientName: string;
  clientPhone: string;
  note: string;
  config: CarConfig;
  thumbnail: string | null;
}

export interface CreateLeadInput {
  workspaceId: string | null;
  name: string;
  phone: string;
  email: string;
  comment: string;
  carLabel: string;
  config: CarConfig;
  source: Lead["source"];
}

export interface Backend {
  // Аутентификация
  getSession(): Promise<SessionInfo | null>;
  register(input: RegisterInput): Promise<SessionInfo>;
  login(email: string, password: string): Promise<SessionInfo>;
  logout(): Promise<void>;

  // Рабочее пространство и команда
  updateWorkspace(patch: Partial<Omit<Workspace, "id" | "createdAt">>): Promise<Workspace>;
  getPublicWorkspace(id: string): Promise<Pick<Workspace, "id" | "name" | "phone"> | null>;
  listMembers(): Promise<User[]>;
  addMember(input: NewMemberInput): Promise<User>;
  removeMember(userId: string): Promise<void>;

  // Сохранённые конфигурации (в компании — если вошли; иначе — гостевые в браузере)
  listConfigs(): Promise<SavedConfig[]>;
  saveConfig(input: SaveConfigInput): Promise<SavedConfig>;
  deleteConfig(id: string): Promise<void>;

  // Заявки на расчёт
  createLead(input: CreateLeadInput): Promise<Lead>;
  listLeads(): Promise<Lead[]>;
  updateLeadStatus(id: string, status: LeadStatus): Promise<Lead>;
  deleteLead(id: string): Promise<void>;
}
