"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BookOpen, DoorOpen, History, IdCard, IndianRupee, LayoutGrid, Scale, ShieldAlert, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { CATEGORY_INFO, RECENT_REPORTS_KEY, REPORT_CATEGORIES, STARRED_REPORTS_KEY, getReport, reports } from "@/lib/reports";
import { fetchCatalog } from "./api";
import { DotPattern, ShineBorder } from "@/components/magicui/effects";
import ReportTile, { CATEGORY_STYLE, reportIcons } from "./ReportTile";
import useStoredValue, { parseArray } from "./useStoredValue";

const CATEGORY_ICONS = { Passes: IdCard, Gate: DoorOpen, Cargo: Scale, Finance: IndianRupee, Security: ShieldAlert, Masters: BookOpen };
const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";

// IST date and shift; rendered after hydration (the server has no clock).
const subscribeMinute = (cb) => {
  const id = setInterval(cb, 30000);
  return () => clearInterval(id);
};
const currentMinute = () => Math.floor(Date.now() / 60000);

function istNow(minute) {
  if (minute === null) return null;
  const date = new Date(minute * 60000);
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(date)
      .map((x) => [x.type, x.value]),
  );
  const hour = Number(p.hour);
  return {
    today: `${p.year}-${p.month}-${p.day}`,
    date: new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" }).format(date),
    shift: hour >= 7 && hour < 14 ? "Shift 1 · 7 am – 2 pm" : hour >= 14 && hour < 21 ? "Shift 2 · 2 pm – 9 pm" : "Shift 3 · 9 pm – 7 am",
  };
}

/** Newest record per report, from GET /reports/catalog?activity=1. */
function useCatalogActivity() {
  const [state, setState] = useState({ status: "loading", map: {} });
  useEffect(() => {
    const controller = new AbortController();
    fetchCatalog({ activity: 1 }, { signal: controller.signal })
      .then((list) => setState({ status: "ok", map: Object.fromEntries(list.map((r) => [r.slug, r.activity ?? null])) }))
      .catch(() => !controller.signal.aborted && setState({ status: "failed", map: {} }));
    return () => controller.abort();
  }, []);
  return (slug) => (state.status === "loading" ? undefined : state.status === "failed" ? false : slug in state.map ? state.map[slug] : false);
}

/**
 * Reports home, shared by every portal: pick a category tab, click a card.
 * The chosen tab is kept in the URL (?section=…).
 */
export default function ReportsHome({ title = "Reports", description, reportSlugs, basePath, portal = "Admin", portalHref }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const now = istNow(useSyncExternalStore(subscribeMinute, currentMinute, () => null));
  const activityFor = useCatalogActivity();

  const [starredRaw, storeStarred] = useStoredValue(STARRED_REPORTS_KEY);
  const [recentRaw] = useStoredValue(RECENT_REPORTS_KEY);

  const available = useMemo(() => {
    const allowed = new Set(reportSlugs || reports.map((r) => r.slug));
    return reports.filter((r) => allowed.has(r.slug));
  }, [reportSlugs]);
  const allowedSet = useMemo(() => new Set(available.map((r) => r.slug)), [available]);
  const starred = useMemo(() => parseArray(starredRaw).filter((s) => allowedSet.has(s)), [starredRaw, allowedSet]);
  const recent = useMemo(() => parseArray(recentRaw).filter((s) => allowedSet.has(s)), [recentRaw, allowedSet]);
  const categories = useMemo(() => REPORT_CATEGORIES.filter((c) => available.some((r) => r.category === c)), [available]);

  const requested = searchParams.get("section") || "all";
  const view = requested === "starred" || categories.includes(requested) ? requested : "all";
  const setView = (next) => {
    const qs = new URLSearchParams(searchParams.toString());
    if (next === "all") qs.delete("section");
    else qs.set("section", next);
    const query = qs.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const toggleStar = (slug) => storeStarred(JSON.stringify(starred.includes(slug) ? starred.filter((s) => s !== slug) : [...starred, slug]));

  const tile = (report, i) => (
    <ReportTile
      key={report.slug}
      report={report}
      basePath={basePath}
      index={i}
      starred={starred.includes(report.slug)}
      onToggleStar={toggleStar}
      activity={activityFor(report.slug)}
      today={now?.today}
    />
  );

  const tab = (id, label, Icon, count, activeClass, iconClass) => {
    const active = view === id;
    return (
      <button
        key={id}
        type="button"
        role="tab"
        aria-selected={active}
        onClick={() => setView(id)}
        className={cn(
          "relative inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-400/30 active:scale-95",
          active ? cn(activeClass, "shadow-md") : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200",
        )}
      >
        {active && <ShineBorder colors={["#ffffff", "#fde68a", "#ffffff"]} width={2} duration={6} />}
        <Icon className={cn("h-4 w-4", !active && iconClass)} />
        {label}
        {count !== undefined && (
          <span className={cn("rounded-full px-2 py-px text-xs font-bold tabular-nums", active ? "bg-white/25 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300")}>
            {count}
          </span>
        )}
      </button>
    );
  };

  const section = (c) => {
    const list = available.filter((r) => r.category === c);
    return (
      <section key={c} className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <span className={cn("h-5 w-1.5 rounded-full", CATEGORY_STYLE[c].dot)} aria-hidden />
          <h2 className="shrink-0 text-base font-bold text-slate-900 dark:text-white">{CATEGORY_INFO[c].title}</h2>
          <span className={cn("shrink-0 rounded-full px-2 py-px text-xs font-bold tabular-nums ring-1 ring-inset", CATEGORY_STYLE[c].icon)}>{list.length}</span>
          <span className="hidden truncate text-sm text-slate-500 md:inline">· {CATEGORY_INFO[c].blurb}</span>
        </div>
        <div className={GRID}>{list.map(tile)}</div>
      </section>
    );
  };

  return (
    <div className="flex min-w-0 flex-col gap-6 pb-8">
      {/* ---------- Header ---------- */}
      <header className="rp-enter relative -mx-2 flex flex-col gap-3 overflow-hidden rounded-3xl bg-[radial-gradient(700px_220px_at_0%_0%,rgba(59,130,246,0.08),transparent_70%),radial-gradient(600px_200px_at_100%_0%,rgba(249,115,22,0.08),transparent_70%)] px-2 py-2 sm:flex-row sm:items-end sm:justify-between">
        <DotPattern />
        <div className="relative">
          <p className="text-[13px] font-medium text-slate-500">
            {portalHref ? (
              <Link href={portalHref} className="text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
                {portal}
              </Link>
            ) : (
              portal
            )}{" "}
            / <span className="text-slate-700 dark:text-slate-300">{title}</span>
          </p>
          <h1 className="mt-1 text-[28px] font-extrabold tracking-tight text-[#0a1e4d] dark:text-white">{title}</h1>
          {description && <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-400">{description}</p>}
        </div>
        {now && (
          <div className="relative inline-flex items-center gap-3 self-start rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm sm:self-auto dark:border-slate-800 dark:bg-slate-900">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <div className="leading-tight">
              <p className="text-[13px] font-bold text-slate-900 dark:text-white">{now.date}</p>
              <p className="text-[12px] text-slate-500">{now.shift}</p>
            </div>
          </div>
        )}
      </header>

      {/* ---------- Recently opened ---------- */}
      {recent.length > 0 && (
        <div className="rp-enter flex flex-wrap items-center gap-2" style={{ "--rp-delay": "60ms" }}>
          <span className="mr-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-600 dark:text-slate-400">
            <History className="h-4 w-4" /> Recently opened:
          </span>
          {recent.map((slug) => {
            const r = getReport(slug);
            const Icon = reportIcons[slug] || IdCard;
            return (
              <Link
                key={slug}
                href={`${basePath}/${slug}`}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white pl-1.5 pr-3.5 text-[13px] font-semibold text-slate-800 shadow-sm transition hover:-translate-y-px hover:border-slate-300 hover:shadow dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <span className={cn("flex h-6 w-6 items-center justify-center rounded-full ring-1 ring-inset", CATEGORY_STYLE[r.category].icon)}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {r.title}
              </Link>
            );
          })}
        </div>
      )}

      {/* ---------- Category tabs ---------- */}
      <div role="tablist" aria-label="Report categories" className="rp-enter -mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ "--rp-delay": "100ms" }}>
        {tab("all", "All reports", LayoutGrid, available.length, "bg-[#0a1e4d] text-white border-[#0a1e4d]", "text-[#0a1e4d] dark:text-white")}
        {categories.map((c) => tab(c, CATEGORY_INFO[c].title, CATEGORY_ICONS[c], available.filter((r) => r.category === c).length, CATEGORY_STYLE[c].tab, CATEGORY_STYLE[c].link))}
        {tab("starred", "Favourites", Star, starred.length, "bg-amber-500 text-white border-amber-500", "text-amber-500")}
      </div>

      {/* ---------- Cards (keyed by tab so switching animates) ---------- */}
      <div key={view} className="flex flex-col gap-8">
        {view === "all" && categories.map(section)}
        {categories.includes(view) && (
          <>
            <p className="-mt-2 text-sm text-slate-600 dark:text-slate-400">{CATEGORY_INFO[view].blurb}</p>
            <div className={GRID}>{available.filter((r) => r.category === view).map(tile)}</div>
          </>
        )}
        {view === "starred" &&
          (starred.length ? (
            <div className={GRID}>{starred.map((s, i) => tile(getReport(s), i))}</div>
          ) : (
            <div className="rp-enter flex flex-col items-center gap-3 rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 px-6 py-14 text-center dark:border-amber-500/30 dark:bg-amber-500/5">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/15">
                <Star className="h-6 w-6" />
              </span>
              <p className="text-base font-bold text-slate-900 dark:text-white">No favourites yet</p>
              <p className="max-w-sm text-sm text-slate-600 dark:text-slate-400">Tap the ☆ on any report card to keep it here for quick access.</p>
              <button
                type="button"
                onClick={() => setView("all")}
                className="mt-1 inline-flex h-10 items-center rounded-full bg-[#0a1e4d] px-5 text-sm font-semibold text-white shadow-md transition hover:bg-[#1b3a8a] active:scale-95"
              >
                Browse all reports
              </button>
            </div>
          ))}
      </div>
    </div>
  );
}
