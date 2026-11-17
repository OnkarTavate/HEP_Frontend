"use client";
/**
 * Dependency-free export helpers for the finance dashboard.
 *  - CSV   → UTF-8 BOM blob (Excel-safe)
 *  - Excel → HTML-table .xls blob (opens in Excel / Google Sheets)
 *  - PDF   → styled print view (user picks "Save as PDF" in the print dialog)
 */
import { useState, useEffect, useRef } from "react";
import { Download, ChevronDown, FileText, FileSpreadsheet, Table2 } from "lucide-react";
import { toast } from "sonner";

/* ── helpers ─────────────────────────────────────────────────────────────── */
export const stamp = () => new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const escHtml = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escCsv = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Open a hidden print view of `html` and trigger the browser print dialog. */
export function printHtml(html) {
  const iframe = document.createElement("iframe");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch {
      toast.error("Could not open print view");
    }
    setTimeout(() => document.body.removeChild(iframe), 2000);
  }, 350);
  return true;
}

/** Standard printable report document (used by PDF export & invoice print). */
function reportDoc({ title, subtitle, footNote, tableHtml }) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; color: #1f1f1f; margin: 32px; }
    .head { display: flex; align-items: center; gap: 12px; border-bottom: 3px solid #f59e0b; padding-bottom: 14px; margin-bottom: 18px; }
    .badge { width: 44px; height: 44px; border-radius: 12px; background: linear-gradient(135deg,#fbbf24,#f97316); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:800; font-size:18px; }
    h1 { font-size: 20px; margin: 0; }
    .sub { color: #6b7280; font-size: 12px; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { text-align: left; background: #f5f5f4; color: #57534e; text-transform: uppercase; letter-spacing: .05em; font-size: 10px; padding: 8px 10px; border-bottom: 2px solid #e7e5e4; }
    td { padding: 8px 10px; border-bottom: 1px solid #f5f5f4; }
    tr:nth-child(even) td { background: #faf9f7; }
    .foot { margin-top: 22px; padding-top: 12px; border-top: 1px solid #e7e5e4; color: #a8a29e; font-size: 10px; display: flex; justify-content: space-between; }
    @media print { body { margin: 12mm; } }
  </style></head>
  <body>
    <div class="head">
      <div class="badge">₹</div>
      <div><h1>${escHtml(title)}</h1><div class="sub">${escHtml(subtitle || "")}</div></div>
    </div>
    ${tableHtml}
    <div class="foot">
      <span>APACS · Finance Department · Chennai Port Authority</span>
      <span>Generated ${escHtml(stamp())}</span>
    </div>
  </body></html>`;
}

function tableFor({ headers, rows }) {
  return `<table>
    <thead><tr>${headers.map((h) => `<th>${escHtml(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${escHtml(c)}</td>`).join("")}</tr>`).join("")}</tbody>
  </table>`;
}

/* ── public exports ──────────────────────────────────────────────────────── */
export function exportCSV({ filename, title, subtitle, headers, rows }) {
  const lines = [
    title ? [title, new Date().toLocaleString("en-IN")].map(escCsv).join(",") : "",
    headers.map(escCsv).join(","),
    ...rows.map((r) => r.map(escCsv).join(",")),
  ].filter(Boolean).join("\n");
  triggerDownload(new Blob(["﻿" + lines], { type: "text/csv;charset=utf-8" }), filename + ".csv");
  toast.success("CSV downloaded", { description: `${rows.length} rows · ${filename}.csv` });
}

export function exportExcel({ filename, title, subtitle, headers, rows }) {
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body>`
    + (title ? `<h2 style="font-size:14px">${escHtml(title)}</h2><p style="font-size:11px;color:#666">${escHtml(subtitle || new Date().toLocaleString("en-IN"))}</p><br>` : "")
    + `<table border="1" cellspacing="0" style="border-collapse:collapse">${tableFor({ headers, rows })}</table></body></html>`;
  triggerDownload(new Blob(["﻿", html], { type: "application/vnd.ms-excel" }), filename + ".xls");
  toast.success("Excel file downloaded", { description: `${rows.length} rows · ${filename}.xls` });
}

export function exportPDF({ filename, title, subtitle, headers, rows, tableHtml }) {
  printHtml(reportDoc({ title, subtitle, tableHtml: tableHtml || tableFor({ headers, rows }) }));
  toast.success("Print view opened", { description: "Choose “Save as PDF” in the print dialog" });
}

/**
 * Reusable dropdown: CSV / Excel / PDF.
 * `onExport(fmt, spec)` receives the chosen format ("csv" | "excel" | "pdf")
 * and the spec object you pass via `spec` — wire it to the helpers above.
 */
export function ExportMenu({ label = "Export", onExport, className = "" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const items = [
    { key: "csv", n: "CSV", d: "Data sheet (.csv)", Icon: Table2 },
    { key: "excel", n: "Excel", d: "Spreadsheet (.xls)", Icon: FileSpreadsheet },
    { key: "pdf", n: "PDF", d: "Print view / save as PDF", Icon: FileText },
  ];

  return (
    <div className={"relative " + className} ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-amber-500/30 hover:bg-amber-600 active:scale-95 transition-all"
      >
        <Download className="w-3.5 h-3.5" />
        {label}
        <ChevronDown className={"w-3.5 h-3.5 transition-transform " + (open ? "rotate-180" : "")} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-52 rounded-2xl bg-white shadow-xl ring-1 ring-stone-200/70 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
          {items.map(({ key, n, d, Icon }) => (
            <button
              key={key}
              onClick={() => { setOpen(false); onExport(key); }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-stone-50 transition-colors"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-500">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-extrabold text-[#1f1f1f]">{n}</span>
                <span className="block text-[10px] font-medium text-stone-400 truncate">{d}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
