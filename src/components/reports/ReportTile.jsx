import {
  ArrowRight,
  BadgeIndianRupee,
  CalendarCheck,
  CarFront,
  ChartNoAxesCombined,
  ClipboardCheck,
  ClipboardList,
  ClockArrowUp,
  Container,
  Crown,
  FileWarning,
  IdCard,
  QrCode,
  Scale,
  Ship,
  Star,
  Users,
  Weight,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Spotlight, trackPointer } from "@/components/magicui/effects";

export const reportIcons = {
  "card-penalty-report": FileWarning,
  "registered-users": Users,
  "type-of-pass-issued": IdCard,
  "revenue-report": BadgeIndianRupee,
  "pass-approval-report": ClipboardCheck,
  "gate-wise-in-out-summary": ChartNoAxesCombined,
  "gate-lane-wise-in-out-summary": ClockArrowUp,
  "card-inventory-summary": QrCode,
  "all-pass-issuance-report": CalendarCheck,
  "shift-wise-approval-rejection": ClockArrowUp,
  "vehicle-master": CarFront,
  "bulk-pass-report": ClipboardList,
  "blacklisting-report": FileWarning,
  "material-movement-report": ClipboardCheck,
  "vvip-pass-report": Crown,
  "weighbridge-report": Scale,
  "weighbridge-summary": Weight,
  "container-movement-report": Container,
  "container-movement-summary": Ship,
};

/** One colour per category, used for tabs, icons, accents and links. */
export const CATEGORY_STYLE = {
  Passes: {
    icon: "bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20",
    hex: "#3b82f6",
    bar: "bg-blue-500",
    link: "text-blue-700 dark:text-blue-300",
    hover: "hover:border-blue-300 hover:shadow-blue-500/10 dark:hover:border-blue-500/40",
    tab: "bg-blue-600 text-white border-blue-600",
    dot: "bg-blue-500",
  },
  Gate: {
    icon: "bg-violet-50 text-violet-600 ring-violet-100 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/20",
    hex: "#8b5cf6",
    bar: "bg-violet-500",
    link: "text-violet-700 dark:text-violet-300",
    hover: "hover:border-violet-300 hover:shadow-violet-500/10 dark:hover:border-violet-500/40",
    tab: "bg-violet-600 text-white border-violet-600",
    dot: "bg-violet-500",
  },
  Cargo: {
    icon: "bg-cyan-50 text-cyan-700 ring-cyan-100 dark:bg-cyan-500/10 dark:text-cyan-300 dark:ring-cyan-500/20",
    hex: "#06b6d4",
    bar: "bg-cyan-500",
    link: "text-cyan-700 dark:text-cyan-300",
    hover: "hover:border-cyan-300 hover:shadow-cyan-500/10 dark:hover:border-cyan-500/40",
    tab: "bg-cyan-600 text-white border-cyan-600",
    dot: "bg-cyan-500",
  },
  Finance: {
    icon: "bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20",
    hex: "#10b981",
    bar: "bg-emerald-500",
    link: "text-emerald-700 dark:text-emerald-300",
    hover: "hover:border-emerald-300 hover:shadow-emerald-500/10 dark:hover:border-emerald-500/40",
    tab: "bg-emerald-600 text-white border-emerald-600",
    dot: "bg-emerald-500",
  },
  Security: {
    icon: "bg-rose-50 text-rose-600 ring-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20",
    hex: "#f43f5e",
    bar: "bg-rose-500",
    link: "text-rose-700 dark:text-rose-300",
    hover: "hover:border-rose-300 hover:shadow-rose-500/10 dark:hover:border-rose-500/40",
    tab: "bg-rose-600 text-white border-rose-600",
    dot: "bg-rose-500",
  },
  Masters: {
    icon: "bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
    hex: "#f59e0b",
    bar: "bg-amber-500",
    link: "text-amber-700 dark:text-amber-300",
    hover: "hover:border-amber-300 hover:shadow-amber-500/10 dark:hover:border-amber-500/40",
    tab: "bg-amber-500 text-white border-amber-500",
    dot: "bg-amber-500",
  },
};

const DAY_MS = 86400000;

/** Plain-words date of the newest record. */
function lastRecord(activity, today) {
  if (!activity) return "No records yet";
  const age = today ? Math.round((Date.parse(today) - Date.parse(activity.latest)) / DAY_MS) : 99;
  if (age <= 0) return "Updated today";
  if (age === 1) return "Updated yesterday";
  const sameYear = !today || activity.latest.slice(0, 4) === today.slice(0, 4);
  const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: "Asia/Kolkata" }).format(
    new Date(`${activity.latest}T00:00:00+05:30`),
  );
  return `Last record ${date}`;
}

/**
 * Report card. The whole card opens the report; the star saves it to
 * "Favourites". `activity`: undefined = loading, false = unknown (hidden).
 */
export default function ReportTile({ report, basePath, index = 0, starred = false, onToggleStar, activity, today }) {
  const Icon = reportIcons[report.slug] || IdCard;
  const style = CATEGORY_STYLE[report.category] || CATEGORY_STYLE.Passes;
  return (
    <article
      onPointerMove={trackPointer}
      className={cn(
        "rp-enter group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg has-[a:focus-visible]:ring-4 has-[a:focus-visible]:ring-orange-400/30 dark:border-slate-800 dark:bg-slate-900",
        style.hover,
      )}
      style={{ "--rp-delay": `${Math.min(index, 12) * 35}ms` }}
    >
      <Spotlight color={style.hex} />
      <span aria-hidden className={cn("absolute inset-x-0 top-0 h-1", style.bar)} />

      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform duration-200 group-hover:scale-105", style.icon)}>
          <Icon className="h-5 w-5" />
        </span>
        {onToggleStar && (
          <button
            type="button"
            onClick={() => onToggleStar(report.slug)}
            aria-pressed={starred}
            aria-label={starred ? `Remove ${report.title} from favourites` : `Add ${report.title} to favourites`}
            title={starred ? "Remove from favourites" : "Add to favourites"}
            className={cn(
              "relative z-10 -mr-1.5 -mt-1.5 flex h-9 w-9 items-center justify-center rounded-lg transition duration-200 hover:bg-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 active:scale-90 dark:hover:bg-amber-500/10",
              starred ? "text-amber-500" : "text-slate-300 hover:text-amber-500 dark:text-slate-600",
            )}
          >
            <Star key={starred ? "on" : "off"} className={cn("h-[18px] w-[18px]", starred && "rp-pop fill-current")} />
          </button>
        )}
      </div>

      <h3 className="mt-4 text-[15px] font-bold leading-snug">
        <Link href={`${basePath}/${report.slug}`} className="text-slate-900 after:absolute after:inset-0 after:content-[''] focus:outline-none dark:text-white">
          {report.title}
        </Link>
      </h3>
      <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-slate-600 dark:text-slate-400">{report.description}</p>

      <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-[12.5px]">
        {activity === undefined ? (
          <span className="h-3.5 w-24 animate-pulse rounded bg-slate-100 dark:bg-slate-800" aria-hidden />
        ) : activity === false ? (
          <span />
        ) : (
          <span className="text-slate-500 dark:text-slate-400">{lastRecord(activity, today)}</span>
        )}
        <span className={cn("inline-flex items-center gap-1 font-semibold", style.link)}>
          Open report <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </div>
    </article>
  );
}
