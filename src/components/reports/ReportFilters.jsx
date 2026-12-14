"use client";

import { useMemo, useState } from "react";
import { ChevronDown, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { DATE_PRESETS, SHIFTS, detectPreset, detectShift, presetRange } from "@/components/cargo-analytics/useQueryState";
import { prettyDateRangeLabel } from "@/components/cargo-analytics/format";
import { cn } from "@/lib/utils";
import { optionLabel } from "./reportFormat";

const field =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-400/10 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100";

const NO_FILTERS = [];
const optionsFor = (f, options) => (f.optionsKey ? options?.[f.optionsKey] : f.options) || [];
// A value that is not one of the options (e.g. a multi-status shortcut) still
// shows in the dropdown instead of silently reading "All".
const withCurrent = (list, value) =>
  !value || list.some((o) => (typeof o === "object" ? o.value : o) === value) ? list : [{ value, label: optionLabel(list, value) }, ...list];

function FilterField({ f, value, options, onChange }) {
  const id = `filter-${f.key}`;
  return (
    <label htmlFor={id} className="flex min-w-0 flex-col gap-1">
      <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{f.label}</span>
      {f.type === "select" ? (
        <select id={id} value={value || ""} onChange={(e) => onChange(e.target.value)} className={field}>
          <option value="">{f.placeholder || "All"}</option>
          {withCurrent(optionsFor(f, options), value).map((o) => {
            const v = typeof o === "object" ? o.value : o;
            return (
              <option key={v} value={v}>
                {typeof o === "object" ? o.label : o}
              </option>
            );
          })}
        </select>
      ) : (
        <input
          id={id}
          type={["date", "time", "datetime"].includes(f.type) ? (f.type === "datetime" ? "datetime-local" : f.type) : "text"}
          value={value || ""}
          placeholder={f.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={field}
          autoComplete="off"
        />
      )}
    </label>
  );
}

/**
 * Filter panel. Edits a local draft; "Apply" (or Enter) commits it to the URL.
 * Date presets and shift chips apply immediately. The parent remounts this
 * component (key) whenever the applied filters change, which resets the draft.
 */
export default function ReportFilters({ meta, applied, onApply, onReset }) {
  const filters = meta?.filters ?? NO_FILTERS;
  const [draft, setDraft] = useState(applied);
  const [showMore, setShowMore] = useState(
    () => !!(applied.fromTime || applied.toTime) || filters.some((f) => f.advanced && applied[f.key]),
  );
  const search = filters.find((f) => f.key === "search");
  const hasDates = filters.some((f) => f.key === "fromDate");
  const hasTimes = filters.some((f) => f.key === "fromTime");
  const primary = filters.filter((f) => !f.advanced && f.key !== "search" && f.key !== "fromDate" && f.key !== "toDate");
  const advanced = filters.filter((f) => f.advanced && f.key !== "fromTime" && f.key !== "toTime");
  const advancedActive = filters.filter((f) => f.advanced && applied[f.key]).length;

  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const submit = (e) => {
    e?.preventDefault();
    onApply(draft);
  };

  const preset = detectPreset(applied.fromDate, applied.toDate);
  const allTime = !applied.fromDate && !applied.toDate;
  const applyPreset = (key) => {
    if (key === "all") return onApply({ ...draft, fromDate: "", toDate: "", range: "all" });
    const r = presetRange(key);
    return onApply({ ...draft, fromDate: r.from, toDate: r.to, range: "" });
  };
  const shift = detectShift(applied.fromTime, applied.toTime);

  // Chips for every applied filter, each removable.
  const chips = useMemo(() => {
    const out = [];
    if (applied.fromDate || applied.toDate) {
      out.push({ keys: ["fromDate", "toDate"], label: "Dates", value: prettyDateRangeLabel(applied.fromDate, applied.toDate) });
    }
    if (applied.fromTime || applied.toTime) {
      out.push({ keys: ["fromTime", "toTime"], label: "Time", value: `${applied.fromTime || "00:00"}–${applied.toTime || "23:59"}` });
    }
    filters.forEach((f) => {
      if (["fromDate", "toDate", "fromTime", "toTime"].includes(f.key) || !applied[f.key]) return;
      out.push({ keys: [f.key], label: f.label, value: optionLabel(optionsFor(f, meta?.options), applied[f.key]) });
    });
    return out;
  }, [applied, filters, meta?.options]);

  const removeChip = (keys) => {
    const next = { ...applied };
    keys.forEach((k) => {
      next[k] = "";
    });
    if (keys.includes("fromDate")) next.range = "all";
    onApply(next);
  };

  const changedKeys = new Set([...Object.keys(draft), ...Object.keys(applied)]);
  const dirty = [...changedKeys].some((k) => k !== "range" && (draft[k] || "") !== (applied[k] || ""));

  return (
    <form onSubmit={submit} className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 pl-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-orange-400 via-amber-400 to-sky-400" />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        {search && (
          <label htmlFor="filter-search" className="relative min-w-0 flex-1">
            <span className="sr-only">{search.label}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="filter-search"
              type="search"
              value={draft.search || ""}
              onChange={(e) => set("search", e.target.value)}
              placeholder={search.placeholder || "Search…"}
              className={cn(field, "pl-9")}
              autoComplete="off"
            />
          </label>
        )}
        {hasDates && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Date range presets">
            {DATE_PRESETS.filter((p) => p.key !== "custom").map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => applyPreset(p.key)}
                aria-pressed={!allTime && preset === p.key}
                className={cn(
                  "h-9 rounded-full border px-3 text-xs font-bold transition",
                  !allTime && preset === p.key
                    ? "border-[#0a1e4d] bg-[#0a1e4d] text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
                )}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => applyPreset("all")}
              aria-pressed={allTime}
              className={cn(
                "h-9 rounded-full border px-3 text-xs font-bold transition",
                allTime ? "border-[#0a1e4d] bg-[#0a1e4d] text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
              )}
            >
              All time
            </button>
          </div>
        )}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        {hasDates && (
          <>
            <FilterField f={{ key: "fromDate", label: "From date", type: "date" }} value={draft.fromDate?.slice(0, 10)} onChange={(v) => set("fromDate", v)} />
            <FilterField f={{ key: "toDate", label: "To date", type: "date" }} value={draft.toDate?.slice(0, 10)} onChange={(v) => set("toDate", v)} />
          </>
        )}
        {primary.map((f) => (
          <FilterField key={f.key} f={f} value={draft[f.key]} options={meta?.options} onChange={(v) => set(f.key, v)} />
        ))}
      </div>

      {showMore && (hasTimes || advanced.length > 0) && (
        <div className="rp-enter mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          {hasTimes && (
            <div className="mb-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Shift">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">Shift</span>
              {SHIFTS.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => onApply({ ...draft, fromTime: s.fromTime, toTime: s.toTime })}
                  aria-pressed={shift === s.key}
                  className={cn(
                    "h-8 rounded-full border px-3 text-xs font-bold transition",
                    shift === s.key ? "border-orange-500 bg-orange-500 text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
            {hasTimes && (
              <>
                <FilterField f={{ key: "fromTime", label: "From time", type: "time" }} value={draft.fromTime} onChange={(v) => set("fromTime", v)} />
                <FilterField f={{ key: "toTime", label: "To time", type: "time" }} value={draft.toTime} onChange={(v) => set("toTime", v)} />
              </>
            )}
            {advanced.map((f) => (
              <FilterField key={f.key} f={f} value={draft[f.key]} options={meta?.options} onChange={(v) => set(f.key, v)} />
            ))}
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className={cn(
            "relative h-9 rounded-xl px-5 text-sm font-bold text-white shadow-sm transition-all duration-300 active:scale-95",
            dirty ? "bg-orange-500 shadow-orange-500/40 ring-4 ring-orange-500/15 hover:bg-orange-600" : "bg-[#0a1e4d] hover:bg-[#1b3a8a]",
          )}
        >
          {dirty && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-300 ring-2 ring-white dark:ring-slate-900" aria-hidden />}
          {dirty ? "Apply changes" : "Apply filters"}
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
        {(hasTimes || advanced.length > 0) && (
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            aria-expanded={showMore}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-orange-600 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-500/10"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {showMore ? "Fewer filters" : `More filters${advancedActive ? ` (${advancedActive})` : ""}`}
            <ChevronDown className={cn("h-3.5 w-3.5 transition", showMore && "rotate-180")} />
          </button>
        )}
        {chips.length > 0 && <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block dark:bg-slate-700" />}
        {chips.map((c) => (
          <span
            key={c.keys.join()}
            className="rp-enter inline-flex max-w-[260px] items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <span className="truncate">
              <span className="text-slate-500">{c.label}:</span> {c.value}
            </span>
            <button
              type="button"
              onClick={() => removeChip(c.keys)}
              aria-label={`Remove ${c.label} filter`}
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
    </form>
  );
}
