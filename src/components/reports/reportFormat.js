import { num } from "@/components/cargo-analytics/format";

export const fmtInt = (v) => num(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
export const fmtCurrency = (v, digits = 2) =>
  `₹${num(v).toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const fmtCompactCurrency = (v) => {
  const n = num(v);
  if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toLocaleString("en-IN", { maximumFractionDigits: 2 })} Cr`;
  if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toLocaleString("en-IN", { maximumFractionDigits: 2 })} L`;
  return fmtCurrency(n, 0);
};

/** Value formatter for KPI tiles and chart series. */
export function formatValue(value, format) {
  if (format === "currency") return fmtCompactCurrency(value);
  if (format === "percent") return `${num(value).toLocaleString("en-IN", { maximumFractionDigits: 1 })}%`;
  return fmtInt(value);
}

/** Plain-text cell value (used by the table, print view and CSV fallbacks). */
export function cellText(value, column) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (column?.type === "currency") return fmtCurrency(value);
  if (column?.type === "number") return num(value).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return String(value);
}

const GOOD = /^(ok|approved|completed|paid|passed|issued|active|yes|in|waived|exception_approved)$/i;
const BAD = /^(unit_corrected|too_heavy|net_mismatch|rejected|failed|revoked|blacklisted|inactive|expired|no|exception_rejected|cancelled)$/i;
const WAIT = /^(very_low_weight|weight_missing|pending|submitted|under_review|vendor_submitted|link_sent|notified|pending_blacklist|unblacklist_requested|draft|reverted|returned)$/i;

export function statusTone(value) {
  const v = String(value || "").trim().replace(/\s+/g, "_");
  if (GOOD.test(v)) return "good";
  if (BAD.test(v)) return "bad";
  if (WAIT.test(v)) return "wait";
  return "neutral";
}

export const prettyStatus = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

/** Human label for a filter value (select options may be {value,label}). */
export function optionLabel(options, value) {
  const one = (v) => {
    const hit = (options || []).find((o) => (typeof o === "object" ? o.value : o) === v);
    if (!hit) return /^[A-Z_]+$/.test(v) ? prettyStatus(v) : v;
    return typeof hit === "object" ? hit.label : /^[A-Z_]+$/.test(hit) ? prettyStatus(hit) : hit;
  };
  // Shortcuts may pass several values at once ("SUBMITTED,UNDER_REVIEW").
  return String(value ?? "").includes(",") ? String(value).split(",").map(one).join(", ") : one(value);
}
