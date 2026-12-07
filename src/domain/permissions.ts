import type { Role, User } from "./types";

export type Action =
  | "workspace:edit"
  | "members:manage"
  | "leads:delete"
  | "leads:update"
  | "configs:create"
  | "configs:delete-any";

const MATRIX: Record<Role, Action[]> = {
  admin: ["workspace:edit", "members:manage", "leads:delete", "leads:update", "configs:create", "configs:delete-any"],
  staff: ["leads:update", "configs:create"],
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Администратор",
  staff: "Сотрудник",
};

export function can(user: Pick<User, "role"> | null | undefined, action: Action): boolean {
  return !!user && MATRIX[user.role].includes(action);
}
