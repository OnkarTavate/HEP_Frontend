"use client";

import { CalendarSearch, FilterX, History, Infinity as InfinityIcon, SearchX } from "lucide-react";
import { prettyDateRangeLabel, shiftDays } from "@/components/cargo-analytics/format";

const DATE_KEYS = ["fromDate", "toDate", "range", "fromTime", "toTime"];

/** The latest `days` days that hold records, clipped to the first record. */
export function latestWindow(activity, days = 30) {
  if (!activity?.latest) return null;
  const from = shiftDays(activity.latest, -(days - 1));
  return { fromDate: activity.earliest && activity.earliest > from ? activity.earliest : from, toDate: activity.latest };
}

/**
 * Shown instead of KPIs, chart and table when nothing matches. It says why and
 * offers the next step: jump to where matching records exist, widen to all
 * time, or drop the non-date filters.
 */
export default function ReportEmptyState({ activity, applied, meta, onApply }) {
  const range = prettyDateRangeLabel(applied.fromDate?.slice(0, 10), applied.toDate?.slice(0, 10));
  const hasDates = !!(applied.fromDate || applied.toDate);
  const otherFilters = Object.keys(applied).filter((k) => !DATE_KEYS.includes(k) && applied[k]);
  const jump = latestWindow(activity);
  const onlyDates = Object.fromEntries(Object.entries(applied).filter(([k]) => DATE_KEYS.includes(k)));

  let title;
  let text;
  if (jump && hasDates) {
    title = `Nothing recorded in ${range}`;
    text = `Matching records run from ${prettyDateRangeLabel(activity.earliest, activity.earliest)} to ${prettyDateRangeLabel(activity.latest, activity.latest)}.`;
  } else if (otherFilters.length) {
    title = "No records match these filters";
    text = hasDates ? "Not in this period, and not at any other time either. Try removing a filter." : "Try removing a filter.";
  } else {
    title = hasDates ? `Nothing recorded in ${range}` : "This report has no records yet";
    text = hasDates ? "Try a wider period." : meta?.notice || "Records will appear here as soon as they are created.";
  }

  const btn =
    "inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold transition duration-200 active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-400/30";
  return (
    <section className="rp-enter flex flex-col items-center gap-5 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="relative">
        <span className="rp-pulse-ring absolute inset-0 rounded-full bg-orange-200/60 dark:bg-orange-500/20" />
        <span className="rp-bob relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-orange-50 to-amber-100 text-orange-600 ring-1 ring-orange-200 dark:from-orange-500/15 dark:to-amber-500/10 dark:text-orange-300 dark:ring-orange-500/30">
          {jump && hasDates ? <CalendarSearch className="h-7 w-7" /> : <SearchX className="h-7 w-7" />}
        </span>
      </div>
      <div className="max-w-md">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{text}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {jump && hasDates && (
          <button type="button" onClick={() => onApply({ ...applied, ...jump })} className={`${btn} bg-orange-500 text-white shadow-md shadow-orange-500/30 hover:-translate-y-0.5 hover:bg-orange-600`}>
            <History className="h-4 w-4" /> Show latest records · {prettyDateRangeLabel(jump.fromDate, jump.toDate)}
          </button>
        )}
        {hasDates && (jump || !otherFilters.length) && (
          <button type="button" onClick={() => onApply({ ...applied, fromDate: "", toDate: "" })} className={`${btn} border border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:border-orange-300 hover:text-orange-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200`}>
            <InfinityIcon className="h-4 w-4" /> All time
          </button>
        )}
        {otherFilters.length > 0 && (
          <button type="button" onClick={() => onApply(onlyDates)} className={`${btn} border border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:border-orange-300 hover:text-orange-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200`}>
            <FilterX className="h-4 w-4" /> Clear {otherFilters.length === 1 ? "the filter" : `${otherFilters.length} filters`}
          </button>
        )}
      </div>
    </section>
  );
}
