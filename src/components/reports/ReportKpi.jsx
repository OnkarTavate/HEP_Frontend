import { IndianRupee, Percent } from "lucide-react";
import { cn } from "@/lib/utils";
import CountUp from "./CountUp";

// Tone = what the number means (e.g. rejected → rose). It tints the card,
// label, icon and accent bar; the number itself stays in the text colour.
const TONES = {
  navy: { icon: "bg-[#0a1e4d]/[0.07] text-[#0a1e4d] dark:bg-white/10 dark:text-white", bar: "bg-[#0a1e4d] dark:bg-white/70", bg: "from-[#0a1e4d]/[0.05]", label: "text-[#0a1e4d]/70" },
  emerald: { icon: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300", bar: "bg-emerald-500", bg: "from-emerald-50", label: "text-emerald-700" },
  orange: { icon: "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300", bar: "bg-orange-500", bg: "from-orange-50", label: "text-orange-700" },
  rose: { icon: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300", bar: "bg-rose-500", bg: "from-rose-50", label: "text-rose-700" },
  sky: { icon: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300", bar: "bg-sky-500", bg: "from-sky-50", label: "text-sky-700" },
  slate: { icon: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300", bar: "bg-slate-400", bg: "from-slate-50", label: "text-slate-600" },
  teal: { icon: "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300", bar: "bg-teal-500", bg: "from-teal-50", label: "text-teal-700" },
};
const ICONS = { currency: IndianRupee, percent: Percent };

export default function ReportKpi({ kpi, loading, index = 0 }) {
  const tone = TONES[kpi.tone] || TONES.navy;
  // Only units get an icon (₹, %); a plain count needs none.
  const Icon = ICONS[kpi.format];
  return (
    <div
      className={cn("rp-enter relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white bg-gradient-to-br via-white to-white px-4 pb-4 pt-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900 dark:bg-none", tone.bg)}
      style={{ "--rp-delay": `${index * 50}ms` }}
    >
      <span className={cn("absolute inset-y-3 left-0 w-[3px] rounded-r-full", tone.bar)} aria-hidden />
      <div className="flex items-center justify-between gap-2">
        {loading ? (
          <span className="h-3 w-20 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
        ) : (
          <p className={cn("truncate text-[12px] font-semibold dark:text-slate-400", tone.label)}>{kpi.label}</p>
        )}
        {Icon ? (
          <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", tone.icon)}>
            <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
          </span>
        ) : (
          <span className="h-7" aria-hidden />
        )}
      </div>
      {loading ? (
        <div className="mt-2 h-7 w-24 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
      ) : (
        <p className="mt-1.5 truncate text-[26px] font-extrabold leading-8 tracking-tight text-slate-900 tabular-nums dark:text-white">
          <CountUp value={kpi.value} format={kpi.format} />
        </p>
      )}
    </div>
  );
}
