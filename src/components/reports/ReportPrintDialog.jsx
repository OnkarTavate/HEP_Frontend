"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, FileText, Loader2, Printer, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { printHtml } from "@/lib/exporters";
import { fetchRowsForPrint } from "./api";
import { buildReportDocument, fileStem } from "./reportPrint";

export const PRINT_CAP = 5000;

function currentUserName() {
  try {
    const u = JSON.parse(localStorage.getItem("user") || "null");
    return u?.name || u?.username?.split("@")[0] || "";
  } catch {
    return "";
  }
}

function Choice({ name, value, current, onChange, title, hint }) {
  const active = current === value;
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition",
        active ? "border-[#0a1e4d] bg-[#0a1e4d]/[0.04] ring-1 ring-[#0a1e4d]" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800",
      )}
    >
      <input type="radio" name={name} value={value} checked={active} onChange={() => onChange(value)} className="mt-0.5 h-4 w-4 accent-[#0a1e4d]" />
      <span className="min-w-0">
        <span className="block text-sm font-bold text-slate-900 dark:text-white">{title}</span>
        {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
      </span>
    </label>
  );
}

/**
 * Print / Save-as-PDF dialog. `mode` is "print" or "pdf"; both use the
 * browser's print window (PDF = "Save as PDF" destination), which keeps
 * Tamil text, ₹ and page numbers right without a PDF library.
 */
export default function ReportPrintDialog({ mode, onClose, slug, params, report }) {
  const { title, description, category, columns, rows, total, kpis, filterLines, piiMasked, page, limit } = report;
  const [scope, setScope] = useState(total > rows.length ? "all" : "page");
  const [orientation, setOrientation] = useState("auto");
  const [withSummary, setWithSummary] = useState(true);
  const [busy, setBusy] = useState(null); // { loaded, wanted }
  const controllerRef = useRef(null);
  const primaryRef = useRef(null);

  useEffect(() => {
    primaryRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      controllerRef.current?.abort();
    };
  }, [onClose]);

  const allCount = Math.min(total, PRINT_CAP);
  const autoOrientation = columns.length > 6 ? "landscape" : "portrait";
  const finalOrientation = orientation === "auto" ? autoOrientation : orientation;
  const isPdf = mode === "pdf";

  const build = async () => {
    let printRows = rows;
    let offset = (page - 1) * limit;
    if (scope === "all" && total > rows.length) {
      controllerRef.current = new AbortController();
      setBusy({ loaded: 0, wanted: allCount });
      printRows = await fetchRowsForPrint(slug, params, PRINT_CAP, {
        signal: controllerRef.current.signal,
        onProgress: (loaded, wanted) => setBusy({ loaded, wanted }),
      });
      offset = 0;
    }
    return buildReportDocument({
      title,
      description,
      category,
      fileName: fileStem(title),
      filterLines,
      columns,
      rows: printRows,
      offset,
      total,
      kpis: withSummary ? kpis : [],
      orientation: finalOrientation,
      piiMasked,
      generatedBy: currentUserName(),
    });
  };

  const run = async (action) => {
    try {
      const html = await build();
      if (action === "preview") {
        const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
        window.open(url, "_blank", "noopener");
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        setBusy(null);
        return;
      }
      printHtml(html);
      if (isPdf) toast.success("Choose “Save as PDF” in the print window", { description: `${fileStem(title)}.pdf` });
      onClose();
    } catch (e) {
      setBusy(null);
      if (e?.name !== "CanceledError" && e?.name !== "AbortError") toast.error(e?.message || "Could not prepare the report");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-[2px] animate-in fade-in duration-150 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="print-dialog-title" className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl animate-in slide-in-from-bottom-4 duration-200 sm:rounded-2xl dark:bg-slate-900">
        <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", isPdf ? "bg-rose-50 text-rose-600" : "bg-sky-50 text-sky-600")}>
            {isPdf ? <FileText className="h-5 w-5" /> : <Printer className="h-5 w-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="print-dialog-title" className="text-base font-bold text-slate-900 dark:text-white">{isPdf ? "Save as PDF" : "Print report"}</h2>
            <p className="truncate text-sm text-slate-500">{title}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto px-5 py-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Rows</legend>
            {total > rows.length && (
              <Choice
                name="scope"
                value="all"
                current={scope}
                onChange={setScope}
                title={total > PRINT_CAP ? `First ${PRINT_CAP.toLocaleString("en-IN")} matching records` : `All ${total.toLocaleString("en-IN")} matching records`}
                hint={total > PRINT_CAP ? `${total.toLocaleString("en-IN")} match — download Excel for every row.` : "Everything your filters found."}
              />
            )}
            <Choice name="scope" value="page" current={scope} onChange={setScope} title={`Only this page (${rows.length.toLocaleString("en-IN")} records)`} hint="Exactly what you see on screen." />
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Page layout</legend>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {[
                ["auto", `Auto (${autoOrientation})`],
                ["portrait", "Portrait"],
                ["landscape", "Landscape"],
              ].map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={orientation === v}
                  onClick={() => setOrientation(v)}
                  className={cn("rounded-lg px-2 py-2 text-xs font-semibold capitalize transition", orientation === v ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-600 hover:text-slate-900 dark:text-slate-300")}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              A4 · {columns.length} columns (change them with the <b>Columns</b> button) · page numbers and the table header repeat on every page.
            </p>
            {columns.length > 12 && (
              <p className="mt-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900 dark:bg-sky-500/10 dark:text-sky-200">
                Tip: {columns.length} columns will print small. Close this, hide the columns you don’t need with <b>Columns</b>, and print again for larger text.
              </p>
            )}
          </fieldset>

          {kpis?.length > 0 && (
            <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
              <input type="checkbox" checked={withSummary} onChange={(e) => setWithSummary(e.target.checked)} className="h-4 w-4 accent-[#0a1e4d]" />
              Include the summary figures ({kpis.map((k) => k.label).slice(0, 3).join(", ")}
              {kpis.length > 3 ? "…" : ""})
            </label>
          )}

          {isPdf && (
            <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              In the print window, set <b>Destination</b> to <b>Save as PDF</b>, then select <b>Save</b>.
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => run("preview")}
            disabled={!!busy}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Eye className="h-4 w-4" /> Preview
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Cancel
            </button>
            <button
              ref={primaryRef}
              type="button"
              onClick={() => run("print")}
              disabled={!!busy}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0a1e4d] px-5 text-sm font-bold text-white shadow-md transition hover:bg-[#1b3a8a] disabled:opacity-70 sm:flex-none"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Preparing {busy.loaded.toLocaleString("en-IN")} / {busy.wanted.toLocaleString("en-IN")}
                </>
              ) : isPdf ? (
                <>
                  <FileText className="h-4 w-4" /> Save as PDF
                </>
              ) : (
                <>
                  <Printer className="h-4 w-4" /> Print
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
