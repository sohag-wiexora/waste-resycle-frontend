const numberFormatter = new Intl.NumberFormat("en-US");

const decimalFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const weightFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
});

const dateOnlyFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/**
 * Money is transported as integer minor units (poisha for BDT, 1 BDT = 100 poisha).
 * Never perform fee arithmetic in the browser — display backend-calculated values only.
 */
export function formatMoney(minorUnits: number | null | undefined, currency = "BDT"): string {
  if (minorUnits === null || minorUnits === undefined || !Number.isFinite(minorUnits)) return "—";
  return `${currency} ${decimalFormatter.format(minorUnits / 100)}`;
}

export function formatMoneyAmount(minorUnits: number | null | undefined): string {
  if (minorUnits === null || minorUnits === undefined || !Number.isFinite(minorUnits)) return "—";
  return decimalFormatter.format(minorUnits / 100);
}

/** Weights are stored as integer grams. Display kilograms with up to 3 decimals. */
export function formatWeight(grams: number | null | undefined): string {
  if (grams === null || grams === undefined || !Number.isFinite(grams)) return "—";
  return `${weightFormatter.format(grams / 1000)} kg`;
}

export function formatWeightGrams(grams: number | null | undefined): string {
  if (grams === null || grams === undefined || !Number.isFinite(grams)) return "—";
  return `${numberFormatter.format(grams)} g`;
}

/**
 * Date-only values are stored by the API as UTC midnight of the chosen calendar
 * date. Slice the date portion so a timezone shift can never move the day.
 */
export function formatDateOnly(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const iso = typeof value === "string" ? value : value.toISOString();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return "—";
  const [, year, month, day] = match;
  return dateOnlyFormatter.format(new Date(Number(year), Number(month) - 1, Number(day)));
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return dateTimeFormatter.format(date);
}

export function formatPercent(part: number, total: number): string {
  if (!total || total <= 0) return "0%";
  return `${Math.round((part / total) * 100)}%`;
}

/** YYYY-MM-DD for the user's local calendar date (used for date inputs). */
export function todayDateInput(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysDateInput(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Exact decimal string -> integer conversion (no floating point drift).
 * `parseDecimalToInt("1.235", 3) === 1235`.
 */
export function parseDecimalToInt(value: string, scale: number): number | null {
  const normalized = value.trim().replace(/,/g, "");
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  if (fraction.length > scale) {
    if (!/^0*$/.test(fraction.slice(scale))) return null;
  }
  const padded = fraction.padEnd(scale, "0").slice(0, scale);
  const combined = `${whole}${padded}`.replace(/^0+(?=\d)/, "");
  const parsed = Number(combined);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function minorToDecimalString(minorUnits: number, scale = 2): string {
  const factor = 10 ** scale;
  const whole = Math.trunc(minorUnits / factor);
  const fraction = Math.abs(minorUnits % factor)
    .toString()
    .padStart(scale, "0")
    .replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : String(whole);
}
