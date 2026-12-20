import { z } from "zod";

const phoneRegex = /^[+]?[0-9\-\s()]{6,20}$/;

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128, "Password is too long"),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name is too long"),
    email: z.email("Enter a valid email address"),
    phone: z
      .string()
      .trim()
      .regex(phoneRegex, "Enter a valid phone number (6–20 digits, optional +, spaces or dashes)"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
export type RegisterValues = z.infer<typeof registerSchema>;

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name is too long"),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid phone number (6–20 digits, optional +, spaces or dashes)"),
});
export type ProfileValues = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(128, "New password is too long"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from the current password",
    path: ["newPassword"],
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export const operatorCreateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name is too long"),
  email: z.email("Enter a valid email address"),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid phone number"),
  temporaryPassword: z
    .string()
    .min(8, "Temporary password must be at least 8 characters")
    .max(128, "Temporary password is too long")
    .refine((v) => /[A-Za-z]/.test(v) && /[0-9]/.test(v), "Must include at least one letter and one number"),
});
export type OperatorCreateValues = z.infer<typeof operatorCreateSchema>;

export const operatorUpdateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name is too long"),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid phone number"),
  isActive: z.boolean(),
});
export type OperatorUpdateValues = z.infer<typeof operatorUpdateSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120, "Name is too long"),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters")
    .max(2000, "Description is too long"),
  pricePerKg: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Enter a price in BDT, up to 2 decimal places")
    .refine((v) => /^(?!0+(\.0+)?$)/.test(v), "Price must be greater than zero"),
  acceptedWasteExamples: z.string().max(2000, "Examples list is too long"),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});
export type CategoryFormValues = z.infer<typeof categorySchema>;

export const areaSchema = z.object({
  areaName: z.string().trim().min(2, "Area name must be at least 2 characters").max(120, "Area name is too long"),
  cityOrDistrict: z
    .string()
    .trim()
    .min(2, "City or district must be at least 2 characters")
    .max(120, "City or district is too long"),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters")
    .max(2000, "Description is too long"),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});
export type AreaFormValues = z.infer<typeof areaSchema>;

/** Converts "12.345" kg to integer grams using exact decimal handling. */
export function kgInputToGrams(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d+(\.\d{1,3})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const grams = Number(whole) * 1000 + Number(fraction.padEnd(3, "0"));
  if (!Number.isSafeInteger(grams) || grams < 1 || grams > 1_000_000) return null;
  return grams;
}

/** Converts "12.50" BDT to integer poisha using exact decimal handling. */
export function bdtInputToPoisha(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const poisha = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(poisha) || poisha < 1 || poisha > 10_000_000) return null;
  return poisha;
}

const PICKUP_FIELDS = [
  "address",
  "areaId",
  "city",
  "preferredDate",
  "preferredTimeSlot",
  "instructions",
] as const;

/**
 * Maps backend `422 VALIDATION_ERROR` field paths (`items.0.estimatedWeight`,
 * `pickup.address`, ...) to the request-pickup form's field names so server
 * errors land next to the offending inputs. Unmapped paths are dropped and the
 * caller falls back to the top-level error message.
 */
export function mapPickupServerFieldErrors(
  serverErrors: Record<string, string>,
  itemCount: number,
): Record<string, string> {
  const mapped: Record<string, string> = {};
  for (const [path, message] of Object.entries(serverErrors)) {
    if (!message) continue;
    const itemMatch = /^items\.(\d+)\.(categoryId|estimatedWeight|description)$/.exec(path);
    if (itemMatch) {
      const index = Number(itemMatch[1]);
      if (index >= 0 && index < itemCount) {
        const field = itemMatch[2] === "estimatedWeight" ? "weightKg" : itemMatch[2];
        mapped[`items.${index}.${field}`] = message;
      }
      continue;
    }
    const pickupMatch = /^pickup\.([A-Za-z]+)$/.exec(path);
    if (pickupMatch && (PICKUP_FIELDS as readonly string[]).includes(pickupMatch[1])) {
      mapped[pickupMatch[1]] = message;
    }
  }
  return mapped;
}
