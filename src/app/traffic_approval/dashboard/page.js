"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "sonner";

import {
  FileText,
  CheckCircle2,
  Building2,
  ShieldBan,
  Users,
  UserCircle,
  Car,
  ClipboardList,
  ClipboardCheck,
  Clock,
  Activity,
  BarChart3,
  AlertTriangle,
  RefreshCw,
  ChevronRight,
  Timer,
  CircleDollarSign,
  Ban,
  Sparkles,
  ArrowUpRight,
  CalendarDays,
  Wallet,
  PackageCheck,
  Truck,
  HelpCircle,
  XCircle,
  RotateCcw,
  Layers,
  TrendingUp,
  Calculator,
  Target,
  Globe,
  CheckCircle,
  Zap,
  ShieldOff,
  Search,
  X,
  ExternalLink,
  Receipt,
  Download,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  FileSpreadsheet,
  CreditCard,
  BadgeCheck,
  ShieldCheck,
  LayoutGrid,
  Wand2,
} from "lucide-react";
import {
  QueueHeroCard,
  ApplicationsTrendChart,
  StatusSplitCard,
  CompositionCard,
  BlacklistByTypeCard,
  TopCompaniesCard,
} from "@/components/dashboard/TrafficInsights";
import ModernDashboard from "./_components/ModernDashboard";
import InteractiveDots from "@/components/dashboard/InteractiveDots";

// ── Dashboard view preference (Classic ↔ Modern), remembered per browser ──
const VIEW_KEY = "traffic_dashboard_view";
const VIEW_EVENT = "traffic-dashboard-view";
const subscribeView = (cb) => {
  window.addEventListener("storage", cb);
  window.addEventListener(VIEW_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(VIEW_EVENT, cb);
  };
};
const readView = () => {
  try {
    return localStorage.getItem(VIEW_KEY) === "modern" ? "modern" : "classic";
  } catch {
    return "classic";
  }
};
const saveView = (v) => {
  try {
    localStorage.setItem(VIEW_KEY, v);
  } catch {
    /* storage unavailable — the switch still applies for this render */
  }
  window.dispatchEvent(new Event(VIEW_EVENT));
};
const VIEW_OPTIONS = [
  { key: "classic", label: "Classic", icon: LayoutGrid },
  { key: "modern", label: "Modern", icon: Wand2 },
];

function ViewSwitch({ view, onChange }) {
  return (
    <div
      role="radiogroup"
      aria-label="Dashboard design"
      className="relative grid grid-cols-2 rounded-xl bg-white/10 p-1 ring-1 ring-inset ring-white/15 backdrop-blur"
    >
      <span
        aria-hidden
        className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)] transition-transform duration-300 ease-out ${view === "modern" ? "translate-x-full" : "translate-x-0"}`}
      />
      {VIEW_OPTIONS.map(({ key, label, icon: Icon }) => {
        const active = view === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(key)}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-extrabold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 ${active ? "text-[#0a1e4d]" : "text-white/75 hover:text-white"}`}
          >
            <Icon className={`h-3.5 w-3.5 ${active && key === "modern" ? "text-orange-500" : ""}`} strokeWidth={2.4} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

const ADMIN_API =
  process.env.NEXT_PUBLIC_ADMIN_API || "http://localhost:5005/api";
const AGENT_API =
  process.env.NEXT_PUBLIC_AGENT_API || "http://localhost:5001/api";

const getAuthHeaders = () => {
  let token =
    typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  if (!token) return {};
  token = token.replace(/^["']|["']$/g, "");
  return { Authorization: `Bearer ${token}` };
};

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const fmtNum = (v) => num(v).toLocaleString("en-IN");
const fmtMoney = (v) =>
  "₹" + num(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const fmtDate = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  return isNaN(dt.getTime())
    ? "—"
    : dt.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
};
const fmtDateTime = () =>
  new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const calcAvgApprovalTime = (list = []) => {
  const diffs = list
    .filter(
      (p) =>
        p.status === "PROCESSED" ||
        p.status === "processed" ||
        p.status === "APPROVED" ||
        p.status === "COMPLETED",
    )
    .map((p) => {
      const c = p.createdAt ? new Date(p.createdAt).getTime() : null;
      const u = p.updatedAt ? new Date(p.updatedAt).getTime() : null;
      if (!c || !u || u <= c) return null;
      return (u - c) / 60000;
    })
    .filter(Boolean);
  if (!diffs.length) return null;
  return diffs.reduce((s, d) => s + d, 0) / diffs.length;
};
const fmtDuration = (mins) => {
  if (mins == null) return "—";
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

// ── Restrained palette ───────────────────────────────────────────────────────
// Brand navy + four semantic families. The many legacy tone names used across
// this page collapse onto these, so the dashboard reads as one system instead
// of a rainbow: navy = neutral/info, emerald = positive, sky = movement,
// amber = pending/attention, rose = negative/enforcement.
const PALETTE = {
  navy: {
    bar: "bg-[#1e3a8a]",
    tile: "bg-[#0a1e4d]/[0.06] text-[#1e3a8a] ring-[#1e3a8a]/10",
    icon: "text-[#1e3a8a]",
    soft: "bg-[#0a1e4d]/[0.04]",
    rowHover: "hover:bg-[#0a1e4d]/[0.04]",
    dot: "bg-[#1e3a8a]",
  },
  emerald: {
    bar: "bg-emerald-500",
    tile: "bg-emerald-50 text-emerald-600 ring-emerald-600/10",
    icon: "text-emerald-600",
    soft: "bg-emerald-50/80",
    rowHover: "hover:bg-emerald-50/80",
    dot: "bg-emerald-500",
  },
  sky: {
    bar: "bg-sky-500",
    tile: "bg-sky-50 text-sky-600 ring-sky-600/10",
    icon: "text-sky-600",
    soft: "bg-sky-50/80",
    rowHover: "hover:bg-sky-50/80",
    dot: "bg-sky-500",
  },
  amber: {
    bar: "bg-amber-500",
    tile: "bg-amber-50 text-amber-600 ring-amber-600/10",
    icon: "text-amber-600",
    soft: "bg-amber-50/80",
    rowHover: "hover:bg-amber-50/80",
    dot: "bg-amber-500",
  },
  rose: {
    bar: "bg-rose-500",
    tile: "bg-rose-50 text-rose-600 ring-rose-600/10",
    icon: "text-rose-600",
    soft: "bg-rose-50/80",
    rowHover: "hover:bg-rose-50/80",
    dot: "bg-rose-500",
  },
};
const TONE_FAMILY = {
  navy: "navy", blue: "navy", indigo: "navy", violet: "navy", slate: "navy",
  emerald: "emerald", teal: "emerald",
  sky: "sky", cyan: "sky",
  amber: "amber", orange: "amber",
  rose: "rose", red: "rose",
};
const toneOf = (name) => PALETTE[TONE_FAMILY[name] || "navy"];

// Shared surface for every card on the page.
const CARD =
  "rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-14px_rgba(15,23,42,0.14)]";
const CARD_HOVER =
  "hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_1px_2px_rgba(15,23,42,0.05),0_14px_32px_-14px_rgba(15,23,42,0.22)]";
const BL_STATUS_TONE = {
  BLACKLISTED: "bg-rose-50 text-rose-700 border-rose-200",
  PENDING_BLACKLIST: "bg-amber-50 text-amber-700 border-amber-200",
  UNBLACKLIST_REQUESTED: "bg-blue-50 text-blue-700 border-blue-200",
  UNBLACKLISTED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-slate-100 text-slate-600 border-slate-200",
};
const PASS_STATUS_TONE = {
  SUBMITTED: "bg-blue-50 text-blue-700 border-blue-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  IN_REVIEW: "bg-violet-50 text-violet-700 border-violet-200",
  RESUBMITTED: "bg-sky-50 text-sky-700 border-sky-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  PROCESSED: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

function SkeletonRows() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3 animate-pulse">
          <div className="h-8 w-8 rounded-lg bg-slate-200 shrink-0" />
          <div className="flex-1 space-y-1">
            <div className="h-3 bg-slate-200 rounded w-3/4" />
            <div className="h-2.5 bg-slate-100 rounded w-1/2" />
          </div>
          <div className="h-5 w-14 bg-slate-200 rounded" />
        </div>
      ))}
    </div>
  );
}

function EmptyRow({ label }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 gap-2 text-center">
      <CheckCircle2 className="h-8 w-8 text-emerald-300" />
      <p className="text-xs font-semibold text-slate-400">{label}</p>
    </div>
  );
}

function SectionDivider({ label, icon: Icon }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3 pt-3 sm:pt-4 pb-1">
      {Icon && (
        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0a1e4d] text-white shrink-0">
          <Icon className="h-3.5 w-3.5" />
        </span>
      )}
      <span className="min-w-0 text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-[0.12em] sm:tracking-[0.16em] leading-snug text-slate-500">
        {label}
      </span>
      <div className="flex-1 min-w-4 h-px bg-slate-200" />
    </div>
  );
}

// Legacy tone names used throughout the page → premium gradient themes
// (same KPI_THEME recipe as the executive summary cards).
const TONE_TO_THEME = {
  navy: "blue",
  blue: "indigo",
  indigo: "indigo",
  violet: "indigo",
  slate: "indigo",
  emerald: "emerald",
  teal: "green",
  green: "green",
  sky: "cyan",
  cyan: "cyan",
  amber: "amber",
  orange: "amber",
  red: "red",
  rose: "crimson",
};
const themeOf = (tone) => KPI_THEME[TONE_TO_THEME[tone] || "indigo"] || KPI_THEME.indigo;

function Panel({
  title,
  subtitle,
  action,
  actionHref = "#",
  icon: Icon,
  tone = "navy",
  children,
  className = "",
}) {
  const th = themeOf(tone);
  return (
    <section className={`relative overflow-hidden ${CARD} flex flex-col ${className}`}>
      <div className="relative isolate flex items-center justify-between gap-2 overflow-hidden bg-[#070f2b] px-4 py-3.5 sm:px-5 sm:py-4">
        <span aria-hidden className={`pointer-events-none absolute -left-10 -top-16 -z-10 h-40 w-56 rounded-full ${th.auroraA} blur-3xl`} />
        <span aria-hidden className={`pointer-events-none absolute -right-10 -bottom-16 -z-10 h-36 w-48 rounded-full ${th.auroraB} blur-3xl`} />
        <InteractiveDots spacing={16} influence={90} strength={26} />
        <span className={`absolute inset-x-0 bottom-0 h-px bg-gradient-to-r ${th.bar} opacity-60`} />
        <div className="relative flex items-center gap-3 min-w-0">
          {Icon && (
            <span className={`relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${th.card} text-white shadow-lg ring-1 ring-inset ring-white/20 shrink-0`}>
              <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
              <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="text-[13.5px] sm:text-sm font-extrabold text-white leading-tight line-clamp-2 sm:line-clamp-1">{title}</h3>
            {subtitle && <p className="text-[11px] text-white/60 font-medium leading-snug mt-0.5 line-clamp-2 sm:line-clamp-1">{subtitle}</p>}
          </div>
        </div>
        {action && (
          <Link
            href={actionHref}
            className="relative text-[11px] font-bold text-white flex items-center gap-0.5 shrink-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1.5 shadow-md shadow-orange-500/30 ring-1 ring-inset ring-white/25 transition-transform hover:-translate-y-0.5 group/link"
          >
            {action}
            <ChevronRight className="h-3 w-3 group-hover/link:translate-x-0.5 transition-transform" />
          </Link>
        )}
      </div>
      <div className="px-3.5 pt-3.5 pb-4 sm:px-5 sm:pt-4 sm:pb-5 flex-1 min-w-0">{children}</div>
    </section>
  );
}

/** Compact gradient stat tile — the "small card" version of KpiCard. */
function MiniStat({
  label,
  value,
  rawValue,
  tone = "blue",
  money = false,
  loading = false,
  icon: Icon,
  href,
  sub,
}) {
  const th = themeOf(tone);
  const Wrapper = href ? Link : "div";
  const wp = href ? { href } : {};
  const displayVal = rawValue != null ? rawValue : money ? fmtMoney(value) : fmtNum(value);
  const valLen = String(displayVal).length;
  const valFontCls = valLen > 10 ? "text-base sm:text-lg" : valLen > 7 ? "text-lg sm:text-xl" : "text-xl sm:text-2xl";
  return (
    <Wrapper
      {...wp}
      className={`group/ms relative block min-w-0 isolate overflow-hidden rounded-xl bg-[#070f2b] ${th.card} px-3 py-2.5 sm:px-3.5 sm:py-3 text-white shadow-lg ring-1 ring-inset ring-white/15 transition-all duration-200 ${href ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-xl" : ""}`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
      <div className={`pointer-events-none absolute -left-8 -top-10 -z-10 h-28 w-28 rounded-full ${th.auroraA} blur-2xl`} />
      <div className={`pointer-events-none absolute -right-8 -bottom-10 -z-10 h-24 w-24 rounded-full ${th.auroraB} blur-2xl`} />
      <InteractiveDots spacing={13} size={0.9} influence={70} strength={18} glow={false} />
      {Icon && (
        <div className="pointer-events-none absolute -right-1 -bottom-1 opacity-[0.09] group-hover/ms:opacity-[0.14] transition-opacity">
          <Icon className="h-12 w-12 text-white" strokeWidth={1.3} />
        </div>
      )}
      <div className="relative flex items-start justify-between gap-1.5">
        <p className={`min-w-0 text-[10px] font-bold uppercase tracking-wide sm:tracking-wider ${th.label} leading-tight pr-1 [overflow-wrap:anywhere]`}>{label}</p>
        {Icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20 shadow-inner shrink-0">
            <Icon className={`h-3.5 w-3.5 ${th.icon}`} strokeWidth={2.2} />
          </span>
        )}
      </div>
      {loading ? (
        <div className="relative h-6 w-16 mt-2 rounded bg-white/20 animate-pulse" />
      ) : (
        <p className={`relative ${valFontCls} font-black text-white mt-1.5 leading-none tracking-tight drop-shadow-sm break-all`}>
          {displayVal}
        </p>
      )}
      {sub && !loading && <p className={`relative text-[10px] ${th.sub} font-semibold mt-1 leading-tight`}>{sub}</p>}
      {href && (
        <ArrowUpRight className="absolute bottom-2.5 right-2.5 h-3.5 w-3.5 text-white/70 opacity-0 group-hover/ms:opacity-100 transition-opacity" />
      )}
    </Wrapper>
  );
}

function IconStatRow({
  label,
  value,
  icon: Icon,
  tone = "blue",
  money = false,
  loading = false,
  href,
}) {
  const th = themeOf(tone);
  const t = toneOf(tone);
  const Wrapper = href ? Link : "div";
  const wp = href ? { href } : {};
  return (
    <Wrapper
      {...wp}
      className={`group/row relative flex items-center justify-between gap-3 -mx-2 rounded-xl px-3 py-2.5 transition-colors duration-150 ${href ? `${t.rowHover} cursor-pointer` : ""}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${th.card} text-white shadow-md ring-1 ring-inset ring-white/20 shrink-0`}>
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </span>
        <span className="text-xs font-semibold text-slate-600 truncate">{label}</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {loading ? (
          <div className="h-5 w-12 rounded bg-slate-200 animate-pulse" />
        ) : (
          <span className="text-base font-extrabold tabular-nums text-[#0a1e4d]">
            {money ? fmtMoney(value) : fmtNum(value)}
          </span>
        )}
        {href && (
          <ChevronRight className="h-3.5 w-3.5 text-slate-400 opacity-0 -translate-x-1 group-hover/row:opacity-100 group-hover/row:translate-x-0 transition-all duration-150" />
        )}
      </div>
    </Wrapper>
  );
}

const sharePct = (part, whole) => (Number(whole) > 0 ? (Number(part || 0) / Number(whole)) * 100 : 0);

const KPI_THEME = {
  indigo: {
    auroraA: "bg-indigo-600/60",
    auroraB: "bg-violet-500/35",
    card: "from-[#1e3a8a] via-[#3730a3] to-[#4c1d95] shadow-indigo-900/40 hover:shadow-indigo-700/50",
    glowA: "bg-blue-400/20",
    glowB: "bg-violet-500/20",
    icon: "text-blue-200",
    label: "text-blue-200/80",
    sub: "text-blue-200/70",
    note: "text-blue-200/50",
    bar: "from-blue-300 via-indigo-300 to-violet-300",
  },
  blue: {
    auroraA: "bg-blue-600/60",
    auroraB: "bg-sky-400/30",
    card: "from-[#0c4a6e] via-[#1d4ed8] to-[#3730a3] shadow-blue-900/40 hover:shadow-blue-700/50",
    glowA: "bg-sky-400/20",
    glowB: "bg-indigo-500/20",
    icon: "text-sky-200",
    label: "text-sky-200/80",
    sub: "text-sky-200/70",
    note: "text-sky-200/50",
    bar: "from-sky-300 via-blue-300 to-indigo-300",
  },
  cyan: {
    auroraA: "bg-cyan-500/45",
    auroraB: "bg-blue-600/40",
    card: "from-[#164e63] via-[#0e7490] to-[#0369a1] shadow-cyan-900/40 hover:shadow-cyan-700/50",
    glowA: "bg-cyan-300/20",
    glowB: "bg-sky-500/20",
    icon: "text-cyan-200",
    label: "text-cyan-200/80",
    sub: "text-cyan-200/70",
    note: "text-cyan-200/50",
    bar: "from-cyan-300 via-sky-300 to-blue-300",
  },
  emerald: {
    auroraA: "bg-emerald-500/45",
    auroraB: "bg-cyan-500/30",
    card: "from-[#064e3b] via-[#0f766e] to-[#0e7490] shadow-emerald-900/40 hover:shadow-emerald-600/50",
    glowA: "bg-emerald-400/20",
    glowB: "bg-cyan-500/20",
    icon: "text-emerald-200",
    label: "text-emerald-200/80",
    sub: "text-emerald-200/70",
    note: "text-emerald-200/50",
    bar: "from-emerald-300 via-teal-300 to-cyan-300",
  },
  green: {
    auroraA: "bg-green-500/45",
    auroraB: "bg-lime-400/25",
    card: "from-[#14532d] via-[#15803d] to-[#0f766e] shadow-green-900/40 hover:shadow-green-600/50",
    glowA: "bg-lime-300/20",
    glowB: "bg-emerald-500/20",
    icon: "text-lime-200",
    label: "text-lime-200/80",
    sub: "text-green-100/70",
    note: "text-green-100/50",
    bar: "from-lime-300 via-green-300 to-emerald-300",
  },
  amber: {
    auroraA: "bg-orange-500/55",
    auroraB: "bg-amber-400/30",
    card: "from-[#92400e] via-[#c2410c] to-[#b91c1c] shadow-orange-900/40 hover:shadow-orange-600/50",
    glowA: "bg-amber-400/20",
    glowB: "bg-red-600/25",
    icon: "text-amber-200",
    label: "text-amber-200/80",
    sub: "text-orange-200/70",
    note: "text-orange-200/50",
    bar: "from-amber-300 via-orange-300 to-red-300",
  },
  red: {
    auroraA: "bg-red-600/55",
    auroraB: "bg-orange-500/30",
    card: "from-[#7f1d1d] via-[#b91c1c] to-[#9f1239] shadow-red-900/40 hover:shadow-red-600/50",
    glowA: "bg-red-400/20",
    glowB: "bg-rose-600/25",
    icon: "text-red-200",
    label: "text-red-200/80",
    sub: "text-red-200/70",
    note: "text-red-200/50",
    bar: "from-red-300 via-rose-300 to-pink-300",
  },
  crimson: {
    auroraA: "bg-rose-600/55",
    auroraB: "bg-fuchsia-600/35",
    card: "from-[#4c0519] via-[#881337] to-[#be123c] shadow-rose-950/40 hover:shadow-rose-700/50",
    glowA: "bg-rose-400/20",
    glowB: "bg-fuchsia-700/20",
    icon: "text-rose-200",
    label: "text-rose-200/80",
    sub: "text-rose-200/70",
    note: "text-rose-200/50",
    bar: "from-rose-300 via-pink-300 to-fuchsia-300",
  },
};

/**
 * Executive summary card in the Pass Clearance & Approvals style.
 *  badge     — small pill top-right (e.g. "Authorized"); `urgent` makes it white + pulsing
 *  subtitle  — one line under the number
 *  progress  — { value: 0–100, label } renders the thin bar + caption; omit for none
 */
function KpiCard({
  title,
  value,
  icon: Icon,
  theme = "indigo",
  badge,
  urgent = false,
  subtitle,
  progress,
  href,
  loading,
  isMoney = false,
}) {
  const t = KPI_THEME[theme] || KPI_THEME.indigo;
  const Wrapper = href ? Link : "div";
  const wp = href ? { href } : {};
  const pctVal = progress ? Math.max(0, Math.min(100, Math.round(progress.value || 0))) : 0;
  const display = isMoney ? fmtMoney(value) : fmtNum(value);
  const numCls = String(display).length > 9 ? "text-[24px] sm:text-[28px]" : String(display).length > 6 ? "text-[28px] sm:text-[32px]" : "text-[32px] sm:text-4xl";

  return (
    <Wrapper
      {...wp}
      className={`group relative isolate overflow-hidden rounded-2xl bg-[#070f2b] ${t.card} p-4 sm:p-5 text-white shadow-xl ring-1 ring-inset ring-white/15 min-h-[148px] sm:min-h-[156px] flex flex-col justify-between transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${href ? "cursor-pointer hover:-translate-y-1.5 hover:shadow-2xl" : ""}`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
      <div className={`pointer-events-none absolute -left-12 -top-16 -z-10 h-48 w-48 rounded-full ${t.auroraA} blur-3xl`} />
      <div className={`pointer-events-none absolute -right-10 -bottom-14 -z-10 h-40 w-40 rounded-full ${t.auroraB} blur-3xl`} />
      <InteractiveDots spacing={16} influence={100} strength={30} />
      <div className="pointer-events-none absolute right-3 bottom-3 opacity-[0.08] group-hover:opacity-[0.13] transition-opacity duration-300">
        <Icon className="h-20 w-20 text-white" strokeWidth={1.2} />
      </div>

      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 shadow-inner shrink-0">
            <Icon className={`h-4 w-4 ${t.icon}`} strokeWidth={2.2} />
          </span>
          <span className={`text-[11px] font-bold uppercase tracking-widest ${t.label} leading-tight truncate`}>{title}</span>
        </div>
        {badge &&
          (urgent ? (
            <span className="flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white text-orange-600 shadow-md animate-pulse shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500 inline-block" />
              {badge}
            </span>
          ) : (
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white/10 text-white/85 border border-white/15 shrink-0">
              {badge}
            </span>
          ))}
      </div>

      <div className="relative mt-3">
        {loading ? (
          <div className="h-9 w-20 rounded-lg bg-white/20 animate-pulse" />
        ) : (
          <p className={`${numCls} font-black text-white tracking-tight leading-none drop-shadow-md`}>{display}</p>
        )}
        {subtitle && (
          <p className={`text-[11px] font-semibold ${t.sub} mt-1.5 leading-snug`}>{loading ? "\u00a0" : subtitle}</p>
        )}
      </div>

      <div className="relative mt-4">
        <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${t.bar} transition-all duration-700`}
            style={{ width: loading ? "0%" : progress ? `${pctVal}%` : "100%" }}
          />
        </div>
        {progress?.label && (
          <p className={`text-[10px] ${t.note} mt-1 tabular-nums`}>{loading ? "\u00a0" : `${pctVal}% ${progress.label}`}</p>
        )}
      </div>
    </Wrapper>
  );
}

const EMPTY = {
  pass: { pending: 0, processed: 0, total: 0, rejected: 0, reverted: 0 },
  passMine: 0,
  pendingQueue: { persons: 0, vehicles: 0, companies: 0, list: [], counted: 0 },
  processedQueue: { persons: 0, vehicles: 0, counted: 0, list: [] },
  allPassesQueue: { persons: 0, vehicles: 0, list: [], counted: 0 },
  rawAllPasses: [],
  company: { total: 0, approved: 0, rejected: 0, pending: 0 },
  profileUpdates: 0,
  bulk: { total: 0, pending: 0, approved: 0, rejected: 0 },
  bl: {
    active_blacklisted: 0,
    pending_blacklist: 0,
    pending_unblacklist: 0,
    total_unblacklisted: 0,
    total: 0,
  },
  blType: { COMPANY: 0, PERSON: 0, DRIVER: 0, VEHICLE: 0 },
  blRecent: [],
  blPending: [],
  overstay: {
    pending: 0,
    paid: 0,
    exceptions: 0,
    pendingAmount: 0,
    paidAmount: 0,
    total: 0,
    todayPaid: 0,
    monthPaid: 0,
    rawCharges: [],
  },
  hepRevenue: {
    total: 0,
    accountTotal: 0,
    ecashTotal: 0,
    todayTotal: 0,
    monthTotal: 0,
    processedTotal: 0,
    pendingTotal: 0,
    totalPersons: 0,
    totalVehicles: 0,
    topCompanies: [],
    companyList: [],
  },
  portActivity: { today: 0, week: 0, month: 0 },
  avgApprovalMins: null,
  dailyTrend: [],
};


export default function TrafficManagerDashboard() {
  const router = useRouter();
  const [data, setData] = useState(EMPTY);
  // Last committed dashboard state, readable from inside fetchAll without
  // adding `data` to its dependency list.
  const prevDataRef = useRef(EMPTY);
  useEffect(() => {
    prevDataRef.current = data;
  }, [data]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  // True while the slow/static group (blacklist, overstay, bulk, companies)
  // is still loading after the pass stats have already been painted.
  const [slowLoading, setSlowLoading] = useState(false);
  // True while the "processed by me" count is still in flight.
  const [mineLoading, setMineLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [showCustom, setShowCustom] = useState(false);
  const [shiftFilter, setShiftFilter] = useState("all");
  const [selectedLedgerCompany, setSelectedLedgerCompany] = useState(null);
  const [showFullLedgerModal, setShowFullLedgerModal] = useState(false);
  const [ledgerSearchQuery, setLedgerSearchQuery] = useState("");
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState("ALL");
  const [ledgerModeFilter, setLedgerModeFilter] = useState("ALL");
  const [allCompaniesSearch, setAllCompaniesSearch] = useState("");
  const [ledgerActiveTab, setLedgerActiveTab] = useState("transactions");
  const [expandedPassId, setExpandedPassId] = useState(null);
  const [copiedRef, setCopiedRef] = useState(null);
  const view = useSyncExternalStore(subscribeView, readView, () => "classic");
  const switchView = useCallback((v) => {
    saveView(v);
    toast.success(v === "modern" ? "Modern view" : "Classic view", {
      description: "Your dashboard design preference is saved on this device.",
      duration: 1800,
    });
  }, []);


  const copyToClipboard = useCallback((text) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedRef(text);
      setTimeout(() => setCopiedRef(null), 2000);
      toast.success(`Copied: ${text}`);
    }
  }, []);

  const exportLedgerCSV = useCallback((company) => {
    if (!company || !company.passes?.length) {
      toast.info("No transaction records found for this company");
      return;
    }
    const headers = [
      "Sl No",
      "Pass Reference",
      "Status",
      "Payment Mode",
      "Total Amount (INR)",
      "Person Fees (INR)",
      "Vehicle Fees (INR)",
      "Persons Count",
      "Vehicles Count",
      "Applicant Name",
      "Applicant Email",
      "Submitted Date",
      "Purpose",
      "Harbor Zone",
    ];
    const rows = company.passes.map((p, idx) => [
      idx + 1,
      `"${p.referenceNo || ""}"`,
      `"${p.status || ""}"`,
      `"${p.paymentMode || ""}"`,
      p.amount || 0,
      p.personFee || 0,
      p.vehicleFee || 0,
      p.personsCount || 0,
      p.vehiclesCount || 0,
      `"${(p.applicantName || "").replace(/"/g, '""')}"`,
      `"${(p.email || "").replace(/"/g, '""')}"`,
      `"${fmtDate(p.createdAt)}"`,
      `"${(p.purpose || "").replace(/"/g, '""')}"`,
      `"${(p.zone || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `${(company.name || "Company").replace(/[^a-zA-Z0-9]/g, "_")}_Revenue_Ledger.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ledger for ${company.name}`);
  }, []);

  const rowLinkProps = useCallback(
    (href, label) => ({
      role: "link",
      tabIndex: 0,
      title: label,
      onClick: () => router.push(href),
      onKeyDown: (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          router.push(href);
        }
      },
    }),
    [router],
  );

  // ── Refs for cache & fetch-guard ──────────────────────────────────────────
  // Tracks whether this is the very first load (shows full skeleton only once)
  const isInitialLoad = useRef(true);
  // Guard against concurrent/overlapping fetch requests
  const inFlightRef = useRef(false);
  // Caches slow/static data so it isn't re-fetched on every fast refresh
  const slowCache = useRef(null);
  // Timestamp of the last slow-data fetch
  const lastSlowFetch = useRef(0);
  // Timestamp of the last successful fetch
  const lastFetchTime = useRef(0);
  // How long slow data stays fresh: 5 minutes
  const SLOW_TTL_MS = 5 * 60 * 1000;

  const fetchAll = useCallback(async (force = false) => {
    // Avoid concurrent overlapping requests
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    // Only show full loading skeleton on initial mount; show refreshing spinner on manual refresh
    if (isInitialLoad.current) {
      setLoading(true);
    } else if (force) {
      setRefreshing(true);
    }

    const headers = getAuthHeaders();
    const g = (url, params) =>
      axios.get(url, { headers, params, validateStatus: (s) => s < 500 });
    try {
      // ── Decide whether to refresh slow/static data ────────────────────────
      // Slow data: blacklist stats, overstay charges, bulk queue, company list.
      // These rarely change so we only refetch every SLOW_TTL_MS (5 minutes)
      // or when force=true (e.g. manual refresh button).
      const nowMs = Date.now();
      const needsSlowFetch =
        force || !slowCache.current || nowMs - lastSlowFetch.current > SLOW_TTL_MS;

      // ── Primary data: aggregated dashboard stats (SQL-computed, full dataset) ──
      // This single call replaces the old pattern of fetching 100 hydrated records
      // and computing counts, revenue, and entity totals client-side.
      // "Processed by me" is a heavier count — start it now but do not let it
      // delay the first paint; it is merged in as soon as it resolves.
      const passMinePromise = g(
        `${AGENT_API}/pass-request/get-agent-pass-requests`,
        {
          limit: 1,
          page: 1,
          processedByMe: "true",
          // only the processed count is shown ("My Processed") — the server
          // skips the pending-count scans and the ID/hydration queries
          countsOnly: "processed",
        },
      ).catch(() => null);
      const dashStatsRes = await g(`${AGENT_API}/pass-request/dashboard-stats`);

      // ── Slow/static data: blacklist, overstay, bulk queue, company list ──
      const fetchSlowGroup = () =>
        Promise.allSettled([
          g(`${ADMIN_API}/user/agent-users`, { limit: 1, page: 1 }),
          g(`${ADMIN_API}/user/profile-update-requests`, {
            status: "pending",
            limit: 1,
            page: 1,
          }),
          g(`${ADMIN_API}/blacklist/stats`),
          g(`${ADMIN_API}/blacklist/list`, { limit: 6, page: 1 }),
          g(`${ADMIN_API}/blacklist/list`, {
            status: "PENDING_BLACKLIST",
            limit: 6,
            page: 1,
          }),
          g(`${ADMIN_API}/overstay/charges`, { limit: 500, page: 1 }),
          g(`${ADMIN_API}/overstay/exception-requests`, { limit: 1, page: 1 }),
          g(`${ADMIN_API}/bulk-pass/queue`, { limit: 1, page: 1 }),
        ]);

      // Builds the full dashboard state from the primary stats plus whatever
      // slow-group results are available (cached, fresh, or none yet).
      const buildAndSet = (passMineRes, slowResults) => {
        const [
          companyRes,
          profileRes,
          blStatsRes,
          blRecentRes,
          blPendingRes,
          overstayRes,
          overstayExcRes,
          bulkRes,
        ] = slowResults || [];

        // Robust helpers handling both Promise.allSettled results and direct Axios responses
        const ok = (r) => {
          if (!r) return false;
          if (r.status === "fulfilled") return Boolean(r.value?.data && r.value.status < 400);
          if (typeof r.status === "number") return r.status < 400 && Boolean(r.data);
          return false;
        };
        const val = (r, fb) => {
          if (!ok(r)) return fb;
          if (r.status === "fulfilled") return r.value.data;
          return r.data;
        };

        // ── Extract pre-aggregated stats from the new endpoint ──────────────
        const ds = dashStatsRes?.data || {};
        const dPass = ds.pass || {};
        const dEntities = ds.entities || {};
        const dRevenue = ds.revenue || {};
        const dActivity = ds.portActivity || {};
        const dPendingQueue = ds.pendingQueue || {};
        const dCompanyList = ds.companyList || [];

        // The pending list comes pre-built from the backend (limit 15, lightweight)
        const pendingList = dPendingQueue.list || [];

        // null while the count is still in flight → keep previous value
        const passMineCounts = passMineRes?.data?.counts || null;
        const companyCounts = val(companyRes, {}).counts || {};
        const profilePagination = val(profileRes, {}).pagination || {};

        // Build top companies from server-aggregated data
        const companyList = dCompanyList;
        const topCompanies = companyList.slice(0, 5).map((c) => ({
          name: c.name.length > 18 ? c.name.slice(0, 16) + "…" : c.name,
          fullName: c.name,
          value: c.total,
          passCount: c.passCount,
          persons: c.persons,
          vehicles: c.vehicles,
        }));

        // 3. Blacklist stats
        const blRaw = val(blStatsRes, {});
        const blStats = blRaw?.data || blRaw || {};
        const blByType = blStats.by_type || {};
        const blRecentList = val(blRecentRes, {}).data || [];
        const blPendingList = val(blPendingRes, {}).data || [];

        // 4. Overstay charges
        const charges = val(overstayRes, {}).data || [];
        const ovPending = charges.filter((c) => c.status === "PENDING");
        const ovPaid = charges.filter((c) => c.status === "PAID");
        const excData = val(overstayExcRes, {});
        const ovExc = num(
          excData.count ??
            excData.pagination?.totalRecords ??
            (excData.data || []).length,
        );

        const now = new Date();
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);
        const monthStart = new Date(now);
        monthStart.setDate(1);
        monthStart.setHours(0, 0, 0, 0);
        const todayPaid = ovPaid
          .filter(
            (c) =>
              new Date(c.created_at || c.updatedAt || c.createdAt) >= todayStart,
          )
          .reduce((s, c) => s + num(c.total_amount ?? c.amount), 0);
        const monthPaid = ovPaid
          .filter(
            (c) =>
              new Date(c.created_at || c.updatedAt || c.createdAt) >= monthStart,
          )
          .reduce((s, c) => s + num(c.total_amount ?? c.amount), 0);

        // 6. Bulk pass counts
        const bulkData = val(bulkRes, {});
        const bulkCounts = bulkData.counts || bulkData.pagination || {};
        const bulkTotal = num(bulkCounts.total ?? bulkCounts.totalRecords ?? 0);
        const bulkPending = num(bulkCounts.pending ?? 0);
        const bulkApproved = num(
          bulkCounts.approved ?? bulkCounts.completed ?? 0,
        );
        const bulkRejected = num(bulkCounts.rejected ?? 0);

        console.log(
          "%c=== [TRAFFIC – PASS OS SECTION DASHBOARD] PASS STATISTICS ===",
          "background: #1e3a5f; color: #fbbf24; font-weight: bold; font-size: 12px; padding: 4px 8px; border-radius: 4px;",
        );
        console.log("📊 Pass Request Counts (SQL-aggregated):", dPass);
        console.log("💰 Revenue Summary (SQL-aggregated):", {
          "Total Revenue (All Passes)": `₹ ${num(dRevenue.total).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          "Account (HEP)": `₹ ${num(dRevenue.account).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          "E-Cash": `₹ ${num(dRevenue.ecash).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          "Today's Revenue": `₹ ${num(dRevenue.today).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          "This Month's Revenue": `₹ ${num(dRevenue.month).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        });

        setData({
          pass: {
            pending: num(dPass.pending),
            processed: num(dPass.processed),
            total: num(dPass.total),
            rejected: num(dPass.rejected ?? 0),
            reverted: num(dPass.reverted ?? 0),
          },
          passMine:
            passMineCounts !== null
              ? num(passMineCounts.processed)
              : (prevDataRef.current?.passMine ?? 0),
          pendingQueue: {
            persons: num(dEntities.pendingPersons),
            vehicles: num(dEntities.pendingVehicles),
            companies: num(dPendingQueue.companies),
            list: pendingList,
            counted: pendingList.length,
          },
          processedQueue: {
            persons: num(dEntities.processedPersons),
            vehicles: num(dEntities.processedVehicles),
            counted: num(dPass.processed),
            list: [],
          },
          allPassesQueue: {
            persons: num(dEntities.totalPersons),
            vehicles: num(dEntities.totalVehicles),
            list: pendingList,
            counted: num(dPass.total),
          },
          rawAllPasses: pendingList,
          company: {
            total: num(companyCounts.total),
            approved: num(companyCounts.approved),
            rejected: num(companyCounts.rejected),
            pending: num(companyCounts.pending),
          },
          profileUpdates: num(profilePagination.totalRecords),
          bulk: {
            total: bulkTotal,
            pending: bulkPending,
            approved: bulkApproved,
            rejected: bulkRejected,
          },
          bl: {
            active_blacklisted: num(blStats.active_blacklisted),
            pending_blacklist: num(blStats.pending_blacklist),
            pending_unblacklist: num(blStats.pending_unblacklist),
            total_unblacklisted: num(blStats.total_unblacklisted),
            total: num(blStats.total),
          },
          blType: {
            COMPANY: num(blByType.COMPANY ?? 0),
            PERSON: num(blByType.PERSON ?? 0),
            DRIVER: num(blByType.DRIVER ?? 0),
            VEHICLE: num(blByType.VEHICLE ?? 0),
          },
          blRecent: blRecentList,
          blPending: blPendingList,
          overstay: {
            pending: ovPending.length,
            paid: ovPaid.length,
            exceptions: ovExc,
            pendingAmount: ovPending.reduce(
              (s, c) => s + num(c.total_amount ?? c.amount),
              0,
            ),
            paidAmount: ovPaid.reduce(
              (s, c) => s + num(c.total_amount ?? c.amount),
              0,
            ),
            total: charges.length,
            todayPaid,
            monthPaid,
            rawCharges: charges,
          },
          hepRevenue: {
            total: num(dRevenue.total),
            accountTotal: num(dRevenue.account),
            ecashTotal: num(dRevenue.ecash),
            todayTotal: num(dRevenue.today),
            monthTotal: num(dRevenue.month),
            processedTotal: num(dRevenue.processed),
            pendingTotal: num(dRevenue.pending),
            totalPersons: num(dEntities.totalPersons),
            totalVehicles: num(dEntities.totalVehicles),
            topCompanies,
            companyList,
          },
          portActivity: {
            today: num(dActivity.today),
            week: num(dActivity.week),
            month: num(dActivity.month),
          },
          avgApprovalMins: ds.avgApprovalMins ?? null,
          dailyTrend: Array.isArray(ds.dailyTrend) ? ds.dailyTrend : [],
        });
        setLastUpdated(fmtDateTime());
        lastFetchTime.current = Date.now();
      };

      if (!needsSlowFetch) {
        buildAndSet(null, slowCache.current);
        setLoading(false);
        setMineLoading(true);
        buildAndSet(await passMinePromise, slowCache.current);
        setMineLoading(false);
      } else {
        // Paint the pass stats immediately (with cached slow data if any),
        // then fetch the slow group and fill those cards in.
        buildAndSet(null, slowCache.current || []);
        setLoading(false);
        setSlowLoading(true);
        setMineLoading(true);
        const [passMineRes, slowResults] = await Promise.all([
          passMinePromise,
          fetchSlowGroup(),
        ]);
        slowCache.current = slowResults;
        lastSlowFetch.current = nowMs;
        buildAndSet(passMineRes, slowResults);
        setMineLoading(false);
      }
    } catch (err) {
      console.error("Dashboard fetchAll error:", err);
      toast.error("Failed to load dashboard. Please refresh.");
    } finally {
      setLoading(false);
      setSlowLoading(false);
      setMineLoading(false);
      setRefreshing(false);
      isInitialLoad.current = false;
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    fetchAll();

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // Silently sync in background if tab becomes visible after > 90 seconds
        if (Date.now() - lastFetchTime.current > 90 * 1000) {
          fetchAll(false);
        }
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    const iv = setInterval(() => {
      // Pause automatic polling when browser tab is inactive/hidden
      if (document.visibilityState === "visible") {
        fetchAll(false);
      }
    }, 90 * 1000);

    return () => {
      clearInterval(iv);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [fetchAll]);

  const filterRange = useMemo(() => {
    const to = new Date();
    to.setHours(23, 59, 59, 999);
    if (filterPeriod === "today") {
      const from = new Date();
      from.setHours(0, 0, 0, 0);
      return { from, to, label: "Today" };
    }
    if (filterPeriod === "week") {
      const from = new Date();
      from.setDate(from.getDate() - 6);
      from.setHours(0, 0, 0, 0);
      return { from, to, label: "Last 7 Days" };
    }
    if (filterPeriod === "month") {
      const from = new Date();
      from.setDate(1);
      from.setHours(0, 0, 0, 0);
      return { from, to, label: "This Month" };
    }
    if (filterPeriod === "custom" && customFrom && customTo) {
      const from = new Date(customFrom);
      from.setHours(0, 0, 0, 0);
      const end = new Date(customTo);
      end.setHours(23, 59, 59, 999);
      return { from, to: end, label: `${customFrom} to ${customTo}` };
    }
    return { from: new Date(0), to: new Date(), label: "All Time" };
  }, [filterPeriod, customFrom, customTo]);

  const displayData = useMemo(() => {
    const isAll = filterPeriod === "all";
    const inRange = (dStr) => {
      if (!dStr) return false;
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return false;
      return d >= filterRange.from && d <= filterRange.to;
    };

    // Shift-wise time filter
    const inShift = (dStr) => {
      if (shiftFilter === "all") return true;
      if (!dStr) return false;
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return false;
      const h = d.getHours();
      if (shiftFilter === "shift1") return h >= 7 && h < 14; // Morning  07:00–14:00
      if (shiftFilter === "shift2") return h >= 14 && h < 21; // Afternoon 14:00–21:00
      if (shiftFilter === "shift3") return h >= 21 || h < 7; // Night    21:00–07:00
      return true;
    };

    const getPassAmt = (p) => {
      const direct = parseFloat(
        p.netAmount ??
        p.net_amount ??
        p.netamount ??
        p.baseTotal ??
        p.basetotal ??
        p.grossTotal ??
        p.grosstotal ??
        0,
      );
      if (Number.isFinite(direct) && direct > 0) return direct;
      let sum = 0;
      (p.persons || []).forEach((x) => {
        sum += parseFloat(x.amount || 0) || 0;
      });
      (p.vehicles || []).forEach((x) => {
        sum += parseFloat(x.amount || 0) || 0;
      });
      return sum;
    };

    const passSourceList =
      data.rawAllPasses?.length > 0
        ? data.rawAllPasses
        : data.allPassesQueue?.list || [];

    // Apply date-range filter first, then shift-time filter
    const dateFiltered = isAll
      ? passSourceList
      : passSourceList.filter((p) =>
        inRange(p.createdAt || p.submittedAt || p.updatedAt),
      );
    const filteredPasses = dateFiltered.filter((p) =>
      inShift(p.createdAt || p.submittedAt || p.updatedAt),
    );

    // ── Shift Filter Debug Log ─────────────────────────────────────────────
    const shiftName =
      shiftFilter === "shift1"
        ? "1st Shift — Morning  (07:00–14:00)"
        : shiftFilter === "shift2"
          ? "2nd Shift — Afternoon (14:00–21:00)"
          : shiftFilter === "shift3"
            ? "3rd Shift — Night    (21:00–07:00)"
            : "All Shifts (no time filter)";

    const toRow = (p) => {
      const raw = p.createdAt || p.submittedAt || p.updatedAt;
      const d = raw ? new Date(raw) : null;
      return {
        ref: p.referenceNo || p.id || "—",
        status: p.status || "—",
        company: p.companyName || p.company?.name || "—",
        persons: p.persons?.length ?? 0,
        vehicles: p.vehicles?.length ?? 0,
        date: d ? d.toLocaleDateString("en-IN") : "—",
        time: d
          ? d.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })
          : "—",
        hour: d ? d.getHours() + "h" : "—",
        rawTimestamp: raw || "—",
      };
    };

    console.group(
      "%c🔀 SHIFT FILTER PIPELINE",
      "background:#0a1e4d;color:#fbbf24;font-weight:bold;font-size:12px;padding:3px 8px;border-radius:4px;",
    );
    console.log("Date period   :", filterRange.label);
    console.log("Shift active  :", shiftName);
    console.log("─────────────────────────────────────────────────");
    console.log("Total source  :", passSourceList.length, "passes");
    console.log("After date ↓  :", dateFiltered.length, "passes");
    console.log("After shift ↓ :", filteredPasses.length, "passes");

    // Hour-bucket breakdown
    const buckets = { "00–07": 0, "07–14": 0, "14–21": 0, "21–24": 0 };
    dateFiltered.forEach((p) => {
      const d = new Date(p.createdAt || p.submittedAt || p.updatedAt);
      if (!isNaN(d.getTime())) {
        const h = d.getHours();
        if (h < 7) buckets["00–07"]++;
        else if (h < 14) buckets["07–14"]++;
        else if (h < 21) buckets["14–21"]++;
        else buckets["21–24"]++;
      }
    });
    console.log("Hour buckets  :", buckets);

    // Full source list with timestamps
    console.groupCollapsed(`📋 All Source Passes (${passSourceList.length})`);
    console.table(passSourceList.map(toRow));
    console.groupEnd();

    // Full date-filtered list
    console.groupCollapsed(
      `📅 After Date Filter — ${filterRange.label} (${dateFiltered.length})`,
    );
    console.table(dateFiltered.map(toRow));
    console.groupEnd();

    // Full shift-matched list
    console.groupCollapsed(
      `⏰ After Shift Filter — ${shiftName} (${filteredPasses.length})`,
    );
    console.table(filteredPasses.map(toRow));
    console.groupEnd();

    console.groupEnd();
    // ──────────────────────────────────────────────────────────────────────

    const pendingList = filteredPasses.filter((p) =>
      ["SUBMITTED", "PENDING", "IN_REVIEW", "UNDER_REVIEW"].includes(
        String(p.status || "").toUpperCase(),
      ),
    );
    const processedList = filteredPasses.filter((p) =>
      ["APPROVED", "PROCESSED", "COMPLETED", "ISSUED"].includes(
        String(p.status || "").toUpperCase(),
      ),
    );
    const revertedList = filteredPasses.filter((p) =>
      ["REVERTED"].includes(String(p.status || "").toUpperCase()),
    );
    const rejectedList = filteredPasses.filter((p) =>
      ["REJECTED"].includes(String(p.status || "").toUpperCase()),
    );

    const pendingPersons = pendingList.reduce(
      (s, p) => s + (p.persons?.length || 0),
      0,
    );
    const pendingVehicles = pendingList.reduce(
      (s, p) => s + (p.vehicles?.length || 0),
      0,
    );
    const pendingCompanies = new Set(
      pendingList
        .map((p) => p.agentId || p.email || p.entityName)
        .filter(Boolean),
    ).size;

    const processedPersons = processedList.reduce(
      (s, p) => s + (p.persons?.length || 0),
      0,
    );
    const processedVehicles = processedList.reduce(
      (s, p) => s + (p.vehicles?.length || 0),
      0,
    );

    const totalPersons = filteredPasses.reduce(
      (s, p) => s + (p.persons?.length || 0),
      0,
    );
    const totalVehicles = filteredPasses.reduce(
      (s, p) => s + (p.vehicles?.length || 0),
      0,
    );

    let totalRevenue = 0,
      accountRevenue = 0,
      ecashRevenue = 0;
    const companyMap = {};

    filteredPasses.forEach((p) => {
      const amt = getPassAmt(p);
      totalRevenue += amt;
      const mode = String(
        p.paymentMode || p.payment_mode || p.paymentmode || "",
      ).toUpperCase();
      if (mode === "E-CASH" || mode === "ECASH") {
        ecashRevenue += amt;
      } else {
        accountRevenue += amt;
      }

      const pCount = (p.persons || []).length;
      const vCount = (p.vehicles || []).length;
      let pFee = 0;
      (p.persons || []).forEach((x) => {
        pFee += parseFloat(x.amount || 0) || 0;
      });
      let vFee = 0;
      (p.vehicles || []).forEach((x) => {
        vFee += parseFloat(x.amount || 0) || 0;
      });

      const co = (
        p.entityName ||
        p.entity_name ||
        p.agentName ||
        p.agent_name ||
        p.companyName ||
        "Direct / Authorized Agent"
      ).trim();

      const pStatus = String(p.status || "APPROVED").toUpperCase();
      const isApproved = [
        "APPROVED",
        "PROCESSED",
        "COMPLETED",
        "ISSUED",
      ].includes(pStatus);
      const isPending = [
        "SUBMITTED",
        "PENDING",
        "IN_REVIEW",
        "UNDER_REVIEW",
      ].includes(pStatus);

      if (!companyMap[co]) {
        companyMap[co] = {
          name: co,
          total: 0,
          accountTotal: 0,
          ecashTotal: 0,
          passCount: 0,
          approvedCount: 0,
          pendingCount: 0,
          rejectedCount: 0,
          personPassFee: 0,
          vehiclePassFee: 0,
          persons: 0,
          vehicles: 0,
          paymentMode: mode || "ACCOUNT",
          passes: [],
        };
      }
      companyMap[co].total += amt;
      if (mode === "E-CASH" || mode === "ECASH") {
        companyMap[co].ecashTotal += amt;
      } else {
        companyMap[co].accountTotal += amt;
      }
      companyMap[co].passCount += 1;
      companyMap[co].persons += pCount;
      companyMap[co].vehicles += vCount;
      companyMap[co].personPassFee += pFee;
      companyMap[co].vehiclePassFee += vFee;
      if (isApproved) {
        companyMap[co].approvedCount += 1;
      } else if (isPending) {
        companyMap[co].pendingCount += 1;
      } else {
        companyMap[co].rejectedCount += 1;
      }

      companyMap[co].passes.push({
        id: p.id,
        referenceNo: p.referenceNo || (p.id ? `REQ-${p.id}` : "—"),
        status: pStatus,
        paymentMode: mode || "ACCOUNT",
        amount: amt,
        personFee: pFee,
        vehicleFee: vFee,
        personsCount: pCount,
        vehiclesCount: vCount,
        persons: p.persons || [],
        vehicles: p.vehicles || [],
        createdAt: p.createdAt || p.submittedAt || p.updatedAt,
        approvedAt: p.approvedAt || p.reviewedAt || null,
        entityName: p.entityName || p.companyName || co,
        email: p.email || p.applicantEmail || "",
        applicantName: p.applicantName || p.name || p.contactPerson || "",
        purpose:
          p.purposeOfVisit || p.purpose || "Port Operations & Cargo Movement",
        zone:
          p.zone ||
          p.department ||
          p.harborCategory ||
          p.area ||
          "Harbor Operational Zone",
        passType: p.passType || p.type || "Harbor Entry Permit",
        validityType: p.validityType || p.duration || "Standard Daily",
      });
    });

    const companyList = Object.values(companyMap)
      .map((c) => ({
        ...c,
        avgPassAmount: c.passCount > 0 ? c.total / c.passCount : 0,
        approvalRate:
          c.passCount > 0
            ? Math.round((c.approvedCount / c.passCount) * 100)
            : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const topCompanies = companyList.slice(0, 5).map((c) => ({
      name: c.name.length > 18 ? c.name.slice(0, 16) + "…" : c.name,
      fullName: c.name,
      value: c.total,
      passCount: c.passCount,
      persons: c.persons,
      vehicles: c.vehicles,
    }));

    const chargeSourceList = data.overstay?.rawCharges || [];
    const filteredCharges = isAll
      ? chargeSourceList
      : chargeSourceList.filter((c) =>
        inRange(c.created_at || c.updatedAt || c.createdAt),
      );

    const ovPending = filteredCharges.filter((c) => c.status === "PENDING");
    const ovPaid = filteredCharges.filter((c) => c.status === "PAID");
    const ovPaidAmount = ovPaid.reduce(
      (s, c) => s + num(c.total_amount ?? c.amount),
      0,
    );
    const ovPendingAmount = ovPending.reduce(
      (s, c) => s + num(c.total_amount ?? c.amount),
      0,
    );

    const filteredBlRecent = isAll
      ? data.blRecent
      : data.blRecent.filter((e) => inRange(e.createdAt));

    return {
      pass: {
        total: isAll && shiftFilter === "all" ? data.pass.total : filteredPasses.length,
        pending: isAll && shiftFilter === "all" ? data.pass.pending : pendingList.length,
        processed: isAll && shiftFilter === "all" ? data.pass.processed : processedList.length,
        reverted: isAll && shiftFilter === "all" ? data.pass.reverted : revertedList.length,
        rejected: isAll && shiftFilter === "all" ? data.pass.rejected : rejectedList.length,
      },
      pendingQueue: {
        persons: isAll && shiftFilter === "all" ? data.pendingQueue.persons : pendingPersons,
        vehicles: isAll && shiftFilter === "all" ? data.pendingQueue.vehicles : pendingVehicles,
        companies: isAll && shiftFilter === "all" ? data.pendingQueue.companies : pendingCompanies,
        list: pendingList,
        counted: isAll && shiftFilter === "all" ? data.pendingQueue.counted : pendingList.length,
      },
      processedQueue: {
        persons: isAll && shiftFilter === "all" ? data.processedQueue.persons : processedPersons,
        vehicles: isAll && shiftFilter === "all" ? data.processedQueue.vehicles : processedVehicles,
        counted: isAll && shiftFilter === "all" ? data.processedQueue.counted : processedList.length,
        list: processedList,
      },
      hepRevenue: {
        total: isAll && shiftFilter === "all" ? data.hepRevenue.total : totalRevenue,
        accountTotal: isAll && shiftFilter === "all" ? data.hepRevenue.accountTotal : accountRevenue,
        ecashTotal: isAll && shiftFilter === "all" ? data.hepRevenue.ecashTotal : ecashRevenue,
        todayTotal: data.hepRevenue.todayTotal,
        monthTotal: data.hepRevenue.monthTotal,
        allTimeTotal: data.hepRevenue.total,
        totalPersons: isAll && shiftFilter === "all" ? data.hepRevenue.totalPersons : totalPersons,
        totalVehicles: isAll && shiftFilter === "all" ? data.hepRevenue.totalVehicles : totalVehicles,
        topCompanies: isAll && shiftFilter === "all" ? data.hepRevenue.topCompanies : topCompanies,
        companyList: isAll && shiftFilter === "all" ? data.hepRevenue.companyList : companyList,
      },
      overstay: {
        total: filteredCharges.length,
        pending: ovPending.length,
        paid: ovPaid.length,
        exceptions: data.overstay.exceptions,
        pendingAmount: ovPendingAmount,
        paidAmount: ovPaidAmount,
        todayPaid: data.overstay.todayPaid,
        monthPaid: data.overstay.monthPaid,
        allTimePaid: data.overstay.paidAmount,
      },
      portActivity: {
        currentPeriod: filteredPasses.length,
        today: data.portActivity.today,
        week: data.portActivity.week,
        month: data.portActivity.month,
      },
      blRecent:
        filteredBlRecent.length > 0
          ? filteredBlRecent
          : isAll
            ? data.blRecent
            : [],
      blPending: data.blPending,
      blType: data.blType,
      company: data.company,
      bulk: data.bulk,
      profileUpdates: data.profileUpdates,
      bl: data.bl,
      avgApprovalMins: data.avgApprovalMins,
      dailyTrend: data.dailyTrend || [],
    };
  }, [data, filterPeriod, filterRange, shiftFilter]);

  const hepRevBreakup = useMemo(
    () => [
      { label: "Today", value: data.hepRevenue.todayTotal },
      { label: "This Month", value: data.hepRevenue.monthTotal },
      { label: "All Time", value: data.hepRevenue.total },
    ],
    [data],
  );

  const revBreakup = useMemo(
    () => [
      { label: "Today", value: data.overstay.todayPaid },
      { label: "This Month", value: data.overstay.monthPaid },
      { label: "All Time", value: data.overstay.paidAmount },
    ],
    [data],
  );

  const PERIOD_TABS = [
    { key: "all", label: "All Time", icon: "🌐" },
    { key: "today", label: "Today", icon: "⚡" },
    { key: "week", label: "Last 7 Days", icon: "📅" },
    { key: "month", label: "This Month", icon: "🗓" },
  ];

  const SHIFT_TABS = [
    {
      key: "all",
      label: "All Shifts",
      icon: "🕐",
      color: "bg-white text-[#0a1e4d]",
      activeGlow: "shadow-[0_4px_16px_rgba(255,255,255,0.25)]",
    },
    {
      key: "shift1",
      label: "1st · Morning",
      icon: "🌅",
      color: "bg-amber-400 text-white",
      activeGlow: "shadow-[0_4px_16px_rgba(251,191,36,0.55)]",
    },
    {
      key: "shift2",
      label: "2nd · Afternoon",
      icon: "☀️",
      color: "bg-orange-500 text-white",
      activeGlow: "shadow-[0_4px_16px_rgba(249,115,22,0.55)]",
    },
    {
      key: "shift3",
      label: "3rd · Night",
      icon: "🌙",
      color: "bg-indigo-500 text-white",
      activeGlow: "shadow-[0_4px_16px_rgba(99,102,241,0.55)]",
    },
  ];

  const shiftLabel =
    shiftFilter === "shift1"
      ? " · Morning (07:00–14:00)"
      : shiftFilter === "shift2"
        ? " · Afternoon (14:00–21:00)"
        : shiftFilter === "shift3"
          ? " · Night (21:00–07:00)"
          : "";

  const activeShiftTab =
    SHIFT_TABS.find((s) => s.key === shiftFilter) || SHIFT_TABS[0];

  const avgColor =
    data.avgApprovalMins == null
      ? "text-slate-300"
      : data.avgApprovalMins < 30
        ? "text-emerald-300"
        : data.avgApprovalMins < 120
          ? "text-amber-300"
          : "text-orange-300";
  const avgDot =
    data.avgApprovalMins == null
      ? "bg-slate-400"
      : data.avgApprovalMins < 30
        ? "bg-emerald-400"
        : data.avgApprovalMins < 120
          ? "bg-amber-400"
          : "bg-orange-400";

  const activeModalCompany = useMemo(() => {
    if (!selectedLedgerCompany) return null;
    const found = displayData.hepRevenue.companyList.find(
      (c) => c.name === selectedLedgerCompany.name,
    );
    return found || selectedLedgerCompany;
  }, [selectedLedgerCompany, displayData.hepRevenue.companyList]);

  const filteredCompanyPasses = useMemo(() => {
    if (!activeModalCompany?.passes) return [];
    return activeModalCompany.passes.filter((p) => {
      if (ledgerStatusFilter !== "ALL" && p.status !== ledgerStatusFilter)
        return false;
      if (
        ledgerModeFilter === "ACCOUNT" &&
        (p.paymentMode === "E-CASH" || p.paymentMode === "ECASH")
      )
        return false;
      if (
        ledgerModeFilter === "ECASH" &&
        p.paymentMode !== "E-CASH" &&
        p.paymentMode !== "ECASH"
      )
        return false;
      if (ledgerSearchQuery.trim()) {
        const q = ledgerSearchQuery.toLowerCase();
        const refMatch = String(p.referenceNo || "")
          .toLowerCase()
          .includes(q);
        const emailMatch = String(p.email || "")
          .toLowerCase()
          .includes(q);
        const entityMatch = String(p.entityName || "")
          .toLowerCase()
          .includes(q);
        const personMatch = (p.persons || []).some((x) =>
          String(x.name || x.fullName || "")
            .toLowerCase()
            .includes(q),
        );
        const vehicleMatch = (p.vehicles || []).some((x) =>
          String(x.vehicleNumber || x.vehicleNo || "")
            .toLowerCase()
            .includes(q),
        );
        return (
          refMatch || emailMatch || entityMatch || personMatch || vehicleMatch
        );
      }
      return true;
    });
  }, [
    activeModalCompany,
    ledgerSearchQuery,
    ledgerStatusFilter,
    ledgerModeFilter,
  ]);

  const activeCompanyEntities = useMemo(() => {
    if (!activeModalCompany?.passes) return { persons: [], vehicles: [] };
    const personsMap = new Map();
    const vehiclesMap = new Map();

    activeModalCompany.passes.forEach((p) => {
      (p.persons || []).forEach((psn, pIdx) => {
        const key =
          psn.id ||
          psn.aadhaarNo ||
          psn.idNumber ||
          `${psn.name || psn.fullName || "person"}-${pIdx}`;
        if (key && !personsMap.has(key)) {
          personsMap.set(key, {
            id: key,
            name: psn.name || psn.fullName || "Authorized Personnel",
            designation: psn.designation || psn.role || "Port Staff / Driver",
            idProof:
              psn.aadhaarNo ||
              psn.idNumber ||
              psn.documentNumber ||
              psn.idProof ||
              "Verified ID",
            phone: psn.mobileNumber || psn.phone || psn.contactNo || "—",
            passRef: p.referenceNo,
            passStatus: p.status,
            amount: psn.amount || 0,
            date: p.createdAt,
          });
        }
      });

      (p.vehicles || []).forEach((veh, vIdx) => {
        const key =
          veh.id ||
          veh.vehicleNumber ||
          veh.registrationNumber ||
          `veh-${vIdx}-${veh.vehicleNo || ""}`;
        if (key && !vehiclesMap.has(key)) {
          vehiclesMap.set(key, {
            id: key,
            plate:
              veh.vehicleNumber ||
              veh.registrationNumber ||
              veh.vehicleNo ||
              "Commercial Fleet Vehicle",
            type:
              veh.vehicleType ||
              veh.type ||
              "Heavy Commercial / Container Truck",
            driver:
              veh.driverName ||
              veh.driver ||
              p.applicantName ||
              "Authorized Operator",
            passRef: p.referenceNo,
            passStatus: p.status,
            amount: veh.amount || 0,
            date: p.createdAt,
          });
        }
      });
    });

    return {
      persons: Array.from(personsMap.values()),
      vehicles: Array.from(vehiclesMap.values()),
    };
  }, [activeModalCompany]);

  const companyFinancials = useMemo(() => {
    if (!activeModalCompany) {
      return {
        accountPct: 0,
        ecashPct: 0,
        approvedTotal: 0,
        pendingTotal: 0,
        personSharePct: 0,
        vehicleSharePct: 0,
      };
    }
    const tot = activeModalCompany.total || 0;
    const acct = activeModalCompany.accountTotal || 0;
    const ecash = activeModalCompany.ecashTotal || 0;
    const pFee = activeModalCompany.personPassFee || 0;
    const vFee = activeModalCompany.vehiclePassFee || 0;

    let appTotal = 0;
    let pendTotal = 0;
    (activeModalCompany.passes || []).forEach((p) => {
      const amt = Number(p.amount) || 0;
      if (
        ["APPROVED", "PROCESSED", "COMPLETED", "ISSUED"].includes(
          String(p.status).toUpperCase(),
        )
      ) {
        appTotal += amt;
      } else {
        pendTotal += amt;
      }
    });

    return {
      accountPct: tot > 0 ? Math.round((acct / tot) * 100) : 0,
      ecashPct: tot > 0 ? Math.round((ecash / tot) * 100) : 0,
      approvedTotal: appTotal,
      pendingTotal: pendTotal,
      personSharePct: tot > 0 ? Math.round((pFee / tot) * 100) : 0,
      vehicleSharePct: tot > 0 ? Math.round((vFee / tot) * 100) : 0,
    };
  }, [activeModalCompany]);

  const allCompaniesFiltered = useMemo(() => {
    const list = displayData.hepRevenue.companyList || [];
    if (!allCompaniesSearch.trim()) return list;
    const q = allCompaniesSearch.toLowerCase();
    return list.filter((c) => c.name.toLowerCase().includes(q));
  }, [displayData.hepRevenue.companyList, allCompaniesSearch]);

  return (
    <div className="relative space-y-4 sm:space-y-5 font-sans text-slate-800 p-3 pb-8 sm:p-5 lg:p-6 bg-slate-50 min-h-screen">
      {/* HEADER STRIP */}
      <div className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-r from-[#0a1e4d] via-[#12275f] to-[#1b1856] ring-1 ring-inset ring-white/15 px-4 py-4 sm:px-5 text-white shadow-[0_12px_32px_-14px_rgba(10,30,77,0.65)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
        <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-orange-500/25 blur-3xl" />
        <div className="pointer-events-none absolute left-1/3 -bottom-16 h-32 w-72 rounded-full bg-indigo-500/25 blur-3xl" />
        <InteractiveDots spacing={16} influence={110} strength={30} />
        <div className="relative flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 shadow-lg shadow-orange-500/30 ring-1 ring-white/25 shrink-0">
              <BarChart3 className="h-5 w-5 text-white" strokeWidth={2.4} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-orange-200/90 truncate">
                Traffic &amp; Pass Section · Chennai Port Authority
              </p>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white leading-tight">
                TRAFFIC – PASS OPERATIONAL SECTION DASHBOARD
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <div className="hidden sm:flex items-center gap-2 rounded-xl bg-emerald-400/10 px-3 py-2 ring-1 ring-inset ring-emerald-300/25">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </span>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">Live</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 ring-1 ring-inset ring-white/15">
              <button
                onClick={() => fetchAll(true)}
                disabled={loading || refreshing}
                title="Refresh dashboard data"
                aria-label="Refresh dashboard data"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading || refreshing ? "animate-spin text-orange-300" : ""}`}
                />
              </button>
              <div className="leading-tight">
                <span className="text-[10px] font-bold uppercase tracking-widest text-blue-200/70 block">
                  Last Updated
                </span>
                {lastUpdated ? (
                  <span className="text-[11px] font-bold text-white">
                    {lastUpdated}
                  </span>
                ) : (
                  <span className="text-[11px] text-white/50 animate-pulse">
                    Syncing…
                  </span>
                )}
              </div>
            </div>
            <ViewSwitch view={view} onChange={switchView} />
          </div>
        </div>
      </div>

      {/* FILTER BAR — light card with segmented controls */}
      <div className={`${CARD} overflow-hidden`}>
        <div className="flex flex-col gap-3 px-4 py-3 sm:px-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2.5 shrink-0 lg:w-36">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600 ring-1 ring-inset ring-orange-600/10">
              <CalendarDays className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Dashboard</p>
              <p className="text-[13px] font-extrabold text-[#0a1e4d]">Filter Period</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div className="inline-flex flex-wrap gap-0.5 rounded-xl bg-slate-100 p-1">
              {PERIOD_TABS.map((t) => {
                const active = filterPeriod === t.key && !showCustom;
                return (
                  <button
                    key={t.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setFilterPeriod(t.key);
                      setShowCustom(false);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-bold transition-all duration-150 ${active ? "bg-white text-[#0a1e4d] shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:text-[#0a1e4d]"}`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              aria-pressed={showCustom}
              onClick={() => {
                setShowCustom((p) => !p);
                setFilterPeriod("custom");
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-bold transition-all duration-150 ${showCustom ? "bg-[#0a1e4d] text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:ring-slate-300 hover:text-[#0a1e4d]"}`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Custom Range
            </button>
          </div>

          <div className="lg:ml-auto flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Showing</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-[12px] font-extrabold text-orange-700 ring-1 ring-inset ring-orange-200">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
              {filterRange.label}
              {shiftFilter !== "all" && (
                <span className="font-semibold text-orange-600/80">
                  ·{" "}
                  {shiftFilter === "shift1"
                    ? "Morning 07:00–14:00"
                    : shiftFilter === "shift2"
                      ? "Afternoon 14:00–21:00"
                      : "Night 21:00–07:00"}
                </span>
              )}
            </span>
          </div>
        </div>

        {showCustom && (
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 px-4 py-3 sm:px-5">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 shrink-0">Date Range</span>
            <label className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase">From</span>
              <input
                type="date"
                value={customFrom}
                max={customTo || undefined}
                onChange={(e) => {
                  setCustomFrom(e.target.value);
                  setFilterPeriod("custom");
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0a1e4d] focus:outline-none focus:ring-2 focus:ring-orange-400/40"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase">To</span>
              <input
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(e) => {
                  setCustomTo(e.target.value);
                  setFilterPeriod("custom");
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0a1e4d] focus:outline-none focus:ring-2 focus:ring-orange-400/40"
              />
            </label>
            {customFrom && customTo && (
              <button
                type="button"
                onClick={() => {
                  setCustomFrom("");
                  setCustomTo("");
                  setFilterPeriod("month");
                  setShowCustom(false);
                }}
                className="px-3 py-1.5 rounded-lg text-[11px] font-bold text-rose-600 hover:bg-rose-50 ring-1 ring-inset ring-rose-200 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Shift filter */}
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2.5 shrink-0 lg:w-36">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0a1e4d]/[0.06] text-[#1e3a8a] ring-1 ring-inset ring-[#1e3a8a]/10">
              <Timer className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Duty</p>
              <p className="text-[13px] font-extrabold text-[#0a1e4d]">Shift</p>
            </div>
          </div>
          <div className="inline-flex flex-wrap gap-0.5 rounded-xl bg-white p-1 ring-1 ring-inset ring-slate-200">
            {SHIFT_TABS.map((s) => {
              const active = shiftFilter === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setShiftFilter(s.key)}
                  className={`px-3.5 py-1.5 rounded-lg text-[12px] font-bold transition-colors duration-150 ${active ? "bg-[#0a1e4d] text-white shadow-sm" : "text-slate-500 hover:text-[#0a1e4d] hover:bg-slate-50"}`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {view === "modern" ? (
        <ModernDashboard
          d={displayData}
          loading={loading}
          slowLoading={slowLoading}
          mineLoading={mineLoading}
          myProcessed={data.passMine}
          periodLabel={filterRange.label + shiftLabel}
          onOpenCompany={(c) => {
            setSelectedLedgerCompany(c);
            setLedgerSearchQuery("");
            setLedgerStatusFilter("ALL");
            setLedgerModeFilter("ALL");
            setLedgerActiveTab("transactions");
            setExpandedPassId(null);
          }}
          onOpenAllCompanies={() => {
            setAllCompaniesSearch("");
            setShowFullLedgerModal(true);
          }}
        />
      ) : (
      <>
      {/* 0. OVERVIEW — the approver's queue + 14-day intake trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <QueueHeroCard
          pending={displayData.pass.pending}
          persons={displayData.pendingQueue.persons}
          vehicles={displayData.pendingQueue.vehicles}
          companies={displayData.pendingQueue.companies}
          avgApprovalMins={displayData.avgApprovalMins}
          myProcessed={data.passMine}
          loading={loading}
          mineLoading={mineLoading}
        />
        <div className="lg:col-span-2">
          <ApplicationsTrendChart data={displayData.dailyTrend} loading={loading} />
        </div>
      </div>

      {/* 1. OPERATIONAL EXECUTIVE SUMMARY */}
      <div>
        <SectionDivider label="Executive Operations Summary" icon={Sparkles} />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-2">
          <KpiCard
            title="Pass Approvals"
            value={displayData.pass.total}
            icon={ShieldCheck}
            theme="indigo"
            badge="All"
            subtitle={`${fmtNum(displayData.pass.pending)} pending · ${fmtNum(displayData.pass.processed)} authorized`}
            href="/traffic_approval/passes"
            loading={loading}
          />
          <KpiCard
            title="Passes Approved"
            value={displayData.pass.processed}
            icon={CheckCircle2}
            theme="emerald"
            badge="Authorized"
            subtitle={`${fmtNum(displayData.processedQueue.persons)} persons · ${fmtNum(displayData.processedQueue.vehicles)} vehicles`}
            progress={{ value: sharePct(displayData.pass.processed, displayData.pass.total), label: "clearance rate" }}
            href="/traffic_approval/passes?tab=processed"
            loading={loading}
          />
          <KpiCard
            title="Passes Rejected"
            value={displayData.pass.rejected}
            icon={XCircle}
            theme="red"
            badge="Denied"
            subtitle={`${fmtNum(displayData.pass.reverted)} reverted · ${fmtNum(displayData.pass.pending)} still pending`}
            progress={{ value: sharePct(displayData.pass.rejected, displayData.pass.total), label: "rejection rate" }}
            href="/traffic_approval/passes?tab=processed"
            loading={loading}
          />
          <KpiCard
            title="Company Approvals"
            value={displayData.company.approved}
            icon={Building2}
            theme="blue"
            badge={displayData.company.pending > 0 ? `${fmtNum(displayData.company.pending)} new` : "Registry"}
            subtitle={`${fmtNum(displayData.company.pending)} pending · ${fmtNum(displayData.company.total)} registered`}
            progress={{ value: sharePct(displayData.company.approved, displayData.company.total), label: "of registered approved" }}
            href="/traffic_approval/companies?tab=processed"
            loading={loading || slowLoading}
          />
          <KpiCard
            title="Port Traffic"
            value={displayData.portActivity.today}
            icon={Truck}
            theme="cyan"
            badge="Today"
            subtitle={`${fmtNum(displayData.portActivity.week)} this week · ${fmtNum(displayData.portActivity.month)} this month`}
            progress={{ value: sharePct(displayData.portActivity.today, displayData.portActivity.week), label: "of this week's applications" }}
            href="/traffic_approval/passes"
            loading={loading}
          />
          <KpiCard
            title="Active Blacklisted"
            value={displayData.bl.active_blacklisted}
            icon={ShieldBan}
            theme="crimson"
            badge="Restricted"
            subtitle={`${fmtNum(displayData.blType.VEHICLE)} vehicles · ${fmtNum(displayData.blType.DRIVER)} drivers · ${fmtNum(displayData.bl.pending_blacklist)} awaiting ATM`}
            href="/traffic_approval/blacklist"
            loading={loading || slowLoading}
          />
          <KpiCard
            title="Overstay Cases"
            value={displayData.overstay.pending}
            icon={Timer}
            theme="amber"
            badge={displayData.overstay.pending > 0 ? "Urgent" : "Clear"}
            urgent={displayData.overstay.pending > 0}
            subtitle={`${fmtNum(displayData.overstay.exceptions)} exceptions · ${fmtNum(displayData.overstay.paid)} settled`}
            progress={{
              value: sharePct(displayData.overstay.paid, displayData.overstay.pending + displayData.overstay.paid),
              label: "settled",
            }}
            loading={loading || slowLoading}
          />
          <KpiCard
            title="Revenue Collected"
            value={displayData.hepRevenue.total}
            icon={Wallet}
            theme="green"
            badge="INR"
            isMoney
            subtitle={`${fmtMoney(displayData.hepRevenue.accountTotal)} account · ${fmtMoney(displayData.hepRevenue.ecashTotal)} e-cash`}
            progress={{ value: sharePct(displayData.hepRevenue.accountTotal, displayData.hepRevenue.total), label: "via account (HEP)" }}
            href="/traffic_approval/revenue"
            loading={loading}
          />
        </div>
      </div>

      {/* 1b. INSIGHTS — status split, composition, blacklist mix */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatusSplitCard
          approved={displayData.pass.processed}
          pending={displayData.pass.pending}
          rejected={displayData.pass.rejected}
          reverted={displayData.pass.reverted}
          loading={loading}
          periodLabel={filterRange.label}
        />
        <CompositionCard
          persons={displayData.hepRevenue.totalPersons}
          vehicles={displayData.hepRevenue.totalVehicles}
          account={displayData.hepRevenue.accountTotal}
          ecash={displayData.hepRevenue.ecashTotal}
          loading={loading}
        />
        <BlacklistByTypeCard
          byType={displayData.blType}
          active={displayData.bl.active_blacklisted}
          pending={displayData.bl.pending_blacklist}
          loading={loading || slowLoading}
        />
      </div>

      {/* 2. PENDING PASS APPLICATIONS — PRIORITY CLEARANCE */}
      <SectionDivider
        label="Pass Applications — Pending Clearance (Priority)"
        icon={Clock}
      />
      <Panel
        title="Pass Applications Awaiting Clearance"
        subtitle={`Entries awaiting operational clearance & approval (${filterRange.label})`}
        icon={Clock}
        tone="amber"
        action="Review All"
        actionHref="/traffic_approval/passes?tab=pending"
      >
        {/* Summary chips row */}
        <div className="flex items-center gap-2.5 flex-wrap mb-4">
          <span className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#92400e] via-[#c2410c] to-[#b91c1c] text-white px-3.5 py-1.5 shadow-md ring-1 ring-inset ring-white/20 [&>svg]:text-white/85">
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span className="text-[13px] font-black tabular-nums">
              {loading ? "—" : fmtNum(displayData.pass.pending)}
            </span>
            <span className="text-[11px] font-semibold text-white/80">
              Pending
            </span>
          </span>
          <span className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#1e3a8a] via-[#3730a3] to-[#4c1d95] text-white px-3.5 py-1.5 shadow-md ring-1 ring-inset ring-white/20 [&>svg]:text-white/85">
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span className="text-[13px] font-black tabular-nums">
              {loading ? "—" : fmtNum(displayData.pendingQueue.persons)}
            </span>
            <span className="text-[11px] font-semibold text-white/80">Persons</span>
          </span>
          <span className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#164e63] via-[#0e7490] to-[#0369a1] text-white px-3.5 py-1.5 shadow-md ring-1 ring-inset ring-white/20 [&>svg]:text-white/85">
            <Car className="h-3.5 w-3.5 shrink-0" />
            <span className="text-[13px] font-black tabular-nums">
              {loading ? "—" : fmtNum(displayData.pendingQueue.vehicles)}
            </span>
            <span className="text-[11px] font-semibold text-white/80">
              Vehicles
            </span>
          </span>
          <span className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#064e3b] via-[#0f766e] to-[#0e7490] text-white px-3.5 py-1.5 shadow-md ring-1 ring-inset ring-white/20 [&>svg]:text-white/85">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="text-[13px] font-black tabular-nums">
              {loading ? "—" : fmtNum(displayData.pendingQueue.companies)}
            </span>
            <span className="text-[11px] font-semibold text-white/80">
              Companies
            </span>
          </span>
          <Link
            href="/traffic_approval/companies?tab=processed"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-br from-[#0c4a6e] via-[#1d4ed8] to-[#3730a3] text-white px-3.5 py-1.5 shadow-md ring-1 ring-inset ring-white/20 [&>svg]:text-white/85 transition-transform hover:-translate-y-0.5"
          >
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span className="text-[13px] font-black tabular-nums">
              {loading || slowLoading ? "—" : fmtNum(displayData.company.approved)}
            </span>
            <span className="text-[11px] font-semibold text-white/80">
              Approved
            </span>
            <ArrowUpRight className="h-3 w-3 text-white/70" />
          </Link>
        </div>

        {/* Scrollable list */}
        <div className="overflow-y-auto max-h-72 space-y-2 pr-0.5 scrollbar-thin scrollbar-thumb-amber-300 scrollbar-track-amber-50">
          {loading ? (
            <div className="py-2">
              <SkeletonRows />
            </div>
          ) : displayData.pendingQueue.list.length === 0 ? (
            <EmptyRow label="No passes awaiting approval in this period" />
          ) : (
            displayData.pendingQueue.list.map((p, i) => {
              const status = String(p.status || "PENDING").toUpperCase();
              return (
                <div
                  key={p.id ?? p.referenceNo ?? i}
                  {...rowLinkProps(
                    "/traffic_approval/passes?tab=pending",
                    `Review ${p.referenceNo || "pass request"}`,
                  )}
                  className="group/row relative flex items-center gap-2.5 sm:gap-3 rounded-xl sm:rounded-2xl border border-slate-200 bg-white pl-3.5 pr-3 py-2.5 sm:px-4 sm:py-3 cursor-pointer shadow-sm transition-all duration-200 hover:border-amber-300 hover:shadow-md hover:-translate-y-[1px] hover:bg-amber-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 overflow-hidden"
                >
                  {/* Left accent stripe */}
                  <div className="absolute left-0 inset-y-0 w-[3px] bg-amber-400" />

                  {/* Serial number */}
                  <span className="hidden min-[400px]:flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 text-[12px] font-black group-hover/row:bg-amber-100 group-hover/row:text-amber-700 transition-colors">
                    {i + 1}
                  </span>

                  {/* Main content */}
                  <div className="flex-1 min-w-0">
                    {/* Row 1: Reference number + Status */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[12.5px] sm:text-[14px] font-mono font-black text-slate-900 tracking-tight leading-none whitespace-nowrap">
                        {p.referenceNo || (p.id ? `REQ-${p.id}` : "—")}
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-lg font-extrabold text-[10px] border ${PASS_STATUS_TONE[status] || "bg-slate-100 text-slate-600 border-slate-200"}`}
                      >
                        {status.replace(/_/g, " ")}
                      </span>
                    </div>
                    {/* Row 2: Entity name · email */}
                    <p className="text-[12px] text-slate-600 font-semibold truncate mt-0.5 leading-snug">
                      {p.entityName || "—"}
                      {p.email ? (
                        <span className="hidden md:inline text-slate-400 font-normal">
                          {" "}
                          · {p.email}
                        </span>
                      ) : null}
                    </p>
                  </div>

                  {/* Person / Vehicle count badges */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 text-slate-700 px-1.5 sm:px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ring-slate-200">
                      <Users className="h-3.5 w-3.5" />
                      {p.persons?.length || 0}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 text-slate-700 px-1.5 sm:px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ring-slate-200">
                      <Car className="h-3.5 w-3.5" />
                      {p.vehicles?.length || 0}
                    </span>
                  </div>

                  {/* Date */}
                  <span className="text-[11px] font-bold text-slate-500 shrink-0 hidden sm:block bg-slate-100 rounded-lg px-2.5 py-1 min-w-[80px] text-center group-hover/row:bg-amber-100 group-hover/row:text-amber-700 transition-colors">
                    {fmtDate(p.createdAt)}
                  </span>

                  {/* Arrow */}
                  <ChevronRight className="h-4 w-4 text-amber-500 shrink-0 -translate-x-1 opacity-0 group-hover/row:opacity-100 group-hover/row:translate-x-0 transition-all duration-150" />
                </div>
              );
            })
          )}
        </div>

        {!loading && displayData.pendingQueue.list.length > 0 && (
          <p className="mt-3 text-[11px] font-bold text-amber-600 text-right">
            Showing {fmtNum(displayData.pendingQueue.list.length)} of{" "}
            {fmtNum(displayData.pass.pending)} pending passes
          </p>
        )}
      </Panel>

      {/* 3. PORT OPERATIONS & TRAFFIC MONITORING */}
      <SectionDivider
        label="Port Operations & Traffic Monitoring"
        icon={Globe}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel
          title="Port Traffic & Movement Register"
          subtitle="Authorised movements and transactions within port limits"
          icon={Globe}
          tone="cyan"
        >
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mb-4">
            <MiniStat
              label="Total Pass Applications"
              value={displayData.pass.total}
              tone="cyan"
              icon={Truck}
              loading={loading}
              href="/traffic_approval/passes"
            />
            <MiniStat
              label="Overstay Pending"
              value={displayData.overstay.pending}
              tone="rose"
              icon={Timer}
              loading={loading || slowLoading}
            />
            <MiniStat
              label="Exceptions"
              value={displayData.overstay.exceptions}
              tone="amber"
              icon={AlertTriangle}
              loading={loading || slowLoading}
            />
            <MiniStat
              label="Settled"
              value={displayData.overstay.paid}
              tone="emerald"
              icon={CheckCircle2}
              loading={loading || slowLoading}
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              {
                label: "Today",
                value: displayData.portActivity.today,
                icon: "⚡",
                grad: "from-[#92400e] via-[#c2410c] to-[#b91c1c]",
                shadow: "shadow-orange-400/25",
              },
              {
                label: "Last 7 Days",
                value: displayData.portActivity.week,
                icon: "📊",
                grad: "from-[#064e3b] via-[#0f766e] to-[#0e7490]",
                shadow: "shadow-blue-500/25",
              },
              {
                label: "This Month",
                value: displayData.portActivity.month,
                icon: "🗓",
                grad: "from-[#1e3a8a] via-[#3730a3] to-[#4c1d95]",
                shadow: "shadow-emerald-500/25",
              },
            ].map((item) => (
              <div
                key={item.label}
                className={`relative isolate overflow-hidden bg-[#070f2b] rounded-xl text-white shadow-lg px-3 py-2.5 ring-1 ring-inset ring-white/15 text-center`}
              >
                <span aria-hidden className={`pointer-events-none absolute -left-6 -top-8 -z-10 h-24 w-3/4 rounded-full bg-gradient-to-br ${item.grad} opacity-70 blur-2xl`} />
                <span aria-hidden className={`pointer-events-none absolute -right-6 -bottom-8 -z-10 h-16 w-1/2 rounded-full bg-gradient-to-br ${item.grad} opacity-40 blur-2xl`} />
                <InteractiveDots spacing={13} size={0.9} influence={70} strength={18} glow={false} />
                <div className="flex items-center justify-center gap-1 mb-0.5">
                  <span className="text-xs">{item.icon}</span>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/80">
                    {item.label}
                  </p>
                </div>
                {loading ? (
                  <div className="h-5 w-12 mx-auto rounded bg-white/25 animate-pulse mt-1" />
                ) : (
                  <p className="text-base font-extrabold text-white drop-shadow-sm tabular-nums">
                    {fmtNum(item.value)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="Overstay & Port Dues Clearance"
          subtitle={`Charges & exception requests (${filterRange.label})`}
          icon={Timer}
          tone="teal"
        >
          <div className="space-y-1 mb-3">
            <IconStatRow
              label="Overstay Collected"
              value={displayData.overstay.paidAmount}
              icon={CircleDollarSign}
              tone="emerald"
              money
              loading={loading || slowLoading}
            />
            <IconStatRow
              label="Pending Dues"
              value={displayData.overstay.pendingAmount}
              icon={AlertTriangle}
              tone="rose"
              money
              loading={loading || slowLoading}
            />
            <IconStatRow
              label="Exception Requests"
              value={displayData.overstay.exceptions}
              icon={HelpCircle}
              tone="amber"
              loading={loading || slowLoading}
            />
            <IconStatRow
              label="Settled Cases"
              value={displayData.overstay.paid}
              icon={CheckCircle2}
              tone="sky"
              loading={loading || slowLoading}
            />
          </div>
          <div className="grid grid-cols-1 gap-2 mt-3">
            {[
              {
                label: "Today",
                value: revBreakup[0]?.value,
                grad: "from-[#92400e] via-[#c2410c] to-[#b91c1c]",
                icon: "⚡",
              },
              {
                label: "This Month",
                value: revBreakup[1]?.value,
                grad: "from-[#064e3b] via-[#0f766e] to-[#0e7490]",
                icon: "🗓",
              },
              {
                label: "All Time",
                value: revBreakup[2]?.value,
                grad: "from-[#1e3a8a] via-[#3730a3] to-[#4c1d95]",
                icon: "🌐",
              },
            ].map((r) => (
              <div
                key={r.label}
                className={`relative isolate overflow-hidden bg-[#070f2b] flex items-center justify-between rounded-xl text-white shadow-lg px-3 py-2.5 ring-1 ring-inset ring-white/15`}
              >
                <span aria-hidden className={`pointer-events-none absolute -left-6 -top-8 -z-10 h-24 w-3/4 rounded-full bg-gradient-to-br ${r.grad} opacity-70 blur-2xl`} />
                <span aria-hidden className={`pointer-events-none absolute -right-6 -bottom-8 -z-10 h-16 w-1/2 rounded-full bg-gradient-to-br ${r.grad} opacity-40 blur-2xl`} />
                <InteractiveDots spacing={13} size={0.9} influence={70} strength={18} glow={false} />
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/80 flex items-center gap-1">
                  <span>{r.icon}</span>
                  {r.label}
                </p>
                {loading ? (
                  <div className="h-5 w-16 rounded bg-white/25 animate-pulse" />
                ) : (
                  <p className="text-sm font-extrabold text-white drop-shadow-sm tabular-nums">
                    {fmtMoney(r.value)}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* 4. PASS APPLICATION STATUS REGISTER & DEPARTMENTAL CLEARANCE */}
      <SectionDivider
        label="Pass Status & Department Distribution"
        icon={FileText}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel
          title="Pass Application Status Register"
          subtitle={`Status-wise distribution (${filterRange.label})`}
          icon={FileText}
          tone="blue"
          action="View All"
          actionHref="/traffic_approval/passes"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            <MiniStat
              label="Approved"
              value={displayData.pass.processed}
              tone="emerald"
              icon={CheckCircle}
              loading={loading}
              href="/traffic_approval/passes?tab=processed"
            />
            <MiniStat
              label="Pending"
              value={displayData.pass.pending}
              tone="amber"
              icon={Clock}
              loading={loading}
              href="/traffic_approval/passes?tab=pending"
            />
            <MiniStat
              label="Total"
              value={displayData.pass.total}
              tone="blue"
              icon={FileText}
              loading={loading}
              href="/traffic_approval/passes"
            />
            <MiniStat
              label="Rejected"
              value={displayData.pass.rejected}
              tone="rose"
              icon={XCircle}
              loading={loading}
              href="/traffic_approval/passes?tab=processed"
            />
            <MiniStat
              label="Reverted"
              value={displayData.pass.reverted}
              tone="violet"
              icon={RotateCcw}
              loading={loading}
              href="/traffic_approval/passes"
            />
            <MiniStat
              label="Blacklisted"
              value={displayData.blType.PERSON + displayData.blType.DRIVER}
              tone="red"
              icon={ShieldBan}
              loading={loading || slowLoading}
              href="/traffic_approval/blacklist"
            />
          </div>
        </Panel>
        <TopCompaniesCard
          companies={displayData.hepRevenue.topCompanies}
          loading={loading}
        />
      </div>

      {/* 5. PASS APPROVAL BREAKDOWN — PENDING & PROCESSED */}
      <SectionDivider
        label="Application Processing Status Summary"
        icon={ClipboardCheck}
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel
          title="Pass Applications — Pending Review"
          subtitle={`Applications under review (${filterRange.label})`}
          icon={Clock}
          tone="amber"
          action="Review"
          actionHref="/traffic_approval/passes?tab=pending"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            <MiniStat
              label="Total Pending"
              value={displayData.pass.pending}
              tone="amber"
              icon={Clock}
              loading={loading}
              href="/traffic_approval/passes?tab=pending"
            />
            <MiniStat
              label="Persons"
              value={displayData.pendingQueue.persons}
              tone="blue"
              icon={Users}
              loading={loading}
              href="/traffic_approval/passes?tab=pending"
            />
            <MiniStat
              label="Vehicles"
              value={displayData.pendingQueue.vehicles}
              tone="violet"
              icon={Car}
              loading={loading}
              href="/traffic_approval/passes?tab=pending"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 mt-3">
            <MiniStat
              label="Companies"
              value={displayData.pendingQueue.companies}
              tone="indigo"
              icon={Building2}
              loading={loading}
              href="/traffic_approval/companies"
            />
          </div>
        </Panel>
        <Panel
          title="Pass Approval — Processed"
          subtitle={`Approved entries (${filterRange.label})`}
          icon={CheckCircle2}
          tone="emerald"
          action="View"
          actionHref="/traffic_approval/passes?tab=processed"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            <MiniStat
              label="Total Processed"
              value={displayData.pass.processed}
              tone="emerald"
              icon={CheckCircle2}
              loading={loading}
              href="/traffic_approval/passes?tab=processed"
            />
            <MiniStat
              label="Total Passes"
              value={displayData.pass.total}
              tone="blue"
              icon={PackageCheck}
              loading={loading}
              href="/traffic_approval/passes"
            />
            <MiniStat
              label="My Processed"
              value={data.passMine}
              tone="sky"
              icon={ClipboardCheck}
              loading={loading || mineLoading}
              href="/traffic_approval/passes?tab=processed"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 mt-3">
            <MiniStat
              label="Persons"
              value={displayData.processedQueue.persons}
              tone="blue"
              icon={Users}
              loading={loading}
              href="/traffic_approval/passes?tab=processed"
            />
            <MiniStat
              label="Vehicles"
              value={displayData.processedQueue.vehicles}
              tone="violet"
              icon={Car}
              loading={loading}
              href="/traffic_approval/passes?tab=processed"
            />
            <MiniStat
              label="Companies Approved"
              value={displayData.company.approved}
              tone="indigo"
              icon={Building2}
              loading={loading || slowLoading}
              href="/traffic_approval/companies?tab=processed"
            />
          </div>
        </Panel>
      </div>

      {/* 6. SECURITY & BLACKLIST CONTROLS */}
      <SectionDivider label="Security & Restrictions" icon={ShieldBan} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel
          title="Blacklist & Restrictions"
          subtitle="Active restrictions across all entity types"
          icon={ShieldBan}
          tone="red"
          action="View All"
          actionHref="/traffic_approval/blacklist"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 mb-3">
            <MiniStat
              label="Companies"
              value={displayData.blType.COMPANY}
              tone="red"
              icon={Building2}
              loading={loading || slowLoading}
              href="/traffic_approval/blacklist"
            />
            <MiniStat
              label="Persons"
              value={displayData.blType.PERSON}
              tone="rose"
              icon={Users}
              loading={loading || slowLoading}
              href="/traffic_approval/blacklist"
            />
            <MiniStat
              label="Drivers"
              value={displayData.blType.DRIVER}
              tone="orange"
              icon={UserCircle}
              loading={loading || slowLoading}
              href="/traffic_approval/blacklist"
            />
            <MiniStat
              label="Vehicles"
              value={displayData.blType.VEHICLE}
              tone="amber"
              icon={Car}
              loading={loading || slowLoading}
              href="/traffic_approval/blacklist"
            />
            <MiniStat
              label="Unblock Pending"
              value={displayData.bl.pending_unblacklist}
              tone="blue"
              icon={HelpCircle}
              loading={loading || slowLoading}
              href="/traffic_approval/blacklist"
            />
            <MiniStat
              label="Total Active"
              value={displayData.bl.active_blacklisted}
              tone="red"
              icon={ShieldBan}
              loading={loading || slowLoading}
              href="/traffic_approval/blacklist"
            />
          </div>
        </Panel>

        <Panel
          title="Pending Blacklist Approvals"
          subtitle="Awaiting review"
          icon={AlertTriangle}
          tone="amber"
          action="Review"
          actionHref="/traffic_approval/blacklist"
        >
          {loading ? (
            <SkeletonRows />
          ) : displayData.blPending.length === 0 ? (
            <EmptyRow label="No pending blacklist approvals" />
          ) : (
            <div className="space-y-2">
              {displayData.blPending.map((e, i) => (
                <div
                  key={e.id ?? i}
                  {...rowLinkProps(
                    "/traffic_approval/blacklist",
                    `Review ${e.identifier || "blacklist entry"}`,
                  )}
                  className="flex items-center gap-2.5 sm:gap-3 rounded-xl sm:rounded-2xl border border-amber-100 bg-gradient-to-r from-white to-amber-50/40 px-3 py-2.5 sm:px-4 sm:py-3 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-8px_rgba(10,30,77,0.12)] hover:border-amber-200"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600 shrink-0">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-extrabold text-slate-700 font-mono uppercase truncate">
                      {e.identifier}
                    </p>
                    {e.entity_name && e.entity_name !== e.identifier && (
                      <p className="text-[10px] text-slate-400 truncate">
                        {e.entity_name}
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">
                    {e.entity_type}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 shrink-0 hidden min-[420px]:block">
                    {fmtDate(e.createdAt)}
                  </span>
                  <ChevronRight className="h-4 w-4 text-amber-300 shrink-0" />
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* 7. REVENUE & ACCOUNTS COLLECTIONS */}
      <SectionDivider
        label="Revenue & Accounts Collections"
        icon={TrendingUp}
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel
          title="HEP Pass Revenue & Collections"
          subtitle={`Revenue by company and payment mode (${filterRange.label})`}
          icon={TrendingUp}
          tone="emerald"
          action="View All Passes"
          actionHref="/traffic_approval/passes"
          className="lg:col-span-2"
        >
          {/* Period breakdown */}
          <div className="grid grid-cols-1 min-[440px]:grid-cols-3 gap-2.5 sm:gap-3 mb-4 sm:mb-5">
            {[
              {
                label: "Today",
                value: hepRevBreakup[0]?.value,
                icon: "⚡",
                grad: "from-[#92400e] via-[#c2410c] to-[#b91c1c]",
                shadow: "shadow-orange-400/30",
                iconBg: "bg-white/15 ring-1 ring-inset ring-white/20",
              },
              {
                label: "This Month",
                value: hepRevBreakup[1]?.value,
                icon: "🗓",
                grad: "from-[#064e3b] via-[#0f766e] to-[#0e7490]",
                shadow: "shadow-emerald-500/30",
                iconBg: "bg-white/15 ring-1 ring-inset ring-white/20",
              },
              {
                label: "All Time",
                value: hepRevBreakup[2]?.value,
                icon: "🌐",
                grad: "from-[#1e3a8a] via-[#3730a3] to-[#4c1d95]",
                shadow: "shadow-indigo-500/30",
                iconBg: "bg-white/15 ring-1 ring-inset ring-white/20",
              },
            ].map((r) => {
              const val = fmtMoney(r.value);
              const valLen = val.length;
              const valCls = valLen > 10 ? "text-lg min-[440px]:text-sm lg:text-base" : valLen > 7 ? "text-lg min-[440px]:text-base lg:text-lg" : "text-xl";
              return (
                <div
                  key={r.label}
                  className={`relative isolate min-w-0 overflow-hidden bg-[#070f2b] rounded-xl text-white shadow-lg px-3.5 py-3 sm:px-4 sm:py-4 ring-1 ring-inset ring-white/15`}
                >
                <span aria-hidden className={`pointer-events-none absolute -left-6 -top-8 -z-10 h-24 w-3/4 rounded-full bg-gradient-to-br ${r.grad} opacity-70 blur-2xl`} />
                <span aria-hidden className={`pointer-events-none absolute -right-6 -bottom-8 -z-10 h-16 w-1/2 rounded-full bg-gradient-to-br ${r.grad} opacity-40 blur-2xl`} />
                <InteractiveDots spacing={13} size={0.9} influence={70} strength={18} glow={false} />
                  <div className="relative flex items-center justify-between mb-2">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/80 leading-tight">
                      {r.label}
                    </p>
                    <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${r.iconBg} text-xs shadow-sm`}>{r.icon}</span>
                  </div>
                  {loading ? (
                    <div className="h-6 w-20 rounded bg-white/25 animate-pulse" />
                  ) : (
                    <p className={`relative ${valCls} font-extrabold text-white drop-shadow-sm tabular-nums leading-none`}>
                      {val}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Payment mode & Entity split */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mb-4">
            <MiniStat
              label="Total Amount"
              value={displayData.hepRevenue.total}
              tone="emerald"
              icon={CircleDollarSign}
              money
              loading={loading}
              href="/traffic_approval/revenue"
            />
            <MiniStat
              label="Account (HEP)"
              value={displayData.hepRevenue.accountTotal}
              tone="teal"
              icon={Calculator}
              money
              loading={loading}
              href="/traffic_approval/revenue"
            />
            <MiniStat
              label="E-Cash"
              value={displayData.hepRevenue.ecashTotal}
              tone="violet"
              icon={Wallet}
              money
              loading={loading}
              href="/traffic_approval/revenue"
            />
            <MiniStat
              label="Total Entities"
              rawValue={`${fmtNum(displayData.hepRevenue.totalPersons)}P · ${fmtNum(displayData.hepRevenue.totalVehicles)}V`}
              tone="blue"
              icon={Users}
              loading={loading}
              href="/traffic_approval/passes"
              sub={`${fmtNum(displayData.pass.total)} Pass Requests`}
            />
          </div>

          {/* Company Revenue Ledger — fixed-height scrollable */}
          {!loading && displayData.hepRevenue.companyList.length > 0 && (
            <div className="space-y-2">
              {/* Header row */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                  <p className="text-[11px] font-black uppercase tracking-wide sm:tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                    Company Revenue Ledger ({filterRange.label})
                  </p>
                  <span className="text-[10px] font-bold text-slate-400">
                    · {displayData.hepRevenue.companyList.length} companies
                  </span>
                </div>
                <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Total: {fmtMoney(displayData.hepRevenue.total)}
                </span>
              </div>

              {/* Search box — shown only when > 6 companies */}
              {displayData.hepRevenue.companyList.length > 6 && (
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search company…"
                    value={allCompaniesSearch}
                    onChange={(e) => setAllCompaniesSearch(e.target.value)}
                    className="w-full pl-7 pr-3 py-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-400 focus:border-emerald-400 placeholder:text-slate-400 transition"
                  />
                  {allCompaniesSearch && (
                    <button
                      onClick={() => setAllCompaniesSearch("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              )}

              {/* Fixed-height scrollable leaderboard table */}
              <div
                className="overflow-y-auto rounded-xl border border-slate-200 bg-white"
                style={{ maxHeight: "260px" }}
              >
                {/* Table header */}
                <div className="sticky top-0 z-10 grid grid-cols-[28px_1fr_auto] gap-2 px-3 py-1.5 bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <span className="text-center">#</span>
                  <span>Company</span>
                  <span className="text-right">Revenue</span>
                </div>

                {/* Rows */}
                {(() => {
                  const q = allCompaniesSearch.trim().toLowerCase();
                  const filtered = q
                    ? displayData.hepRevenue.companyList.filter((c) =>
                      c.name.toLowerCase().includes(q),
                    )
                    : displayData.hepRevenue.companyList;

                  if (filtered.length === 0)
                    return (
                      <p className="text-center text-[11px] text-slate-400 py-6">
                        No companies match "{allCompaniesSearch}"
                      </p>
                    );

                  const rankBadge = [
                    "bg-gradient-to-br from-yellow-400 to-amber-500 text-white",
                    "bg-gradient-to-br from-slate-300 to-slate-400 text-white",
                    "bg-gradient-to-br from-orange-400 to-orange-600 text-white",
                  ];

                  return filtered.map((c, i) => {
                    const originalRank =
                      displayData.hepRevenue.companyList.indexOf(c);
                    const badgeCls =
                      rankBadge[originalRank] ?? "bg-slate-100 text-slate-600";
                    const pct =
                      displayData.hepRevenue.total > 0
                        ? Math.round(
                          (c.total / displayData.hepRevenue.total) * 100,
                        )
                        : 0;

                    return (
                      <div
                        key={i}
                        onClick={() => {
                          setSelectedLedgerCompany(c);
                          setLedgerSearchQuery("");
                          setLedgerStatusFilter("ALL");
                          setLedgerModeFilter("ALL");
                          setLedgerActiveTab("transactions");
                          setExpandedPassId(null);
                        }}
                        className="group/row grid grid-cols-[28px_1fr_auto] gap-2 items-center px-3 py-2 border-b border-slate-100 last:border-0 hover:bg-emerald-50/60 cursor-pointer transition-colors"
                        title="Click to view detailed company revenue ledger"
                      >
                        {/* Rank badge */}
                        <span
                          className={`flex h-5 w-5 shrink-0 mx-auto items-center justify-center rounded-md text-[10px] font-black shadow-sm ${badgeCls}`}
                        >
                          {originalRank + 1}
                        </span>

                        {/* Name + meta */}
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold text-slate-800 truncate group-hover/row:text-emerald-700 transition-colors">
                            {c.name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-slate-400 font-semibold">
                              {c.passCount} passes · {c.persons}P · {c.vehicles}
                              V
                            </span>
                            {pct > 0 && (
                              <span className="text-[10px] font-bold text-emerald-600">
                                {pct}%
                              </span>
                            )}
                          </div>
                          {/* Share bar */}
                          <div className="mt-1 h-0.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        {/* Amount + arrow */}
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="font-black text-emerald-600 tabular-nums text-[11px] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg group-hover/row:bg-emerald-100/80 transition-colors">
                            {fmtMoney(c.total)}
                          </span>
                          <ArrowUpRight className="h-3 w-3 text-emerald-500 opacity-0 group-hover/row:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}

          {!loading && displayData.hepRevenue.companyList.length === 0 && (
            <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-6 text-[11px] text-slate-400 font-medium text-center">
              No pass revenue recorded for {filterRange.label}.
            </div>
          )}
        </Panel>

        {/* Recent Blacklist Activity */}
        <Panel
          title="Recent Blacklist Activity"
          subtitle="Latest records"
          icon={ClipboardList}
          tone="navy"
          action="View All"
          actionHref="/traffic_approval/blacklist"
        >
          {loading ? (
            <SkeletonRows />
          ) : displayData.blRecent.length === 0 ? (
            <EmptyRow label="No blacklist records in this period" />
          ) : (
            <div className="@container space-y-2">
              {displayData.blRecent.map((e, i) => (
                <div
                  key={e.id ?? i}
                  {...rowLinkProps(
                    "/traffic_approval/blacklist",
                    `View ${e.identifier || "blacklist entry"}`,
                  )}
                  className="flex items-center gap-2.5 sm:gap-3 rounded-xl sm:rounded-2xl border border-slate-100 bg-gradient-to-r from-white to-slate-50/60 px-3 py-2.5 sm:px-4 sm:py-3 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-8px_rgba(10,30,77,0.12)] hover:border-slate-200"
                >
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-xl shrink-0 ${e.entity_type === "VEHICLE" ? "bg-amber-100 text-amber-600" : e.entity_type === "COMPANY" ? "bg-red-100 text-red-600" : "bg-rose-100 text-rose-600"}`}
                  >
                    {e.entity_type === "VEHICLE" ? (
                      <Car className="h-4 w-4" />
                    ) : e.entity_type === "COMPANY" ? (
                      <Building2 className="h-4 w-4" />
                    ) : (
                      <UserCircle className="h-4 w-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-extrabold text-slate-700 font-mono uppercase truncate">
                      {e.identifier}
                    </p>
                    {e.entity_name && e.entity_name !== e.identifier && (
                      <p className="text-[10px] text-slate-400 truncate">
                        {e.entity_name}
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0 hidden @[380px]:block">
                    {e.entity_type}
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full font-bold text-[10px] border shrink-0 ${BL_STATUS_TONE[e.status] || "bg-slate-100 text-slate-600 border-slate-200"}`}
                  >
                    {String(e.status || "").replace(/_/g, " ")}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 shrink-0 hidden @[460px]:block">
                    {fmtDate(e.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* 8. COMPANY MANAGEMENT & BULK PASS */}
      <SectionDivider label="Company & Bulk Pass Management" icon={Building2} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel
          title="Company Management"
          subtitle="Company Registration & Status Overview"
          icon={Building2}
          tone="violet"
          action="View All"
          actionHref="/traffic_approval/companies"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            <MiniStat
              label="Total Registered"
              value={displayData.company.total}
              tone="blue"
              icon={Building2}
              loading={loading || slowLoading}
              href="/traffic_approval/companies"
            />
            <MiniStat
              label="Approved"
              value={displayData.company.approved}
              tone="emerald"
              icon={CheckCircle2}
              loading={loading || slowLoading}
              href="/traffic_approval/companies?tab=processed"
            />
            <MiniStat
              label="Pending"
              value={displayData.company.pending}
              tone="amber"
              icon={Clock}
              loading={loading || slowLoading}
              href="/traffic_approval/companies?tab=pending"
            />
            <MiniStat
              label="Rejected"
              value={displayData.company.rejected}
              tone="rose"
              icon={Ban}
              loading={loading || slowLoading}
              href="/traffic_approval/companies?tab=processed"
            />
            <MiniStat
              label="Blacklisted"
              value={displayData.blType.COMPANY}
              tone="red"
              icon={ShieldBan}
              loading={loading || slowLoading}
              href="/traffic_approval/blacklist"
            />
            <MiniStat
              label="Profile Updates"
              value={displayData.profileUpdates}
              tone="sky"
              icon={ClipboardList}
              loading={loading || slowLoading}
              href="/traffic_approval/companies?tab=profile_updates"
            />
          </div>
        </Panel>

        <Panel
          title="Bulk Pass"
          subtitle="Group pass applications"
          icon={Users}
          tone="indigo"
          action="View All"
          actionHref="/traffic_approval/bulk-pass"
        >
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mb-4">
            <MiniStat
              label="Total Applications"
              value={displayData.bulk.total}
              tone="indigo"
              icon={Layers}
              loading={loading || slowLoading}
              href="/traffic_approval/bulk-pass"
            />
            <MiniStat
              label="Pending"
              value={displayData.bulk.pending}
              tone="amber"
              icon={Clock}
              loading={loading || slowLoading}
              href="/traffic_approval/bulk-pass?tab=pending"
            />
            <MiniStat
              label="Approved"
              value={displayData.bulk.approved}
              tone="emerald"
              icon={CheckCircle2}
              loading={loading || slowLoading}
              href="/traffic_approval/bulk-pass?tab=approved"
            />
            <MiniStat
              label="Rejected"
              value={displayData.bulk.rejected}
              tone="rose"
              icon={XCircle}
              loading={loading || slowLoading}
              href="/traffic_approval/bulk-pass?tab=rejected"
            />
          </div>
          <div className="rounded-xl bg-indigo-50 border border-indigo-100 px-3 py-2 text-[10px] text-indigo-600 font-medium flex items-center gap-2">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            Bulk Pass API integration active
          </div>
        </Panel>
      </div>
      </>
      )}

      {/* MODAL 1: COMPANY REVENUE LEDGER DETAIL MODAL */}
      {activeModalCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-5xl max-h-[94vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="relative overflow-hidden bg-gradient-to-r from-[#0a1e4d] via-[#102456] to-[#1c1b5e] px-6 py-5 text-white shrink-0">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
              <div className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 rounded-full bg-orange-500/20 blur-2xl" />

              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shrink-0">
                    <Building2 className="h-6 w-6" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase tracking-widest text-orange-300">
                        Port Revenue &amp; Accounts Ledger
                      </span>
                      <span className="text-white/40">·</span>
                      <span className="text-[10px] font-bold text-blue-200/90 bg-white/10 px-2.5 py-0.5 rounded-full ring-1 ring-white/15">
                        {filterRange.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-300 bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                        <BadgeCheck className="h-3 w-3" />
                        Verified Port Entity
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-black text-white truncate tracking-tight mt-0.5">
                      {activeModalCompany.name}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => exportLedgerCSV(activeModalCompany)}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold ring-1 ring-white/20 transition-all cursor-pointer shadow-sm"
                    title="Export full ledger statement as CSV"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </button>
                  <button
                    onClick={() => {
                      setSelectedLedgerCompany(null);
                      setLedgerSearchQuery("");
                      setLedgerStatusFilter("ALL");
                      setLedgerModeFilter("ALL");
                      setLedgerActiveTab("transactions");
                      setExpandedPassId(null);
                    }}
                    className="rounded-2xl p-2 text-white/70 hover:text-white hover:bg-white/15 transition-all focus:outline-none cursor-pointer"
                    title="Close Ledger"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* 6 Key Financial & Volume KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5 mt-4 pt-3 border-t border-white/10 [&>div]:min-h-[60px]">
                <div className="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-inset ring-white/15">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200/80 block">
                    Total Net Revenue
                  </span>
                  <span className="text-lg sm:text-xl font-black text-emerald-400 tabular-nums">
                    {fmtMoney(activeModalCompany.total)}
                  </span>
                </div>

                <div className="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-inset ring-white/15">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200/80 block">
                      Account (HEP)
                    </span>
                    <span className="text-[10px] font-extrabold text-teal-300">
                      {companyFinancials.accountPct}%
                    </span>
                  </div>
                  <span className="text-base sm:text-lg font-black text-teal-300 tabular-nums">
                    {fmtMoney(activeModalCompany.accountTotal)}
                  </span>
                </div>

                <div className="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-inset ring-white/15">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200/80 block">
                      E-Cash Direct
                    </span>
                    <span className="text-[10px] font-extrabold text-violet-300">
                      {companyFinancials.ecashPct}%
                    </span>
                  </div>
                  <span className="text-base sm:text-lg font-black text-violet-300 tabular-nums">
                    {fmtMoney(activeModalCompany.ecashTotal)}
                  </span>
                </div>

                <div className="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-inset ring-white/15">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200/80 block">
                      Pass Volume
                    </span>
                    <span className="text-[10px] font-extrabold text-amber-300">
                      {activeModalCompany.approvalRate || 100}% Appr.
                    </span>
                  </div>
                  <span className="text-base sm:text-lg font-black text-white tabular-nums">
                    {activeModalCompany.passCount} Passes
                  </span>
                </div>

                <div className="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-inset ring-white/15">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200/80 block">
                    Registered Fleet
                  </span>
                  <span className="text-sm sm:text-base font-black text-white tabular-nums truncate block">
                    {activeModalCompany.persons}P ·{" "}
                    {activeModalCompany.vehicles}V
                  </span>
                </div>

                <div className="rounded-xl bg-white/10 px-3 py-2 ring-1 ring-inset ring-white/15">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200/80 block">
                    Avg Per Pass
                  </span>
                  <span className="text-base sm:text-lg font-black text-amber-300 tabular-nums">
                    {fmtMoney(activeModalCompany.avgPassAmount || 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex items-center justify-between px-6 pt-3 pb-0 bg-slate-50 border-b border-slate-200 shrink-0 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setLedgerActiveTab("transactions")}
                  className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-black border-b-2 transition-all cursor-pointer ${ledgerActiveTab === "transactions"
                    ? "border-orange-500 text-orange-600 bg-white shadow-sm rounded-t-xl"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                >
                  <Receipt className="h-4 w-4" />
                  Pass Transactions
                  <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-extrabold">
                    {activeModalCompany.passes?.length || 0}
                  </span>
                </button>

                <button
                  onClick={() => setLedgerActiveTab("financials")}
                  className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-black border-b-2 transition-all cursor-pointer ${ledgerActiveTab === "financials"
                    ? "border-orange-500 text-orange-600 bg-white shadow-sm rounded-t-xl"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                >
                  <BarChart3 className="h-4 w-4" />
                  Financial Statement
                </button>

                <button
                  onClick={() => setLedgerActiveTab("entities")}
                  className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-black border-b-2 transition-all cursor-pointer ${ledgerActiveTab === "entities"
                    ? "border-orange-500 text-orange-600 bg-white shadow-sm rounded-t-xl"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                >
                  <Users className="h-4 w-4" />
                  Fleet &amp; Personnel
                  <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-extrabold">
                    {activeCompanyEntities.persons.length +
                      activeCompanyEntities.vehicles.length}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-2 pb-2">
                <button
                  onClick={() => exportLedgerCSV(activeModalCompany)}
                  className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-500 text-white text-[11px] font-bold"
                >
                  <Download className="h-3 w-3" /> Export
                </button>
              </div>
            </div>

            {/* TAB CONTENT */}
            {ledgerActiveTab === "transactions" && (
              <div className="flex-1 flex flex-col min-h-0">
                {/* Search & Filter Bar */}
                <div className="flex items-center justify-between gap-3 px-6 py-3 bg-slate-50/80 border-b border-slate-200 flex-wrap shrink-0">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search by pass reference no, applicant, person, vehicle plate..."
                      value={ledgerSearchQuery}
                      onChange={(e) => setLedgerSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400/40"
                    />
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Status Filter */}
                    <div className="flex items-center rounded-xl bg-white p-0.5 border border-slate-200 text-[11px] font-bold">
                      {["ALL", "APPROVED", "PENDING", "REJECTED"].map((st) => (
                        <button
                          key={st}
                          onClick={() => setLedgerStatusFilter(st)}
                          className={`px-2 py-1 rounded-lg transition-colors cursor-pointer text-[10px] font-extrabold ${ledgerStatusFilter === st
                            ? "bg-[#0a1e4d] text-white shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                          {st === "ALL"
                            ? "All"
                            : st.charAt(0) + st.slice(1).toLowerCase()}
                        </button>
                      ))}
                    </div>

                    {/* Mode Filter */}
                    <div className="flex items-center rounded-xl bg-white p-0.5 border border-slate-200 text-[11px] font-bold">
                      <button
                        onClick={() => setLedgerModeFilter("ALL")}
                        className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer text-[10px] font-extrabold ${ledgerModeFilter === "ALL"
                          ? "bg-[#0a1e4d] text-white"
                          : "text-slate-600 hover:text-slate-900"
                          }`}
                      >
                        All Modes
                      </button>
                      <button
                        onClick={() => setLedgerModeFilter("ACCOUNT")}
                        className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer text-[10px] font-extrabold ${ledgerModeFilter === "ACCOUNT"
                          ? "bg-teal-600 text-white"
                          : "text-slate-600 hover:text-slate-900"
                          }`}
                      >
                        Account
                      </button>
                      <button
                        onClick={() => setLedgerModeFilter("ECASH")}
                        className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer text-[10px] font-extrabold ${ledgerModeFilter === "ECASH"
                          ? "bg-violet-600 text-white"
                          : "text-slate-600 hover:text-slate-900"
                          }`}
                      >
                        E-Cash
                      </button>
                    </div>

                    <span className="text-[10px] font-extrabold text-slate-500 bg-white px-2.5 py-1 rounded-xl border border-slate-200">
                      {filteredCompanyPasses.length} records
                    </span>
                  </div>
                </div>

                {/* Scrollable Transaction Ledger */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2.5">
                  {filteredCompanyPasses.length === 0 ? (
                    <div className="py-14 text-center text-slate-400">
                      <Receipt className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                      <p className="text-sm font-semibold">
                        No transactions match your search or filter
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Try resetting the status or mode filter
                      </p>
                    </div>
                  ) : (
                    filteredCompanyPasses.map((p, idx) => {
                      const isExpanded = expandedPassId === (p.id || idx);
                      return (
                        <div
                          key={p.id ?? idx}
                          className="rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all duration-150 overflow-hidden shadow-sm"
                        >
                          <div
                            onClick={() =>
                              setExpandedPassId(isExpanded ? null : p.id || idx)
                            }
                            className="flex items-center justify-between gap-3 p-3 sm:p-3.5 hover:bg-slate-50/80 cursor-pointer select-none transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 font-mono text-[11px] font-black shrink-0">
                                {idx + 1}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono font-black text-slate-900 text-xs tracking-tight">
                                    {p.referenceNo}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      copyToClipboard(p.referenceNo);
                                    }}
                                    className="text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors"
                                    title="Copy Reference Number"
                                  >
                                    {copiedRef === p.referenceNo ? (
                                      <Check className="h-3 w-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </button>
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-full font-extrabold text-[10px] border ${PASS_STATUS_TONE[p.status] ||
                                      "bg-slate-100 text-slate-600 border-slate-200"
                                      }`}
                                  >
                                    {p.status.replace(/_/g, " ")}
                                  </span>
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-full font-extrabold text-[10px] ${p.paymentMode === "E-CASH" ||
                                      p.paymentMode === "ECASH"
                                      ? "bg-violet-50 text-violet-700 border border-violet-200"
                                      : "bg-teal-50 text-teal-700 border border-teal-200"
                                      }`}
                                  >
                                    {p.paymentMode}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-400 font-medium mt-0.5 truncate">
                                  Submitted: {fmtDate(p.createdAt)}
                                  {p.applicantName
                                    ? ` · ${p.applicantName}`
                                    : ""}
                                  {p.email ? ` · ${p.email}` : ""}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                                <span className="inline-flex items-center gap-0.5 bg-blue-50 text-blue-700 px-2 py-0.5 rounded-lg border border-blue-100">
                                  <Users className="h-3 w-3" /> {p.personsCount}
                                  P
                                </span>
                                <span className="inline-flex items-center gap-0.5 bg-violet-50 text-violet-700 px-2 py-0.5 rounded-lg border border-violet-100">
                                  <Car className="h-3 w-3" /> {p.vehiclesCount}V
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-sm font-black text-emerald-600 tabular-nums bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl block">
                                  {fmtMoney(p.amount)}
                                </span>
                              </div>
                              <div className="text-slate-400 hover:text-slate-600">
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Expanded Detail Accordion */}
                          {isExpanded && (
                            <div className="px-4 py-3.5 bg-slate-50/70 border-t border-slate-100 text-xs animate-in slide-in-from-top-1 duration-150">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                                {/* Registered Persons */}
                                <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                                      <Users className="h-3 w-3 text-blue-600" />
                                      Personnel Authorized (
                                      {p.persons?.length || 0})
                                    </span>
                                    <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                                      Fee: {fmtMoney(p.personFee || 0)}
                                    </span>
                                  </div>
                                  {p.persons?.length > 0 ? (
                                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                                      {p.persons.map((psn, pi) => (
                                        <div
                                          key={pi}
                                          className="flex items-center justify-between text-[11px] p-1.5 rounded-lg bg-slate-50 border border-slate-100"
                                        >
                                          <div className="min-w-0">
                                            <p className="font-bold text-slate-800 truncate">
                                              {psn.name ||
                                                psn.fullName ||
                                                "Personnel"}
                                            </p>
                                            <p className="text-[10px] text-slate-400 truncate">
                                              {psn.designation || "Staff"} · ID:{" "}
                                              {psn.aadhaarNo ||
                                                psn.idNumber ||
                                                psn.documentNumber ||
                                                "Verified"}
                                            </p>
                                          </div>
                                          {psn.amount > 0 && (
                                            <span className="text-[10px] font-bold text-slate-700 tabular-nums">
                                              {fmtMoney(psn.amount)}
                                            </span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] text-slate-400 italic">
                                      No person entries
                                    </p>
                                  )}
                                </div>

                                {/* Registered Vehicles */}
                                <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                                      <Car className="h-3 w-3 text-violet-600" />
                                      Vehicles Authorized (
                                      {p.vehicles?.length || 0})
                                    </span>
                                    <span className="text-[10px] font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-md">
                                      Fee: {fmtMoney(p.vehicleFee || 0)}
                                    </span>
                                  </div>
                                  {p.vehicles?.length > 0 ? (
                                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                                      {p.vehicles.map((veh, vi) => (
                                        <div
                                          key={vi}
                                          className="flex items-center justify-between text-[11px] p-1.5 rounded-lg bg-slate-50 border border-slate-100"
                                        >
                                          <div className="min-w-0">
                                            <p className="font-bold text-slate-800 font-mono">
                                              {veh.vehicleNumber ||
                                                veh.registrationNumber ||
                                                veh.vehicleNo ||
                                                "Vehicle"}
                                            </p>
                                            <p className="text-[10px] text-slate-400 truncate">
                                              {veh.vehicleType || "Commercial"}{" "}
                                              {veh.driverName
                                                ? `· Driver: ${veh.driverName}`
                                                : ""}
                                            </p>
                                          </div>
                                          {veh.amount > 0 && (
                                            <span className="text-[10px] font-bold text-slate-700 tabular-nums">
                                              {fmtMoney(veh.amount)}
                                            </span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] text-slate-400 italic">
                                      No vehicle entries
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Purpose, Zone, and Action Strip */}
                              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/80 flex-wrap">
                                <div className="flex items-center gap-4 text-[11px] text-slate-500 flex-wrap">
                                  <span>
                                    <strong>Purpose:</strong> {p.purpose}
                                  </span>
                                  <span>
                                    <strong>Harbor Zone:</strong> {p.zone}
                                  </span>
                                  <span>
                                    <strong>Permit Type:</strong> {p.passType} (
                                    {p.validityType})
                                  </span>
                                </div>
                                <Link
                                  href={`/traffic_approval/passes`}
                                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-orange-600 hover:text-orange-700 transition-colors"
                                >
                                  Open In Pass Inspector{" "}
                                  <ArrowUpRight className="h-3 w-3" />
                                </Link>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: FINANCIAL STATEMENT & ANALYSIS */}
            {ledgerActiveTab === "financials" && (
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Payment Distribution */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <CreditCard className="h-4 w-4 text-blue-600" />
                        Settlement Mode Split
                      </h4>
                      <span className="text-[11px] font-extrabold text-slate-400">
                        Total {fmtMoney(activeModalCompany.total)}
                      </span>
                    </div>

                    {/* Dual Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
                        <div
                          style={{ width: `${companyFinancials.accountPct}%` }}
                          className="bg-teal-500 h-full transition-all"
                          title={`Account: ${companyFinancials.accountPct}%`}
                        />
                        <div
                          style={{ width: `${companyFinancials.ecashPct}%` }}
                          className="bg-violet-500 h-full transition-all"
                          title={`E-Cash: ${companyFinancials.ecashPct}%`}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                        <span className="flex items-center gap-1">
                          <span className="h-2 w-2 rounded-full bg-teal-500" />
                          Account Ledger ({companyFinancials.accountPct}%)
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="h-2 w-2 rounded-full bg-violet-500" />
                          E-Cash Counter ({companyFinancials.ecashPct}%)
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-100">
                        <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">
                          Account Invoiced
                        </span>
                        <span className="text-lg font-black text-teal-700 tabular-nums">
                          {fmtMoney(activeModalCompany.accountTotal)}
                        </span>
                        <p className="text-[10px] text-teal-600/80 mt-0.5">
                          Credit Ledger Dues
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-violet-50/60 border border-violet-100">
                        <span className="text-[10px] font-bold text-violet-800 uppercase tracking-wider block">
                          E-Cash Collections
                        </span>
                        <span className="text-lg font-black text-violet-700 tabular-nums">
                          {fmtMoney(activeModalCompany.ecashTotal)}
                        </span>
                        <p className="text-[10px] text-violet-600/80 mt-0.5">
                          Counter / Instant Dues
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Fee Classification */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <Calculator className="h-4 w-4 text-emerald-600" />
                        Fee Classification Breakdown
                      </h4>
                      <span className="text-[11px] font-extrabold text-slate-400">
                        Revenue Sources
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">
                            Person Passes
                          </span>
                          <span className="text-[10px] font-extrabold text-blue-700">
                            {companyFinancials.personSharePct}%
                          </span>
                        </div>
                        <span className="text-lg font-black text-blue-700 tabular-nums">
                          {fmtMoney(activeModalCompany.personPassFee || 0)}
                        </span>
                        <p className="text-[10px] text-blue-600/80 mt-0.5">
                          {activeModalCompany.persons} Authorized Persons
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-violet-50/60 border border-violet-100">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-violet-800 uppercase tracking-wider block">
                            Vehicle Passes
                          </span>
                          <span className="text-[10px] font-extrabold text-violet-700">
                            {companyFinancials.vehicleSharePct}%
                          </span>
                        </div>
                        <span className="text-lg font-black text-violet-700 tabular-nums">
                          {fmtMoney(activeModalCompany.vehiclePassFee || 0)}
                        </span>
                        <p className="text-[10px] text-violet-600/80 mt-0.5">
                          {activeModalCompany.vehicles} Fleet Vehicles
                        </p>
                      </div>
                    </div>

                    {/* Settlement Status */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-600">
                          Settled / Approved Passes:
                        </span>
                        <span className="font-black text-emerald-700 tabular-nums">
                          {fmtMoney(companyFinancials.approvedTotal)} (
                          {activeModalCompany.approvedCount || 0} passes)
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-600">
                          Under Review / Pending Passes:
                        </span>
                        <span className="font-black text-amber-700 tabular-nums">
                          {fmtMoney(companyFinancials.pendingTotal)} (
                          {activeModalCompany.pendingCount || 0} passes)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Port Certification Banner */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-[#0a1e4d] text-white flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                      <BadgeCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h5 className="font-black text-sm tracking-tight">
                        Chennai Port Authority · Pass Clearing Certified
                      </h5>
                      <p className="text-[11px] text-slate-300">
                        Automated ledger synchronization with Port Dues &amp;
                        HEP Harbor Permit Registry
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => exportLedgerCSV(activeModalCompany)}
                    className="px-3.5 py-1.5 rounded-xl bg-white text-[#0a1e4d] font-black text-xs hover:bg-slate-100 transition-colors shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Financial Statement
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: AUTHORIZED FLEET & PERSONNEL DIRECTORY */}
            {ledgerActiveTab === "entities" && (
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Personnel Section */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-blue-600" />
                        Authorized Personnel Directory (
                        {activeCompanyEntities.persons.length})
                      </h4>
                    </div>

                    {activeCompanyEntities.persons.length === 0 ? (
                      <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-400">
                        No registered personnel found for this company in{" "}
                        {filterRange.label}
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                        {activeCompanyEntities.persons.map((psn, pi) => (
                          <div
                            key={pi}
                            className="p-3 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-extrabold text-slate-900 truncate">
                                {psn.name}
                              </p>
                              <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                                {psn.designation} · ID: {psn.idProof}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                                  {psn.passRef}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {fmtDate(psn.date)}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full font-black text-[10px] border shrink-0 ${PASS_STATUS_TONE[psn.passStatus] ||
                                "bg-slate-100 text-slate-600 border-slate-200"
                                }`}
                            >
                              {psn.passStatus}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Vehicles Section */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <Car className="h-4 w-4 text-violet-600" />
                        Commercial Fleet Vehicles (
                        {activeCompanyEntities.vehicles.length})
                      </h4>
                    </div>

                    {activeCompanyEntities.vehicles.length === 0 ? (
                      <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-400">
                        No registered fleet vehicles found for this company in{" "}
                        {filterRange.label}
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                        {activeCompanyEntities.vehicles.map((veh, vi) => (
                          <div
                            key={vi}
                            className="p-3 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-mono font-black text-slate-900 text-sm">
                                {veh.plate}
                              </p>
                              <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                                {veh.type} · Driver: {veh.driver}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                                  {veh.passRef}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {fmtDate(veh.date)}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full font-black text-[10px] border shrink-0 ${PASS_STATUS_TONE[veh.passStatus] ||
                                "bg-slate-100 text-slate-600 border-slate-200"
                                }`}
                            >
                              {veh.passStatus}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-t border-slate-200 shrink-0 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Company:{" "}
                  <strong className="text-slate-800">
                    {activeModalCompany.name}
                  </strong>{" "}
                  · Total {activeModalCompany.passCount} Passes Recorded
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportLedgerCSV(activeModalCompany)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
                <Link
                  href="/traffic_approval/passes"
                  className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-md transition-colors flex items-center gap-1.5"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View in Passes Portal
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLedgerCompany(null);
                    setLedgerSearchQuery("");
                    setLedgerStatusFilter("ALL");
                    setLedgerModeFilter("ALL");
                    setLedgerActiveTab("transactions");
                    setExpandedPassId(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: FULL COMPANY REVENUE LEDGER DIRECTORY */}
      {showFullLedgerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="relative overflow-hidden bg-gradient-to-r from-[#0a1e4d] via-[#122863] to-[#1b1c5c] px-6 py-5 text-white shrink-0">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-lg shrink-0">
                    <Receipt className="h-5 w-5" strokeWidth={2.2} />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
                      Directory & Financial Ledger
                    </span>
                    <h3 className="text-xl font-black text-white tracking-tight">
                      All Companies Revenue Ledger
                    </h3>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowFullLedgerModal(false);
                    setAllCompaniesSearch("");
                  }}
                  className="rounded-2xl p-2 text-white/70 hover:text-white hover:bg-white/15 transition-all focus:outline-none cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative mt-4">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
                <input
                  type="text"
                  placeholder="Search companies by name..."
                  value={allCompaniesSearch}
                  onChange={(e) => setAllCompaniesSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-white/10 text-white placeholder-white/50 text-xs font-semibold ring-1 ring-inset ring-white/20 focus:outline-none focus:ring-2 focus:ring-orange-400/60"
                />
              </div>
            </div>

            {/* Ranked Company List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-2 divide-y divide-slate-100">
              {allCompaniesFiltered.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <Building2 className="h-10 w-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-semibold">
                    No companies match your search
                  </p>
                </div>
              ) : (
                allCompaniesFiltered.map((c, i) => (
                  <div
                    key={c.name}
                    onClick={() => {
                      setSelectedLedgerCompany(c);
                      setShowFullLedgerModal(false);
                      setLedgerSearchQuery("");
                      setLedgerStatusFilter("ALL");
                      setLedgerModeFilter("ALL");
                      setLedgerActiveTab("transactions");
                      setExpandedPassId(null);
                    }}
                    className="flex items-center justify-between gap-3 pt-2.5 first:pt-0 hover:bg-emerald-50/50 p-3 rounded-2xl transition-all cursor-pointer border border-transparent hover:border-emerald-200"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 font-mono text-xs font-black shrink-0">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-extrabold text-slate-800 text-xs truncate">
                          {c.name}
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                          {c.passCount} passes · {c.persons} Persons ·{" "}
                          {c.vehicles} Vehicles
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-black text-emerald-600 text-sm tabular-nums bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
                        {fmtMoney(c.total)}
                      </span>
                      <span className="text-[11px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-2.5 py-1 rounded-xl flex items-center gap-1 hover:bg-orange-100 transition-colors">
                        View Ledger <ChevronRight className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-t border-slate-200 shrink-0">
              <span className="text-xs font-bold text-slate-500">
                Showing {allCompaniesFiltered.length} of{" "}
                {displayData.hepRevenue.companyList.length} companies
              </span>
              <button
                onClick={() => setShowFullLedgerModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-300 transition-colors cursor-pointer"
              >
                Close Directory
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
