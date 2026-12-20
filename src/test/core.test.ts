import { describe, expect, it } from "vitest";
import { ApiError, getErrorMessage, getFieldErrors, toQueryString } from "@/lib/api/http";
import { roleHomePath } from "@/lib/nav";
import { getStatusMeta } from "@/lib/status";
import {
  addDaysDateInput,
  formatDateOnly,
  formatMoney,
  formatMoneyAmount,
  formatPercent,
  formatWeight,
  minorToDecimalString,
  parseDecimalToInt,
  todayDateInput,
} from "@/lib/format";
import {
  areaSchema,
  bdtInputToPoisha,
  categorySchema,
  changePasswordSchema,
  kgInputToGrams,
  loginSchema,
  mapPickupServerFieldErrors,
  operatorCreateSchema,
  registerSchema,
} from "@/lib/validation";
import {
  ADMIN_ASSIGNABLE_STATUSES,
  ADMIN_CANCELLABLE_STATUSES,
  ADMIN_REJECTABLE_STATUSES,
  LIMITS,
  PAYMENT_RECORD_STATUSES,
  PAYMENT_STATUSES,
  RECYCLING_PROCESSING_STATUSES,
  REQUEST_STATUSES,
  ROLES,
  TIME_SLOT_LABELS,
  TIME_SLOTS,
} from "@/types/api";

describe("money and weight formatting (integer minor units only)", () => {
  it("formats poisha as BDT with two decimals without browser arithmetic for fees", () => {
    expect(formatMoney(4500)).toBe("BDT 45.00");
    expect(formatMoney(1)).toBe("BDT 0.01");
    expect(formatMoney(10_000_000)).toBe("BDT 100,000.00");
    expect(formatMoney(null)).toBe("—");
    expect(formatMoney(undefined)).toBe("—");
    expect(formatMoneyAmount(12345)).toBe("123.45");
  });

  it("formats grams as kg up to three decimals", () => {
    expect(formatWeight(2100)).toBe("2.1 kg");
    expect(formatWeight(1000)).toBe("1 kg");
    expect(formatWeight(1)).toBe("0.001 kg");
    expect(formatWeight(null)).toBe("—");
  });

  it("formats percentages safely", () => {
    expect(formatPercent(1, 4)).toBe("25%");
    expect(formatPercent(10, 0)).toBe("0%");
  });

  it("formats date-only values from the date portion without timezone drift", () => {
    expect(formatDateOnly("2026-02-01T00:00:00.000Z")).toBe("1 Feb 2026");
    expect(formatDateOnly("2026-02-01")).toBe("1 Feb 2026");
    expect(formatDateOnly(null)).toBe("—");
  });

  it("builds local date inputs", () => {
    expect(todayDateInput()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(addDaysDateInput(0)).toBe(todayDateInput());
    const later = addDaysDateInput(3);
    expect(later.localeCompare(todayDateInput())).toBe(1);
  });
});

describe("exact decimal conversion helpers", () => {
  it("converts kg input to integer grams", () => {
    expect(kgInputToGrams("2.125")).toBe(2125);
    expect(kgInputToGrams("0.001")).toBe(1);
    expect(kgInputToGrams("1000")).toBe(1_000_000);
    expect(kgInputToGrams("0")).toBeNull();
    expect(kgInputToGrams("1.2345")).toBeNull();
    expect(kgInputToGrams("-1")).toBeNull();
    expect(kgInputToGrams("1000.001")).toBeNull();
    expect(kgInputToGrams("abc")).toBeNull();
  });

  it("converts BDT input to integer poisha within backend limits", () => {
    expect(bdtInputToPoisha("20")).toBe(2000);
    expect(bdtInputToPoisha("20.5")).toBe(2050);
    expect(bdtInputToPoisha("20.55")).toBe(2055);
    expect(bdtInputToPoisha("0.01")).toBe(1);
    expect(bdtInputToPoisha("100000")).toBe(10_000_000);
    expect(bdtInputToPoisha("100000.01")).toBeNull();
    expect(bdtInputToPoisha("0")).toBeNull();
    expect(bdtInputToPoisha("1.234")).toBeNull();
    expect(bdtInputToPoisha("abc")).toBeNull();
  });

  it("parses decimals to scaled integers and back without float drift", () => {
    expect(parseDecimalToInt("1.235", 3)).toBe(1235);
    expect(parseDecimalToInt("1,200.5", 2)).toBe(120050);
    expect(parseDecimalToInt("1.2309", 2)).toBeNull();
    expect(minorToDecimalString(2000)).toBe("20");
    expect(minorToDecimalString(2050)).toBe("20.5");
    expect(minorToDecimalString(2005)).toBe("20.05");
  });
});

describe("status constants are kept separate and exact", () => {
  it("has exactly three roles", () => {
    expect(ROLES).toEqual(["ADMIN", "OPERATOR", "CUSTOMER"]);
    expect(ROLES).toHaveLength(3);
  });

  it("keeps request, payment and recycling statuses distinct", () => {
    expect(REQUEST_STATUSES).toEqual([
      "REQUESTED",
      "APPROVED",
      "REJECTED",
      "SCHEDULED",
      "COLLECTED",
      "AWAITING_PAYMENT",
      "PAID",
      "COMPLETED",
      "CANCELLED",
    ]);
    expect(PAYMENT_STATUSES).toEqual(["UNPAID", "PENDING", "PAID", "FAILED"]);
    expect(PAYMENT_RECORD_STATUSES).toEqual(["PENDING", "PAID", "FAILED"]);
    expect(RECYCLING_PROCESSING_STATUSES).toEqual(["PENDING", "PROCESSED"]);
    expect(PAYMENT_STATUSES).not.toContain("AWAITING_PAYMENT");
    expect(PAYMENT_RECORD_STATUSES).not.toContain("UNPAID");
    expect(RECYCLING_PROCESSING_STATUSES).not.toContain("PAID");
  });

  it("uses the exact time slot labels", () => {
    expect(TIME_SLOTS).toEqual(["MORNING", "AFTERNOON", "EVENING"]);
    expect(TIME_SLOT_LABELS).toEqual({
      MORNING: "Morning (08:00 - 12:00)",
      AFTERNOON: "Afternoon (12:00 - 16:00)",
      EVENING: "Evening (16:00 - 20:00)",
    });
  });

  it("mirrors backend limits", () => {
    expect(LIMITS.MAX_REQUEST_ITEMS).toBe(20);
    expect(LIMITS.MAX_WEIGHT_GRAMS_PER_ITEM).toBe(1_000_000);
    expect(LIMITS.MAX_PRICE_PER_KG_MINOR).toBe(10_000_000);
    expect(LIMITS.MAX_AI_MESSAGES).toBe(20);
    expect(LIMITS.MAX_MESSAGE_CHARS).toBe(1500);
    expect(LIMITS.MAX_TOTAL_AI_CHARS).toBe(12000);
  });

  it("mirrors admin transition sets from the backend constants", () => {
    expect(ADMIN_REJECTABLE_STATUSES).toEqual(["REQUESTED", "APPROVED"]);
    expect(ADMIN_ASSIGNABLE_STATUSES).toEqual(["APPROVED", "SCHEDULED"]);
    expect(ADMIN_CANCELLABLE_STATUSES).toEqual(["REQUESTED", "APPROVED", "SCHEDULED"]);
  });

  it("maps status labels without merging kinds", () => {
    expect(getStatusMeta("request", "AWAITING_PAYMENT").label).toBe("Awaiting payment");
    expect(getStatusMeta("request", "PAYMENT_PENDING").label).toBe("Payment pending");
    expect(getStatusMeta("payment", "UNPAID").label).toBe("Unpaid");
    expect(getStatusMeta("payment", "PENDING").label).toBe("Pending");
    expect(getStatusMeta("recycling", "PROCESSED").label).toBe("Processed");
    expect(getStatusMeta("recycling", "PENDING").label).toBe("Pending");
    expect(getStatusMeta("active", "INACTIVE").label).toBe("Inactive");
  });

  it("maps each role to its own home path", () => {
    expect(roleHomePath("CUSTOMER")).toBe("/dashboard");
    expect(roleHomePath("OPERATOR")).toBe("/operator/dashboard");
    expect(roleHomePath("ADMIN")).toBe("/admin/dashboard");
  });
});

describe("validation schemas", () => {
  it("validates login input", () => {
    expect(loginSchema.safeParse({ email: "bad", password: "short" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "user@example.com", password: "password1" }).success).toBe(true);
  });

  it("validates customer registration and requires matching passwords", () => {
    const base = {
      name: "Ayesha Rahman",
      email: "ayesha@example.com",
      phone: "01712345678",
      password: "password123",
      confirmPassword: "password123",
    };
    expect(registerSchema.safeParse(base).success).toBe(true);
    const mismatch = registerSchema.safeParse({ ...base, confirmPassword: "different1" });
    expect(mismatch.success).toBe(false);
  });

  it("requires a letter and a number in operator temporary passwords", () => {
    const base = {
      name: "Karim Hossain",
      email: "karim@loopwise.test",
      phone: "01812345678",
      temporaryPassword: "abcdefgh",
    };
    expect(operatorCreateSchema.safeParse(base).success).toBe(false);
    expect(operatorCreateSchema.safeParse({ ...base, temporaryPassword: "abcdefg1" }).success).toBe(true);
  });

  it("requires changed passwords to differ from the current one", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "oldpassword1",
      newPassword: "oldpassword1",
      confirmPassword: "oldpassword1",
    });
    expect(result.success).toBe(false);
  });

  it("validates category and area admin forms", () => {
    const category = {
      name: "Plastic bottles",
      description: "Clean PET bottles accepted for recycling.",
      pricePerKg: "20.00",
      acceptedWasteExamples: "Water bottles\nMilk jugs",
      status: "ACTIVE" as const,
    };
    expect(categorySchema.safeParse(category).success).toBe(true);
    expect(categorySchema.safeParse({ ...category, pricePerKg: "0" }).success).toBe(false);
    expect(categorySchema.safeParse({ ...category, acceptedWasteExamples: undefined }).success).toBe(false);
    expect(categorySchema.safeParse({ ...category, status: "DELETED" }).success).toBe(false);

    const area = {
      areaName: "Dhanmondi",
      cityOrDistrict: "Dhaka",
      description: "Covers Dhanmondi residential roads.",
      status: "ACTIVE" as const,
    };
    expect(areaSchema.safeParse(area).success).toBe(true);
    expect(areaSchema.safeParse({ ...area, description: "abc" }).success).toBe(false);
  });
});

describe("HTTP client helpers", () => {
  it("builds query strings while skipping empty values", () => {
    expect(toQueryString({ page: 1, search: "", status: undefined, active: true })).toBe("?page=1&active=true");
    expect(toQueryString(undefined)).toBe("");
  });

  it("extracts API errors and field errors", () => {
    const error = new ApiError(403, "FORBIDDEN", "Password change required", [
      { reason: "PASSWORD_CHANGE_REQUIRED" },
      { path: "items.0.estimatedWeight", message: "Weight is required" },
    ]);
    expect(error.passwordChangeRequired).toBe(true);
    expect(getErrorMessage(error, "fallback")).toBe("Password change required");
    expect(getErrorMessage(new Error("network down"), "fallback")).toBe("network down");
    expect(getErrorMessage("unknown", "fallback")).toBe("fallback");
    expect(getFieldErrors(error)).toEqual({ "items.0.estimatedWeight": "Weight is required" });
    expect(new ApiError(401, "UNAUTHORIZED", "No").passwordChangeRequired).toBe(false);
  });

  it("maps backend pickup validation paths onto pickup form fields", () => {
    expect(
      mapPickupServerFieldErrors(
        {
          "items.0.estimatedWeight": "Weight must be positive",
          "items.1.description": "Description is too long",
          "items.0.categoryId": "Invalid category",
          "items.5.estimatedWeight": "Out-of-range row is dropped",
          "pickup.address": "Address is too short",
          "pickup.preferredTimeSlot": "Invalid time slot",
          "pickup.unknown": "Dropped",
          items: "Duplicate categories",
        },
        2,
      ),
    ).toEqual({
      "items.0.weightKg": "Weight must be positive",
      "items.0.categoryId": "Invalid category",
      "items.1.description": "Description is too long",
      address: "Address is too short",
      preferredTimeSlot: "Invalid time slot",
    });
    expect(mapPickupServerFieldErrors({}, 1)).toEqual({});
  });
});
