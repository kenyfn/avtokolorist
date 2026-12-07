import { CATALOG } from "../data/catalog";
import { createDefaultConfig } from "../domain/config";
import { can } from "../domain/permissions";
import type { Lead, SavedConfig, SessionInfo, User, Workspace } from "../domain/types";
import { PASSWORD_MIN, isEmail, normalizePhone, required } from "../domain/validation";
import type { Backend, CreateLeadInput, NewMemberInput, RegisterInput, SaveConfigInput } from "./backend";
import { AppError } from "./errors";
import { readJSON, writeJSON } from "./storage";

/**
 * ДЕМО-реализация слоя данных в localStorage.
 * ВНИМАНИЕ: данные видны только в этом браузере, пароли хешируются на клиенте —
 * это не замена серверной аутентификации. Для продакшена реализуйте Backend поверх API.
 */

const DB_KEY = "ccs.db.v1";
const SESSION_KEY = "ccs.session.v1";
export const DEMO_WORKSPACE_ID = "ws-demo";
export const DEMO_CREDENTIALS = {
  admin: { email: "admin@demo.local", password: "demo1234" },
  staff: { email: "staff@demo.local", password: "demo1234" },
};

interface StoredUser extends User {
  salt: string;
  passwordHash: string;
}

interface Db {
  version: 1;
  workspaces: Workspace[];
  users: StoredUser[];
  configs: SavedConfig[];
  leads: Lead[];
  leadCounter: number;
}

interface StoredSession {
  userId: string;
  createdAt: string;
}

const emptyDb = (): Db => ({ version: 1, workspaces: [], users: [], configs: [], leads: [], leadCounter: 1000 });

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();

function uid(prefix: string): string {
  const rnd =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}${rnd}`;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  // crypto.subtle недоступен вне защищённого контекста (http по IP). Демо-хеш FNV-1a.
  let h = 0x811c9dc5;
  for (const b of data) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return `fnv-${h.toString(16)}`;
}

function publicUser(u: StoredUser): User {
  const { salt: _s, passwordHash: _p, ...rest } = u;
  return rest;
}

let seeding: Promise<void> | null = null;

async function ensureSeed(): Promise<void> {
  if (readJSON<Db | null>(DB_KEY, null)) return;
  if (!seeding) {
    seeding = (async () => {
      const db = emptyDb();
      const ws: Workspace = {
        id: DEMO_WORKSPACE_ID,
        name: "Детейлинг-центр «Глянец» (демо)",
        phone: "+79990000000",
        email: "studio@demo.local",
        city: "Москва",
        address: "ул. Примерная, 1 (демо-адрес)",
        createdAt: now(),
      };
      db.workspaces.push(ws);
      for (const [role, name] of [
        ["admin", "Анна Администратор"],
        ["staff", "Сергей Сотрудник"],
      ] as const) {
        const salt = uid("salt");
        const cred = DEMO_CREDENTIALS[role];
        db.users.push({
          id: `u-demo-${role}`,
          workspaceId: ws.id,
          name,
          email: cred.email,
          role,
          createdAt: now(),
          salt,
          passwordHash: await hashPassword(cred.password, salt),
        });
      }
      const coupe = createDefaultConfig(CATALOG[3]);
      coupe.paint = { hex: "#c1121f", finish: "gloss" };
      coupe.parts = { ...coupe.parts, roof: { hex: "#0d0e10", finish: "gloss" }, mirrors: { hex: "#0d0e10", finish: "gloss" } };
      const suv = createDefaultConfig(CATALOG[2]);
      suv.paint = { hex: "#4b5320", finish: "matte" };
      suv.parts = { ...suv.parts, rims: { hex: "#1b1c1e", finish: "matte" } };
      db.configs.push(
        {
          id: "cfg-demo-1", workspaceId: ws.id, name: "Красное купе, чёрная крыша", clientName: "Иван (демо)",
          clientPhone: "+79990000001", note: "Хочет сравнить с сатиновым вариантом", config: coupe,
          thumbnail: null, createdAt: now(), createdBy: "u-demo-staff",
        },
        {
          id: "cfg-demo-2", workspaceId: ws.id, name: "Матовый хаки для кроссовера", clientName: "Мария (демо)",
          clientPhone: "+79990000002", note: "", config: suv, thumbnail: null, createdAt: now(), createdBy: "u-demo-admin",
        },
      );
      db.leads.push({
        id: "lead-demo-1", number: db.leadCounter++, workspaceId: ws.id, name: "Иван (демо)", phone: "+79990000001",
        email: "", comment: "Интересует полная оклейка", carLabel: "Ориент Демо Стрела, 2025, купе", config: coupe,
        status: "new", source: "shared_link", createdAt: now(),
      });
      writeJSON(DB_KEY, db);
    })().finally(() => {
      seeding = null;
    });
  }
  await seeding;
}

async function load(): Promise<Db> {
  await ensureSeed();
  const db = readJSON<Db>(DB_KEY, emptyDb());
  return { ...emptyDb(), ...db };
}

function save(db: Db): void {
  writeJSON(DB_KEY, db);
}

async function requireSession(): Promise<{ db: Db; user: StoredUser; workspace: Workspace }> {
  const db = await load();
  const s = readJSON<StoredSession | null>(SESSION_KEY, null);
  const user = s && db.users.find((u) => u.id === s.userId);
  const workspace = user && db.workspaces.find((w) => w.id === user.workspaceId);
  if (!user || !workspace) throw new AppError("Сессия истекла. Войдите снова.");
  return { db, user, workspace };
}

async function optionalSession() {
  try {
    return await requireSession();
  } catch {
    return null;
  }
}

function deny(): never {
  throw new AppError("Недостаточно прав: действие доступно администратору компании.");
}

function startSession(user: StoredUser) {
  writeJSON(SESSION_KEY, { userId: user.id, createdAt: now() } satisfies StoredSession);
}

const GUEST_KEY = "ccs.guestConfigs.v1";

export const localBackend: Backend = {
  async getSession(): Promise<SessionInfo | null> {
    const s = await optionalSession();
    return s ? { user: publicUser(s.user), workspace: s.workspace } : null;
  },

  async register(input: RegisterInput) {
    await delay(300);
    if (!required(input.companyName)) throw new AppError("Укажите название компании.");
    if (!normalizePhone(input.companyPhone)) throw new AppError("Проверьте телефон компании.");
    if (input.companyEmail && !isEmail(input.companyEmail)) throw new AppError("Проверьте e-mail компании.");
    if (!required(input.userName)) throw new AppError("Укажите ваше имя.");
    if (!isEmail(input.email)) throw new AppError("Проверьте e-mail для входа.");
    if (input.password.length < PASSWORD_MIN) throw new AppError(`Пароль — минимум ${PASSWORD_MIN} символов.`);
    const db = await load();
    const email = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email === email)) throw new AppError("Пользователь с таким e-mail уже зарегистрирован.");
    const ws: Workspace = {
      id: uid("ws"),
      name: input.companyName.trim(),
      phone: normalizePhone(input.companyPhone)!,
      email: input.companyEmail.trim(),
      city: input.city.trim(),
      address: "",
      createdAt: now(),
    };
    const salt = uid("salt");
    const user: StoredUser = {
      id: uid("u"),
      workspaceId: ws.id,
      name: input.userName.trim(),
      email,
      role: "admin",
      createdAt: now(),
      salt,
      passwordHash: await hashPassword(input.password, salt),
    };
    db.workspaces.push(ws);
    db.users.push(user);
    save(db);
    startSession(user);
    return { user: publicUser(user), workspace: ws };
  },

  async login(email, password) {
    await delay(300);
    const db = await load();
    const user = db.users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || (await hashPassword(password, user.salt)) !== user.passwordHash) {
      throw new AppError("Неверный e-mail или пароль.");
    }
    const workspace = db.workspaces.find((w) => w.id === user.workspaceId);
    if (!workspace) throw new AppError("Рабочее пространство компании не найдено.");
    startSession(user);
    return { user: publicUser(user), workspace };
  },

  async logout() {
    window.localStorage.removeItem(SESSION_KEY);
  },

  async updateWorkspace(patch) {
    await delay();
    const { db, user, workspace } = await requireSession();
    if (!can(user, "workspace:edit")) deny();
    if (patch.name !== undefined && !required(patch.name)) throw new AppError("Название не может быть пустым.");
    if (patch.phone !== undefined && !normalizePhone(patch.phone)) throw new AppError("Проверьте телефон.");
    if (patch.email && !isEmail(patch.email)) throw new AppError("Проверьте e-mail.");
    const next: Workspace = {
      ...workspace,
      ...patch,
      phone: patch.phone !== undefined ? normalizePhone(patch.phone)! : workspace.phone,
    };
    db.workspaces = db.workspaces.map((w) => (w.id === next.id ? next : w));
    save(db);
    return next;
  },

  async getPublicWorkspace(id) {
    const db = await load();
    const w = db.workspaces.find((x) => x.id === id);
    return w ? { id: w.id, name: w.name, phone: w.phone } : null;
  },

  async listMembers() {
    await delay();
    const { db, workspace } = await requireSession();
    return db.users.filter((u) => u.workspaceId === workspace.id).map(publicUser);
  },

  async addMember(input: NewMemberInput) {
    await delay();
    const { db, user, workspace } = await requireSession();
    if (!can(user, "members:manage")) deny();
    if (!required(input.name)) throw new AppError("Укажите имя сотрудника.");
    if (!isEmail(input.email)) throw new AppError("Проверьте e-mail сотрудника.");
    if (input.password.length < PASSWORD_MIN) throw new AppError(`Пароль — минимум ${PASSWORD_MIN} символов.`);
    const email = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email === email)) throw new AppError("Этот e-mail уже используется.");
    const salt = uid("salt");
    const member: StoredUser = {
      id: uid("u"),
      workspaceId: workspace.id,
      name: input.name.trim(),
      email,
      role: input.role,
      createdAt: now(),
      salt,
      passwordHash: await hashPassword(input.password, salt),
    };
    db.users.push(member);
    save(db);
    return publicUser(member);
  },

  async removeMember(userId) {
    await delay();
    const { db, user, workspace } = await requireSession();
    if (!can(user, "members:manage")) deny();
    if (userId === user.id) throw new AppError("Нельзя удалить собственную учётную запись.");
    const target = db.users.find((u) => u.id === userId && u.workspaceId === workspace.id);
    if (!target) throw new AppError("Сотрудник не найден.");
    db.users = db.users.filter((u) => u.id !== userId);
    save(db);
  },

  async listConfigs() {
    await delay(120);
    const s = await optionalSession();
    if (!s) return readJSON<SavedConfig[]>(GUEST_KEY, []);
    return s.db.configs
      .filter((c) => c.workspaceId === s.workspace.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async saveConfig(input: SaveConfigInput) {
    await delay();
    if (!required(input.name, 120)) throw new AppError("Дайте варианту название.");
    if (input.clientPhone && !normalizePhone(input.clientPhone)) throw new AppError("Проверьте телефон клиента.");
    const s = await optionalSession();
    const item: SavedConfig = {
      id: uid("cfg"),
      workspaceId: s?.workspace.id ?? null,
      name: input.name.trim(),
      clientName: input.clientName.trim(),
      clientPhone: input.clientPhone ? normalizePhone(input.clientPhone)! : "",
      note: input.note.trim(),
      config: input.config,
      thumbnail: input.thumbnail,
      createdAt: now(),
      createdBy: s?.user.id ?? null,
    };
    if (!s) {
      const list = readJSON<SavedConfig[]>(GUEST_KEY, []);
      writeJSON(GUEST_KEY, [item, ...list].slice(0, 30));
      return item;
    }
    if (!can(s.user, "configs:create")) deny();
    s.db.configs.unshift(item);
    save(s.db);
    return item;
  },

  async deleteConfig(id) {
    await delay();
    const s = await optionalSession();
    if (!s) {
      writeJSON(GUEST_KEY, readJSON<SavedConfig[]>(GUEST_KEY, []).filter((c) => c.id !== id));
      return;
    }
    const item = s.db.configs.find((c) => c.id === id && c.workspaceId === s.workspace.id);
    if (!item) throw new AppError("Вариант не найден.");
    if (item.createdBy !== s.user.id && !can(s.user, "configs:delete-any")) {
      throw new AppError("Сотрудник может удалять только свои варианты.");
    }
    s.db.configs = s.db.configs.filter((c) => c.id !== id);
    save(s.db);
  },

  async createLead(input: CreateLeadInput) {
    await delay(350);
    if (!required(input.name, 100)) throw new AppError("Укажите имя.");
    const phone = normalizePhone(input.phone);
    if (!phone) throw new AppError("Проверьте номер телефона: нужно 10–15 цифр.");
    if (input.email && !isEmail(input.email)) throw new AppError("Проверьте e-mail.");
    const db = await load();
    const lead: Lead = {
      id: uid("lead"),
      number: db.leadCounter++,
      workspaceId: input.workspaceId,
      name: input.name.trim(),
      phone,
      email: input.email.trim(),
      comment: input.comment.trim().slice(0, 1000),
      carLabel: input.carLabel,
      config: input.config,
      status: "new",
      source: input.source,
      createdAt: now(),
    };
    db.leads.unshift(lead);
    save(db);
    return lead;
  },

  async listLeads() {
    await delay(120);
    const { db, workspace } = await requireSession();
    return db.leads
      .filter((l) => l.workspaceId === workspace.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateLeadStatus(id, status) {
    await delay(120);
    const { db, user, workspace } = await requireSession();
    if (!can(user, "leads:update")) deny();
    const lead = db.leads.find((l) => l.id === id && l.workspaceId === workspace.id);
    if (!lead) throw new AppError("Заявка не найдена.");
    lead.status = status;
    save(db);
    return lead;
  },

  async deleteLead(id) {
    await delay();
    const { db, user, workspace } = await requireSession();
    if (!can(user, "leads:delete")) deny();
    db.leads = db.leads.filter((l) => !(l.id === id && l.workspaceId === workspace.id));
    save(db);
  },
};
