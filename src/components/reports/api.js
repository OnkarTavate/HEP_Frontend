"use client";

import axios from "axios";
import { AGENT_API, compactParams, getAuthHeaders } from "@/components/cargo-analytics/api";

export const REPORTS_API = `${AGENT_API}/reports`;

function explain(status, data, fallback) {
  if (status === 401) return "Your session has expired. Please log in again.";
  if (status === 403) return data?.message || "Your role does not have access to this report.";
  if (status === 404) return "This report does not exist.";
  if (status === 504) return data?.message || "The report took too long. Narrow the date range or add filters.";
  return data?.message || fallback;
}

async function get(path, params, { signal } = {}) {
  let res;
  try {
    res = await axios.get(`${REPORTS_API}${path}`, {
      headers: getAuthHeaders(),
      params: compactParams(params),
      signal,
      validateStatus: () => true,
    });
  } catch (err) {
    if (axios.isCancel(err)) throw err;
    throw new Error("Could not reach the reports service. Check your connection and try again.");
  }
  if (res.status >= 400 || !res.data?.success) {
    const error = new Error(explain(res.status, res.data, `Request failed (${res.status})`));
    error.status = res.status;
    throw error;
  }
  return res.data;
}

export const fetchReportMeta = (slug, opts) => get(`/${slug}/meta`, {}, opts).then((r) => r.data);
export const fetchReport = (slug, params, opts) => get(`/${slug}`, params, opts);
/**
 * Rows for printing: pages of 500 (the server's page limit) up to `cap`.
 * `onProgress(loaded, wanted)` is called after each page.
 */
export async function fetchRowsForPrint(slug, params, cap, { signal, onProgress } = {}) {
  const base = { ...params, page: undefined, limit: 500 };
  const rows = [];
  let wanted = cap;
  for (let page = 1; rows.length < wanted; page += 1) {
    const res = await get(`/${slug}`, { ...base, page }, { signal });
    wanted = Math.min(cap, res.pagination?.totalRecords ?? 0);
    rows.push(...(res.data || []));
    onProgress?.(Math.min(rows.length, wanted), wanted);
    if (!res.data?.length) break;
  }
  return rows.slice(0, cap);
}

export const fetchCatalog = (params = {}, opts) => get("/catalog", params, opts).then((r) => r.data);

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Server-side export of the FULL filtered set (csv | xlsx), limited to `columns`. */
export async function downloadReport(slug, params, format, columns, fallbackName) {
  const res = await axios.get(`${REPORTS_API}/${slug}`, {
    headers: getAuthHeaders(),
    params: { ...compactParams(params), page: undefined, limit: undefined, format, columns: columns?.join(",") },
    responseType: "blob",
    validateStatus: () => true,
  });
  if (res.status >= 400) {
    let data = null;
    try {
      data = JSON.parse(await res.data.text());
    } catch {
      /* not JSON */
    }
    throw new Error(explain(res.status, data, "Export failed"));
  }
  const match = (res.headers?.["content-disposition"] || "").match(/filename="?([^"]+)"?/);
  const filename = match ? decodeURIComponent(match[1]) : `${fallbackName || slug}.${format}`;
  saveBlob(res.data, filename);
  return filename;
}

/** Opens a document linked from a report (sent with the auth header, so it can't be a plain link). */
export async function openReportDocument(link, id) {
  const tab = window.open("", "_blank");
  const res = await axios.get(`${REPORTS_API}/documents/${link.kind}/${encodeURIComponent(id)}`, {
    headers: getAuthHeaders(),
    responseType: "blob",
    validateStatus: () => true,
  });
  if (res.status >= 400) {
    tab?.close();
    throw new Error(explain(res.status, null, "Document not available"));
  }
  const url = URL.createObjectURL(res.data);
  if (tab) tab.location.href = url;
  else saveBlob(res.data, `document-${id}`);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
