/**
 * Browser-safe formatting helpers. Dates are received as "YYYY-MM-DD"
 * strings (or ISO timestamps) and formatted without timezone shifts.
 */

export function formatCurrency(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "N/A";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(n);
}

/** Compact currency for chart axes: $35.4k / $1.2M */
export function formatCurrencyCompact(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}k`;
  return `$${value.toFixed(0)}`;
}

/** Input: rate 0..1 (or null for N/A). Output: "74.9%" or "N/A". */
export function formatPercent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined || !Number.isFinite(rate)) return "N/A";
  return `${(rate * 100).toFixed(1)}%`;
}

/** "2026-03-01" (or ISO timestamp) -> "Mar 1, 2026" with no timezone shift. */
export function formatDate(value: string | Date): string {
  const dateOnly =
    typeof value === "string" ? value.slice(0, 10) : value.toISOString().slice(0, 10);
  const [y, m, d] = dateOnly.split("-").map(Number);
  if (!y || !m || !d) return String(value);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Today's UTC calendar date as "YYYY-MM-DD" (default value for delivery forms). */
export function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatQuantity(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

export const LEVEL_LABELS: Record<string, string> = {
  PLATINUM: "Platinum",
  GOLD: "Gold",
  SILVER: "Silver",
  BRONZE: "Bronze",
};

export const AGREEMENT_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const FULFILLMENT_STATUS_LABELS: Record<string, string> = {
  NOT_STARTED: "Not Started",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
};

export const CATEGORY_LABELS: Record<string, string> = {
  EVENT_ACCESS: "Event Access",
  THOUGHT_LEADERSHIP: "Thought Leadership",
  BRAND_VISIBILITY: "Brand Visibility",
  TALENT_ENGAGEMENT: "Talent Engagement",
  COMMUNITY_ENGAGEMENT: "Community Engagement",
};

export const UNIT_TYPE_LABELS: Record<string, string> = {
  TICKET: "Tickets",
  SEAT: "Seats",
  SESSION: "Sessions",
  PLACEMENT: "Placements",
  POST: "Posts",
  BOOTH: "Booths",
  EVENT: "Events",
};
