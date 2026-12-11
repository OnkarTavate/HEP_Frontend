export const PASS_START_TIME = "06:00";
export const PASS_EXPIRY_TIME = "05:59";

export const getIstTodayDateStr = (refDate = new Date()) => {
  const d = refDate instanceof Date ? refDate : new Date(refDate);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
};

export const extractDateOnly = (raw) => {
  if (!raw) return "";
  if (raw instanceof Date) return getIstTodayDateStr(raw);
  const s = String(raw).trim();
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?$/.test(s)) {
    return s.slice(0, 10);
  }
  const dmyMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[\s,]|$)/);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  const parsed = new Date(s);
  return Number.isNaN(parsed.getTime()) ? "" : getIstTodayDateStr(parsed);
};

export const getDefaultDateFrom = (refDate = new Date()) => {
  const dateStr = getIstTodayDateStr(refDate);
  return dateStr ? `${dateStr}T${PASS_START_TIME}` : "";
};

export const lockDateFromToSixAm = (rawDateOrDateTime) => {
  const dateStr = extractDateOnly(rawDateOrDateTime);
  return dateStr ? `${dateStr}T${PASS_START_TIME}` : getDefaultDateFrom();
};

export const lockDateToToFiveFiftyNine = (rawDateOrDateTime) => {
  const dateStr = extractDateOnly(rawDateOrDateTime);
  return dateStr ? `${dateStr}T${PASS_EXPIRY_TIME}` : "";
};

export const formatDateTimeSixAmDisplay = (isoStr) => {
  if (!isoStr) return "";
  if (String(isoStr).includes("/")) return isoStr;
  const datePart = extractDateOnly(isoStr);
  if (!datePart) return String(isoStr);
  const [yyyy, mm, dd] = datePart.split("-");
  if (!yyyy || !mm || !dd) return String(isoStr);
  const timePart = String(isoStr).includes("T") ? String(isoStr).split("T")[1] : PASS_START_TIME;
  const [hhStr = "06", minStr = "00"] = timePart.split(":");
  let hh = parseInt(hhStr, 10);
  if (Number.isNaN(hh)) hh = 6;
  const ampm = hh >= 12 ? "PM" : "AM";
  hh = hh % 12 || 12;
  return `${dd}/${mm}/${yyyy}, ${String(hh).padStart(2, "0")}:${minStr.slice(0, 2) || "00"} ${ampm}`;
};

export const calculatePassDateTo = (fromDate, period, type) => {
  if (!fromDate || !period) return "";
  const datePart = extractDateOnly(fromDate);
  if (!datePart) return "";
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day) return "";

  const d = new Date(year, month - 1, day);
  if (Number.isNaN(d.getTime())) return "";

  const p = parseInt(period, 10);
  if (type === "DAILY" || type === "1" || type === 1) {
    d.setDate(d.getDate() + p);
  } else if (type === "MONTHLY" || type === "2" || type === 2) {
    d.setMonth(d.getMonth() + p);
  } else if (
    type === "YEARLY" ||
    type === "ANNUAL" ||
    type === "3" ||
    type === 3
  ) {
    d.setFullYear(d.getFullYear() + p);
  }

  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${PASS_EXPIRY_TIME}`;
};
