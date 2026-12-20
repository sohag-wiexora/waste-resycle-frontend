import type { Role } from "@/types/api";

export function roleHomePath(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "OPERATOR":
      return "/operator/dashboard";
    case "CUSTOMER":
    default:
      return "/dashboard";
  }
}

export function roleProfilePath(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "/admin/profile";
    case "OPERATOR":
      return "/operator/profile";
    case "CUSTOMER":
    default:
      return "/dashboard/profile";
  }
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrator",
  OPERATOR: "Field operator",
  CUSTOMER: "Customer",
};
