"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Columns3,
  FileText,
  Inbox,
  MinusCircle,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { openReportDocument } from "./api";
import { cellText, fmtInt, prettyStatus, statusTone } from "./reportFormat";
import useStoredValue, { parseArray } from "./useStoredValue";

const STATUS_STYLE = {
  good: { cls: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30", Icon: CheckCircle2 },
  bad: { cls: "bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30", Icon: XCircle },
  wait: { cls: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30", Icon: Clock },
  neutral: { cls: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700", Icon: MinusCircle },
};

function StatusBadge({ value }) {
  const { cls, Icon } = STATUS_STYLE[statusTone(value)];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset", cls)}>
      <Icon className="h-3 w-3" aria-hidden />
      {prettyStatus(value)}
    </span>
  );
}

function Cell({ row, column }) {
  const value = row[column.key];
  if (value === null || value === undefined || value === "") return <span className="text-slate-300 dark:text-slate-600">—</span>;
  if (column.type === "status") return <StatusBadge value={value} />;
  if (column.link) {
    const id = row[column.link.idKey];
    if (!id) return cellText(value, column);
    return (
      <button
        type="button"
        onClick={() => openReportDocument(column.link, id).catch((e) => toast.error(e.message))}
        className="inline-flex items-center gap-1 font-semibold text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
      >
        <FileText className="h-3.5 w-3.5" /> {String(value)}
      </button>
    );
  }
  return cellText(value, column);
}

const numeric = (c) => ["number", "currency"].includes(c.type);

/** Column picker; hidden columns persist per report in localStorage. */
export function useColumnVisibility(slug, columns) {
  const [raw, store] = useStoredValue(`report-hidden-columns-v1:${slug}`);
  const hidden = useMemo(() => parseArray(raw), [raw]);
  const toggle = (key) => {
    const visibleCount = columns.filter((c) => !hidden.includes(c.key)).length;
    if (hidden.includes(key)) store(JSON.stringify(hidden.filter((k) => k !== key)));
    else if (visibleCount > 1) store(JSON.stringify([...hidden, key]));
  };
  const showAll = () => store(null);
  return { visible: columns.filter((c) => !hidden.includes(c.key)), hidden, toggle, showAll };
}

export function ColumnPicker({ columns, hidden, toggle, showAll }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        <Columns3 className="h-3.5 w-3.5" /> Columns ({columns.length - hidden.filter((k) => columns.some((c) => c.key === k)).length}/{columns.length})
      </button>
      {open && (
        <div className="absolute left-0 z-30 mt-1 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="max-h-72 overflow-y-auto">
            {columns.map((c) => (
              <label key={c.key} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-slate-100 dark:hover:bg-slate-800">
                <input type="checkbox" checked={!hidden.includes(c.key)} onChange={() => toggle(c.key)} className="accent-orange-500" />
                {c.label}
              </label>
            ))}
          </div>
          <button type="button" onClick={showAll} className="mt-1 w-full rounded-lg px-2 py-1.5 text-left text-xs font-bold text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-500/10">
            Show all columns
          </button>
        </div>
      )}
    </div>
  );
}

export default function ReportTable({ rows, rowsKey = "", columns, sortBy, sortOrder, onSort, loading, emptyText }) {
  const sortIcon = (c) => {
    if (sortBy !== c.key) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    return sortOrder === "ASC" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />;
  };
  return (
    <div className={cn("relative min-h-[240px] overflow-auto transition-opacity duration-300", loading && rows.length > 0 && "opacity-50")} aria-busy={loading}>
      <table className="w-full min-w-max text-sm">
        <thead className="sticky top-0 z-10 bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-600 shadow-[0_1px_0_0_#e2e8f0] dark:bg-slate-800 dark:text-slate-400">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                aria-sort={sortBy === c.key ? (sortOrder === "ASC" ? "ascending" : "descending") : "none"}
                className={cn("whitespace-nowrap px-3 py-2.5 font-bold", numeric(c) && "text-right")}
              >
                {c.sortable ? (
                  <button type="button" onClick={() => onSort(c.key)} className={cn("inline-flex items-center gap-1 uppercase hover:text-slate-900 dark:hover:text-white", numeric(c) && "flex-row-reverse")}>
                    {c.label} {sortIcon(c)}
                  </button>
                ) : (
                  c.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading && !rows.length
            ? Array.from({ length: 8 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key} className="px-3 py-3">
                      <div className="h-3.5 w-24 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row, i) => (
                // Keyed by result so each new page / sort replays the row reveal.
                <tr key={`${rowsKey}:${i}`} className="rp-row transition-colors even:bg-slate-50/70 hover:bg-orange-50/70 dark:even:bg-slate-800/30 dark:hover:bg-slate-800/60" style={{ "--rp-i": i }}>
                  {columns.map((c) => (
                    <td key={c.key} className={cn("whitespace-nowrap px-3 py-2.5 text-slate-700 dark:text-slate-200", numeric(c) && "text-right tabular-nums")}>
                      <Cell row={row} column={c} />
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
      {!loading && !rows.length && (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <Inbox className="h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">No records match these filters</p>
          <p className="max-w-sm text-xs text-slate-500">{emptyText || "Try a wider date range or remove a filter."}</p>
        </div>
      )}
    </div>
  );
}

export function ReportPagination({ page, limit, total, onPage, onLimit }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const from = total ? (page - 1) * limit + 1 : 0;
  const to = Math.min(total, page * limit);
  const btn = "flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-2.5 text-xs dark:border-slate-800">
      <p className="font-semibold text-slate-500">
        Showing <span className="text-slate-800 dark:text-slate-100">{fmtInt(from)}–{fmtInt(to)}</span> of{" "}
        <span className="text-slate-800 dark:text-slate-100">{fmtInt(total)}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <label className="mr-2 flex items-center gap-1.5 font-semibold text-slate-500">
          Rows
          <select value={limit} onChange={(e) => onLimit(Number(e.target.value))} className="h-8 rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPage(1)} aria-label="First page">
          <ChevronsLeft className="h-4 w-4" />
        </button>
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-2 font-bold text-slate-700 dark:text-slate-200">
          Page {fmtInt(page)} of {fmtInt(pages)}
        </span>
        <button type="button" className={btn} disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
        <button type="button" className={btn} disabled={page >= pages} onClick={() => onPage(pages)} aria-label="Last page">
          <ChevronsRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
