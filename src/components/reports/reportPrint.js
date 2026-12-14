/**
 * Builds the printable report (used for both "Print" and "Save as PDF").
 * A plain HTML document: A4, repeating table header, page numbers, letterhead.
 */
import { cellText, formatValue, prettyStatus, statusTone } from "./reportFormat";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const RIGHT = new Set(["number", "currency"]);
const TONE = { good: "#047857", bad: "#be123c", wait: "#b45309", neutral: "#334155" };

export const istNowLabel = () =>
  new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";

/** "Revenue Report 11-Dec-2026 1530" — matches the server's export file names. */
export function fileStem(title) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  return `${String(title || "Report").replace(/[^\w\- ()&]+/g, " ").replace(/\s+/g, " ").trim()} ${p.day}-${p.month.slice(0, 3)}-${p.year} ${p.hour}${p.minute}`;
}

function cell(value, column) {
  if (column.type === "status" && value) {
    return `<span class="st" style="color:${TONE[statusTone(value)]}">● ${esc(prettyStatus(value))}</span>`;
  }
  const text = cellText(value, column);
  return text === "—" ? '<span class="nil">—</span>' : esc(text);
}

/**
 * @param o.title, o.description, o.category
 * @param o.filterLines   ["Period: …", "Status: …"]
 * @param o.columns       visible columns [{key,label,type}]
 * @param o.rows          rows to print
 * @param o.total         rows matching the filters
 * @param o.kpis          [{label,value,format}] or []
 * @param o.orientation   "portrait" | "landscape"
 * @param o.piiMasked, o.generatedBy
 */
export function buildReportDocument(o) {
  const cols = o.columns;
  const size = cols.length <= 6 ? 11 : cols.length <= 10 ? 10 : cols.length <= 15 ? 9 : 8;
  const shown = o.rows.length;
  const complete = shown >= o.total;
  const kpis = (o.kpis || []).filter((k) => k && k.label);

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>${esc(o.fileName || o.title)}</title>
<style>
  @page {
    size: A4 ${o.orientation};
    margin: 14mm 10mm 16mm;
    @bottom-left { content: "APACS · Chennai Port Authority"; font: 8pt system-ui, sans-serif; color: #64748b; }
    @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt system-ui, sans-serif; color: #64748b; }
  }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: "Segoe UI", system-ui, -apple-system, Roboto, sans-serif; color: #0f172a; font-size: ${size}px; }
  .head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding-bottom: 10px; border-bottom: 3px solid #0a1e4d; }
  .brand { display: flex; align-items: center; gap: 10px; }
  .logo { width: 46px; height: 38px; border-radius: 10px; background: linear-gradient(135deg, #fbbf24, #f97316); color: #fff; font-weight: 800; font-size: 10px; letter-spacing: .04em; display: flex; align-items: center; justify-content: center; }
  .org { font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #64748b; }
  h1 { margin: 2px 0 0; font-size: 20px; color: #0a1e4d; }
  .desc { margin: 3px 0 0; color: #475569; font-size: 11px; max-width: 560px; }
  .gen { text-align: right; font-size: 10px; color: #64748b; line-height: 1.5; white-space: nowrap; }
  .gen b { color: #0f172a; }
  .meta { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 0; padding: 0; list-style: none; }
  .meta li { border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 999px; padding: 3px 10px; font-size: 10px; color: #334155; }
  .meta li.warn { border-color: #fcd34d; background: #fffbeb; color: #92400e; }
  .kpis { display: grid; grid-template-columns: repeat(${Math.min(kpis.length || 1, 5)}, 1fr); gap: 8px; margin-top: 12px; }
  .kpi { border: 1px solid #e2e8f0; border-left: 3px solid #f97316; border-radius: 8px; padding: 7px 10px; break-inside: avoid; }
  .kpi span { display: block; font-size: 9.5px; color: #64748b; font-weight: 600; }
  .kpi b { display: block; font-size: 15px; margin-top: 2px; color: #0a1e4d; }
  table { width: 100%; border-collapse: collapse; margin-top: 14px; }
  thead { display: table-header-group; }
  th { background: #0a1e4d; color: #fff; text-align: left; font-size: .88em; font-weight: 700; padding: 6px 7px; vertical-align: bottom; }
  td { padding: 5px 7px; border-bottom: 1px solid #e2e8f0; vertical-align: top; overflow-wrap: normal; word-break: normal; }
  th, td { hyphens: none; }
  tr { break-inside: avoid; }
  tbody tr:nth-child(even) td { background: #f8fafc; }
  .r { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .n { color: #94a3b8; width: 1%; white-space: nowrap; }
  .st { font-weight: 600; white-space: nowrap; }
  .nil { color: #cbd5e1; }
  .end { margin-top: 10px; font-size: 10px; color: #64748b; text-align: center; }
  .screen-note { display: none; }
  @media screen {
    body { background: #e2e8f0; padding: 24px; }
    .sheet { background: #fff; max-width: ${o.orientation === "landscape" ? "297mm" : "210mm"}; margin: 0 auto; padding: 14mm 10mm; box-shadow: 0 10px 30px rgba(15, 23, 42, .15); }
  }
</style></head><body><div class="sheet">
  <header class="head">
    <div>
      <div class="brand"><div class="logo">APACS</div><div><div class="org">Chennai Port Authority · ${esc(o.category || "Reports")}</div><h1>${esc(o.title)}</h1></div></div>
      ${o.description ? `<p class="desc">${esc(o.description)}</p>` : ""}
    </div>
    <div class="gen">Generated <b>${esc(istNowLabel())}</b>${o.generatedBy ? `<br>by <b>${esc(o.generatedBy)}</b>` : ""}<br><b>${shown.toLocaleString("en-IN")}</b> of ${o.total.toLocaleString("en-IN")} records</div>
  </header>
  <ul class="meta">
    ${o.filterLines.map((l) => `<li>${esc(l)}</li>`).join("")}
    ${o.piiMasked ? "<li>Personal IDs partly hidden</li>" : ""}
    ${complete ? "" : `<li class="warn">Showing ${shown.toLocaleString("en-IN")} of ${o.total.toLocaleString("en-IN")} — download Excel for every row</li>`}
  </ul>
  ${kpis.length ? `<div class="kpis">${kpis.map((k) => `<div class="kpi"><span>${esc(k.label)}</span><b>${esc(formatValue(k.value, k.format))}</b></div>`).join("")}</div>` : ""}
  <table>
    <thead><tr><th class="n">#</th>${cols.map((c) => `<th${RIGHT.has(c.type) ? ' class="r"' : ""}>${esc(c.label)}</th>`).join("")}</tr></thead>
    <tbody>
      ${o.rows
        .map(
          (r, i) =>
            `<tr><td class="n">${(o.offset || 0) + i + 1}</td>${cols.map((c) => `<td${RIGHT.has(c.type) ? ' class="r"' : ""}>${cell(r[c.key], c)}</td>`).join("")}</tr>`,
        )
        .join("")}
    </tbody>
  </table>
  <p class="end">— End of report · ${shown.toLocaleString("en-IN")} ${shown === 1 ? "record" : "records"} —</p>
</div>
<script>
  // Shrink a wide table to the printable width instead of cutting it off.
  (function () {
    var t = document.querySelector("table");
    var avail = ${o.orientation === "landscape" ? 1040 : 715};
    if (t && t.scrollWidth > avail) t.style.zoom = Math.max(0.5, avail / t.scrollWidth).toFixed(3);
  })();
</script></body></html>`;
}
