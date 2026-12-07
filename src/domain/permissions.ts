import type { Role, User } from "./types";
import { t } from "../i18n";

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
  get admin() {
    return t("Administrator");
  },
  get staff() {
    return t("Employee");
  },
};

export function can(user: Pick<User, "role"> | null | undefined, action: Action): boolean {
  return !!user && MATRIX[user.role].includes(action);
}
