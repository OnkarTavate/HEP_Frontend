"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  Download,
  FileText,
  FileSpreadsheet,
  Info,
  Loader2,
  Sparkles,
  Printer,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CATEGORY_INFO } from "@/lib/reports";
import ReportKpi from "./ReportKpi";
import { prettyDateRangeLabel } from "@/components/cargo-analytics/format";
import ReportEmptyState, { latestWindow } from "./ReportEmptyState";
import { getReport, rememberReport } from "@/lib/reports";
import { downloadReport, fetchReport, fetchReportMeta } from "./api";
import ReportChart from "./ReportChart";
import ReportFilters from "./ReportFilters";
import ReportTable, { ColumnPicker, ReportPagination, useColumnVisibility } from "./ReportTable";
import { optionLabel } from "./reportFormat";
import ReportPrintDialog from "./ReportPrintDialog";
import { fileStem } from "./reportPrint";
import { CATEGORY_STYLE, reportIcons } from "./ReportTile";

const PAGING_KEYS = ["page", "limit", "sortBy", "sortOrder"];
const DEFAULT_LIMIT = 25;

const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ""));

export default function ReportViewer({ slug, basePath }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const staticReport = getReport(slug);

  // Async results are stored with the request key they answer; anything for an
  // older key is stale. State is only set from async callbacks.
  const [metaState, setMetaState] = useState({ key: null, data: null, error: null });
  const [resultState, setResultState] = useState({ key: null, data: null, error: null, last: null });
  const [reloadKey, setReloadKey] = useState(0);
  const [exporting, setExporting] = useState(null);
  const [printMode, setPrintMode] = useState(null); // "print" | "pdf"

  useEffect(() => rememberReport(slug), [slug]);

  const metaKey = `${slug}#${reloadKey}`;
  useEffect(() => {
    const controller = new AbortController();
    fetchReportMeta(slug, { signal: controller.signal })
      .then((data) => setMetaState({ key: metaKey, data, error: null }))
      .catch((error) => !controller.signal.aborted && setMetaState({ key: metaKey, data: null, error }));
    return () => controller.abort();
  }, [slug, metaKey]);
  const metaCurrent = metaState.key === metaKey;
  const meta = metaCurrent ? metaState.data : metaState.data?.slug === slug ? metaState.data : null;
  const metaError = metaCurrent ? metaState.error : null;

  // URL → state. Without any filter in the URL the report's defaults apply
  // (e.g. last 7 days); "All time" is stored as range=all.
  const url = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);
  // When the default period is known to be empty (the newest record is older
  // than it), open on the latest 30 days that hold records instead.
  const { applied, autoRange } = useMemo(() => {
    if (!meta) return { applied: null, autoRange: null };
    const filterEntries = Object.entries(url).filter(([k]) => !PAGING_KEYS.includes(k));
    if (filterEntries.length) return { applied: Object.fromEntries(filterEntries), autoRange: null };
    const defaults = { ...meta.defaults };
    const latest = meta.activity?.latest;
    if (defaults.fromDate && latest && latest < defaults.fromDate.slice(0, 10)) {
      const jump = latestWindow(meta.activity);
      return { applied: { ...defaults, ...jump }, autoRange: { ...jump, defaults } };
    }
    return { applied: defaults, autoRange: null };
  }, [meta, url]);
  const page = Math.max(1, Number.parseInt(url.page, 10) || 1);
  const limit = [10, 25, 50, 100].includes(Number(url.limit)) ? Number(url.limit) : DEFAULT_LIMIT;
  const sortBy = url.sortBy || "";
  const sortOrder = url.sortOrder || "";

  const params = useMemo(
    () => (applied ? compact({ ...applied, range: undefined, page, limit, sortBy, sortOrder }) : null),
    [applied, page, limit, sortBy, sortOrder],
  );
  const paramsKey = JSON.stringify(params);

  const write = useCallback(
    (next) => {
      const qs = new URLSearchParams(compact(next)).toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  const applyFilters = (draft) => {
    const next = { ...compact(draft), limit: url.limit, sortBy: url.sortBy, sortOrder: url.sortOrder };
    // Clearing the default date range explicitly means "all time", not "back to defaults".
    if (meta?.defaults?.fromDate && !next.fromDate && !next.toDate) next.range = "all";
    else delete next.range;
    write(next);
  };
  const setPaging = (patch) => write({ ...url, ...(applied || {}), ...patch });
  const onSort = (key) => {
    const order = sortBy === key && sortOrder === "DESC" ? "ASC" : "DESC";
    setPaging({ sortBy: key, sortOrder: order, page: undefined });
  };

  const requestKey = `${slug}#${paramsKey}#${reloadKey}`;
  useEffect(() => {
    if (!params) return undefined;
    const controller = new AbortController();
    fetchReport(slug, params, { signal: controller.signal })
      .then((data) => setResultState({ key: requestKey, data, error: null, last: data }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setResultState((s) => ({ key: requestKey, data: null, error, last: s.last }));
      });
    return () => controller.abort();
    // requestKey captures slug, params (by value) and reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);
  const loading = !!params && resultState.key !== requestKey;
  const error = resultState.key === requestKey ? resultState.error : null;
  // Keep the previous result on screen while the next one loads (same report only).
  const result = resultState.key === requestKey ? resultState.data : resultState.last?.columns && resultState.key?.startsWith(`${slug}#`) ? resultState.last : null;

  const empty = !loading && !error && result && resultState.key === requestKey && !(result.pagination?.totalRecords > 0) && !result.notice;
  const columns = result?.columns || meta?.columns || [];
  const { visible, hidden, toggle, showAll } = useColumnVisibility(slug, columns);
  const rows = result?.data || [];
  const total = result?.pagination?.totalRecords || 0;
  const title = meta?.title || staticReport?.title || "Report";

  const filterParts = useMemo(() => {
    if (!applied || !meta) return [];
    const parts = [];
    if (applied.fromDate || applied.toDate) parts.push(prettyDateRangeLabel(applied.fromDate?.slice(0, 10), applied.toDate?.slice(0, 10)));
    else parts.push("All time");
    meta.filters.forEach((f) => {
      if (["fromDate", "toDate"].includes(f.key) || !applied[f.key]) return;
      const options = f.optionsKey ? meta.options?.[f.optionsKey] : f.options;
      parts.push(`${f.label}: ${optionLabel(options, applied[f.key])}`);
    });
    return parts;
  }, [applied, meta]);
  const filterSummary = filterParts.join(" · ");

  const doExport = async (format) => {
    setExporting(format);
    try {
      const name = await downloadReport(slug, params, format, visible.map((c) => c.key), fileStem(title));
      toast.success(`${format === "xlsx" ? "Excel" : "CSV"} downloaded`, { description: `${Math.min(total, 50000).toLocaleString("en-IN")} rows · ${name}` });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setExporting(null);
    }
  };

  // Ctrl/⌘+P opens the report's own print view instead of printing the app screen.
  const canPrint = rows.length > 0 && !loading;
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p" && canPrint) {
        e.preventDefault();
        setPrintMode("print");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canPrint]);

  if (metaError) {
    return (
      <Shell basePath={basePath} slug={slug} title={title} description={staticReport?.description} category={staticReport?.category}>
        <ErrorPanel error={metaError} onRetry={() => setReloadKey((k) => k + 1)} />
      </Shell>
    );
  }

  return (
    <Shell
      basePath={basePath}
      slug={slug}
      category={staticReport?.category}
      title={title}
      description={meta?.description || staticReport?.description}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {result?.piiMasked && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 ring-1 ring-inset ring-emerald-200" title="Aadhaar, ID, mobile, email, GSTIN and PAN are partly hidden for your role.">
              <ShieldCheck className="h-3.5 w-3.5" /> Personal IDs masked
            </span>
          )}
          <DownloadMenu total={total} exporting={exporting} disabled={!total} canPdf={canPrint} onExport={doExport} onPdf={() => setPrintMode("pdf")} />
          <button
            type="button"
            onClick={() => setPrintMode("print")}
            disabled={!canPrint}
            title="Print (Ctrl+P)"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
        </div>
      }
    >
      {!meta ? (
        <div className="h-36 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
      ) : (
        <ReportFilters key={JSON.stringify(applied)} meta={meta} applied={applied} onApply={applyFilters} onReset={() => router.replace(pathname, { scroll: false })} />
      )}

      {autoRange && (
        <div className="rp-enter flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 px-4 py-2.5 text-sm text-amber-950 dark:border-amber-500/30 dark:from-amber-500/10 dark:to-orange-500/10 dark:text-amber-100">
          <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
          <p className="min-w-0 flex-1">
            Nothing was recorded in {prettyDateRangeLabel(autoRange.defaults.fromDate, autoRange.defaults.toDate)}, so this report opens on the latest 30 days with records:{" "}
            <strong>{prettyDateRangeLabel(autoRange.fromDate, autoRange.toDate)}</strong>.
          </p>
          <button type="button" onClick={() => write(autoRange.defaults)} className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold text-amber-800 underline-offset-2 hover:bg-amber-100 hover:underline dark:text-amber-200 dark:hover:bg-amber-500/20">
            Show {prettyDateRangeLabel(autoRange.defaults.fromDate, autoRange.defaults.toDate)} anyway
          </button>
        </div>
      )}

      {(result?.notice || meta?.notice) && (
        <p className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {result?.notice || meta?.notice}
        </p>
      )}

      {!error && result?.alerts?.map((a) => <ReportAlert key={a.key} alert={a} slug={slug} basePath={basePath} applied={applied} />)}

      {error ? (
        <ErrorPanel error={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : (
        <>
          {empty ? (
            <ReportEmptyState key={requestKey} activity={result.activity} applied={applied} meta={meta} onApply={applyFilters} />
          ) : (
            <>
          {(result?.kpis?.length > 0 || (loading && !result)) && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))]">
              {(result?.kpis || Array.from({ length: 4 }, (_, i) => ({ key: i, label: "", format: "number" }))).map((k, i) => (
                <ReportKpi key={k.key} kpi={k} index={i} loading={loading && !result} />
              ))}
            </div>
          )}

          <div className={cn("rp-enter transition-opacity duration-300", loading && result && "opacity-60")} style={{ "--rp-delay": "180ms" }}>
            <ReportChart chart={result?.chart} loading={loading} />
          </div>

          <section className="rp-enter relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900" style={{ "--rp-delay": "240ms" }}>
            <span aria-hidden className={cn("absolute inset-x-0 top-0 h-[3px]", (CATEGORY_STYLE[staticReport?.category] || CATEGORY_STYLE.Passes).bar)} />
            {loading && <div className="rp-progress" role="progressbar" aria-label="Loading report" />}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ColumnPicker columns={columns} hidden={hidden} toggle={toggle} showAll={showAll} />
                {total > 0 && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {total.toLocaleString("en-IN")} {total === 1 ? "record" : "records"}
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-500">
                {filterSummary}
                {total > 50000 && <span className="ml-2 text-amber-700">Exports are limited to the first 50,000 rows.</span>}
              </p>
            </div>
            <ReportTable rows={rows} rowsKey={result ? resultState.key : ""} columns={visible} sortBy={sortBy} sortOrder={sortOrder || "DESC"} onSort={onSort} loading={loading} />
            {total > 0 && (
              <ReportPagination
                page={page}
                limit={limit}
                total={total}
                onPage={(p) => setPaging({ page: p > 1 ? p : undefined })}
                onLimit={(l) => setPaging({ limit: l === DEFAULT_LIMIT ? undefined : l, page: undefined })}
              />
            )}
          </section>
            </>
          )}
        </>
      )}
      {printMode && (
        <ReportPrintDialog
          mode={printMode}
          onClose={() => setPrintMode(null)}
          slug={slug}
          params={params}
          report={{
            title,
            description: meta?.description || staticReport?.description,
            category: CATEGORY_INFO[staticReport?.category]?.title,
            columns: visible,
            rows,
            total,
            kpis: result?.kpis || [],
            filterLines: filterParts.map((p, i) => (i === 0 ? `Period: ${p}` : p)),
            piiMasked: !!result?.piiMasked,
            page,
            limit,
          }}
        />
      )}
    </Shell>
  );
}

const ALERT_STYLE = {
  critical: { box: "border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-100", icon: "text-rose-600", button: "bg-rose-600 hover:bg-rose-700" },
  warning: { box: "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100", icon: "text-amber-600", button: "bg-amber-700 hover:bg-amber-800" },
};

/** Data problem found in the current rows, with a link to the rows themselves. */
function ReportAlert({ alert, slug, basePath, applied }) {
  const style = ALERT_STYLE[alert.severity] || ALERT_STYLE.warning;
  const showing = alert.report === slug && Object.entries(alert.filter).every(([k, v]) => applied?.[k] === v);
  // Keep the current dates and filters, so the list matches the count shown here.
  const query = new URLSearchParams(compact({ ...applied, groupBy: undefined, ...alert.filter })).toString();
  return (
    <div role="alert" className={cn("rp-enter flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-3 text-sm", style.box)}>
      <AlertTriangle className={cn("h-5 w-5 shrink-0", style.icon)} />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{alert.title}</p>
        <p className="text-[13px]">{alert.text}</p>
      </div>
      {!showing && (
        <Link href={`${basePath}/${alert.report}?${query}`} className={cn("shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold text-white transition", style.button)}>
          Show {alert.count === 1 ? "ticket" : "tickets"}
        </Link>
      )}
    </div>
  );
}

const MENU_ITEMS = [
  { key: "xlsx", label: "Excel", ext: ".xlsx", hint: "Formatted sheet with title and filters", Icon: FileSpreadsheet, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10" },
  { key: "csv", label: "CSV", ext: ".csv", hint: "Plain data for any spreadsheet app", Icon: Download, tone: "bg-sky-50 text-sky-600 dark:bg-sky-500/10" },
  { key: "pdf", label: "PDF", ext: ".pdf", hint: "Print-ready A4 document", Icon: FileText, tone: "bg-rose-50 text-rose-600 dark:bg-rose-500/10" },
];

/** One "Download" button with Excel / CSV / PDF choices. */
function DownloadMenu({ total, exporting, disabled, canPdf, onExport, onPdf }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const rowsLabel = `${Math.min(total, 50000).toLocaleString("en-IN")} ${total === 1 ? "row" : "rows"}`;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled || !!exporting}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 text-xs font-bold text-white shadow-sm shadow-orange-500/30 transition hover:bg-orange-600 disabled:opacity-50"
      >
        {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
        {exporting ? "Preparing…" : "Download"}
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150 dark:border-slate-700 dark:bg-slate-900">
          <p className="px-3 pb-1.5 pt-2 text-[11px] font-semibold text-slate-500">Download {rowsLabel} · visible columns</p>
          {MENU_ITEMS.map(({ key, label, ext, hint, Icon, tone }) => (
            <button
              key={key}
              type="button"
              role="menuitem"
              disabled={key === "pdf" && !canPdf}
              onClick={() => {
                setOpen(false);
                if (key === "pdf") onPdf();
                else onExport(key);
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none disabled:opacity-50 dark:hover:bg-slate-800 dark:focus:bg-slate-800"
            >
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", tone)}>
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-slate-900 dark:text-white">
                  {label} <span className="font-medium text-slate-400">{ext}</span>
                </span>
                <span className="block truncate text-xs text-slate-500">{hint}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Shell({ basePath, slug, category, title, description, actions, children }) {
  const style = CATEGORY_STYLE[category] || CATEGORY_STYLE.Passes;
  const Icon = reportIcons[slug] || FileText;
  return (
    <main
      className="h-full min-h-0 overflow-auto bg-[#f8f9fb] p-3 sm:p-4 lg:p-6 dark:bg-slate-950"
      style={{ backgroundImage: `radial-gradient(900px 280px at 0% 0%, ${style.hex}14, transparent 70%), radial-gradient(700px 240px at 100% 0%, #f9731612, transparent 70%)` }}
    >
      <div className="mx-auto flex max-w-[1600px] flex-col gap-4">
        <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
              <Link href={basePath} className="inline-flex items-center gap-1 rounded text-slate-600 hover:text-orange-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 dark:hover:text-orange-300">
                <ArrowLeft className="h-3.5 w-3.5" /> Reports
              </Link>
              {category && CATEGORY_INFO[category] && (
                <>
                  <span aria-hidden className="text-slate-300 dark:text-slate-600">/</span>
                  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 ring-1 ring-inset", style.icon)}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} aria-hidden />
                    {CATEGORY_INFO[category].title}
                  </span>
                </>
              )}
            </nav>
            <div className="flex items-center gap-3">
              <span className={cn("hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm ring-1 ring-inset sm:flex", style.icon)}>
                <Icon className="h-5 w-5" />
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0a1e4d] sm:text-[28px] dark:text-white">{title}</h1>
            </div>
            {description && <p className="mt-0.5 max-w-3xl text-sm text-slate-500 dark:text-slate-400">{description}</p>}
          </div>
          {actions}
        </header>
        {children}
      </div>
    </main>
  );
}

function ErrorPanel({ error, onRetry }) {
  const denied = error?.status === 401 || error?.status === 403;
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-white px-6 py-12 text-center dark:border-rose-500/30 dark:bg-slate-900">
      <AlertTriangle className="h-8 w-8 text-rose-500" />
      <div>
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{denied ? "You can’t open this report" : "The report could not be loaded"}</p>
        <p className="mt-1 max-w-md text-sm text-slate-500">{error?.message}</p>
      </div>
      {!denied && (
        <button type="button" onClick={onRetry} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0a1e4d] px-4 text-sm font-bold text-white hover:bg-[#1b3a8a]">
          <RefreshCw className="h-3.5 w-3.5" /> Try again
        </button>
      )}
    </div>
  );
}
