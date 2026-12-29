"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Calendar,
  X,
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
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Eye,
  BadgeCheck,
} from "lucide-react";
import InteractiveDots from "@/components/dashboard/InteractiveDots";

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
  "\u20B9" + num(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const fmtDate = (d) => {
  if (!d) return "\u2014";
  const dt = new Date(d);
  return isNaN(dt.getTime())
    ? "\u2014"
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
  if (mins == null) return "\u2014";
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};

const TONE = {
  blue: {
    border: "border-blue-500",
    grad: "from-blue-500 via-blue-600 to-indigo-600",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-blue-100",
    accent: "bg-white/40",
  },
  sky: {
    border: "border-sky-500",
    grad: "from-sky-400 via-sky-500 to-cyan-600",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-sky-100",
    accent: "bg-white/40",
  },
  emerald: {
    border: "border-emerald-500",
    grad: "from-emerald-500 via-emerald-600 to-teal-600",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-emerald-100",
    accent: "bg-white/40",
  },
  teal: {
    border: "border-teal-500",
    grad: "from-teal-500 via-teal-600 to-cyan-700",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-teal-100",
    accent: "bg-white/40",
  },
  amber: {
    border: "border-amber-500",
    grad: "from-amber-400 via-amber-500 to-orange-600",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-amber-100",
    accent: "bg-white/40",
  },
  orange: {
    border: "border-orange-500",
    grad: "from-orange-500 via-orange-600 to-amber-600",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-orange-100",
    accent: "bg-white/40",
  },
  red: {
    border: "border-red-500",
    grad: "from-red-500 via-red-600 to-rose-700",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-red-100",
    accent: "bg-white/40",
  },
  rose: {
    border: "border-rose-500",
    grad: "from-rose-500 via-rose-600 to-pink-700",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-rose-100",
    accent: "bg-white/40",
  },
  violet: {
    border: "border-violet-500",
    grad: "from-violet-500 via-violet-600 to-purple-700",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-violet-100",
    accent: "bg-white/40",
  },
  slate: {
    border: "border-slate-500",
    grad: "from-slate-500 via-slate-600 to-gray-700",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-slate-100",
    accent: "bg-white/40",
  },
  indigo: {
    border: "border-indigo-500",
    grad: "from-indigo-500 via-indigo-600 to-violet-700",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-indigo-100",
    accent: "bg-white/40",
  },
  cyan: {
    border: "border-cyan-500",
    grad: "from-cyan-500 via-cyan-600 to-sky-700",
    text: "text-white",
    chip: "bg-white/20 text-white",
    label: "text-cyan-100",
    accent: "bg-white/40",
  },
};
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
    <div className="flex items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-teal-50 px-3 py-7 ring-1 ring-emerald-100">
      <div className="flex items-center gap-3 rounded-2xl bg-white/90 p-2.5 pr-4 shadow-[0_14px_32px_-18px_rgba(16,185,129,0.55)] ring-1 ring-emerald-100">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/30">
          <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={2.4} />
        </span>
        <div className="min-w-0 text-left">
          <p className="text-[12px] font-black text-[#0a1e4d] leading-tight">All clear</p>
          <p className="text-[11px] font-semibold text-slate-500 leading-snug">{label}</p>
        </div>
      </div>
    </div>
  );
}

function SectionDivider({ label, icon: Icon }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3 pt-3 sm:pt-4 pb-2">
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

// Shared surface for every panel on the page.
const CARD =
  "rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-14px_rgba(15,23,42,0.14)]";

// Midnight-aurora themes (same recipe as the Traffic Approval dashboard).
const KPI_THEME = {
  indigo: {
    auroraA: "bg-indigo-600/60",
    auroraB: "bg-violet-500/35",
    card: "from-[#1e3a8a] via-[#3730a3] to-[#4c1d95] shadow-indigo-900/40 hover:shadow-indigo-700/50",
    icon: "text-blue-200",
    label: "text-blue-200/80",
    sub: "text-blue-200/70",
    bar: "from-blue-300 via-indigo-300 to-violet-300",
  },
  blue: {
    auroraA: "bg-blue-600/60",
    auroraB: "bg-sky-400/30",
    card: "from-[#0c4a6e] via-[#1d4ed8] to-[#3730a3] shadow-blue-900/40 hover:shadow-blue-700/50",
    icon: "text-sky-200",
    label: "text-sky-200/80",
    sub: "text-sky-200/70",
    bar: "from-sky-300 via-blue-300 to-indigo-300",
  },
  cyan: {
    auroraA: "bg-cyan-500/45",
    auroraB: "bg-blue-600/40",
    card: "from-[#164e63] via-[#0e7490] to-[#0369a1] shadow-cyan-900/40 hover:shadow-cyan-700/50",
    icon: "text-cyan-200",
    label: "text-cyan-200/80",
    sub: "text-cyan-200/70",
    bar: "from-cyan-300 via-sky-300 to-blue-300",
  },
  emerald: {
    auroraA: "bg-emerald-500/45",
    auroraB: "bg-cyan-500/30",
    card: "from-[#064e3b] via-[#0f766e] to-[#0e7490] shadow-emerald-900/40 hover:shadow-emerald-600/50",
    icon: "text-emerald-200",
    label: "text-emerald-200/80",
    sub: "text-emerald-200/70",
    bar: "from-emerald-300 via-teal-300 to-cyan-300",
  },
  green: {
    auroraA: "bg-green-500/45",
    auroraB: "bg-lime-400/25",
    card: "from-[#14532d] via-[#15803d] to-[#0f766e] shadow-green-900/40 hover:shadow-green-600/50",
    icon: "text-lime-200",
    label: "text-lime-200/80",
    sub: "text-green-100/70",
    bar: "from-lime-300 via-green-300 to-emerald-300",
  },
  amber: {
    auroraA: "bg-orange-500/55",
    auroraB: "bg-amber-400/30",
    card: "from-[#92400e] via-[#c2410c] to-[#b91c1c] shadow-orange-900/40 hover:shadow-orange-600/50",
    icon: "text-amber-200",
    label: "text-amber-200/80",
    sub: "text-orange-200/70",
    bar: "from-amber-300 via-orange-300 to-red-300",
  },
  red: {
    auroraA: "bg-red-600/55",
    auroraB: "bg-orange-500/30",
    card: "from-[#7f1d1d] via-[#b91c1c] to-[#9f1239] shadow-red-900/40 hover:shadow-red-600/50",
    icon: "text-red-200",
    label: "text-red-200/80",
    sub: "text-red-200/70",
    bar: "from-red-300 via-rose-300 to-pink-300",
  },
  crimson: {
    auroraA: "bg-rose-600/55",
    auroraB: "bg-fuchsia-600/35",
    card: "from-[#4c0519] via-[#881337] to-[#be123c] shadow-rose-950/40 hover:shadow-rose-700/50",
    icon: "text-rose-200",
    label: "text-rose-200/80",
    sub: "text-rose-200/70",
    bar: "from-rose-300 via-pink-300 to-fuchsia-300",
  },
  violet: {
    auroraA: "bg-violet-600/55",
    auroraB: "bg-fuchsia-500/30",
    card: "from-[#3b0764] via-[#6d28d9] to-[#4338ca] shadow-violet-900/40 hover:shadow-violet-700/50",
    icon: "text-violet-200",
    label: "text-violet-200/80",
    sub: "text-violet-200/70",
    bar: "from-violet-300 via-fuchsia-300 to-indigo-300",
  },
};

// Legacy tone names used throughout the page → midnight themes.
const TONE_TO_THEME = {
  navy: "blue",
  blue: "blue",
  indigo: "indigo",
  violet: "violet",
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
const themeOf = (tone) => KPI_THEME[TONE_TO_THEME[tone] || tone] || KPI_THEME.indigo;

// Bright gradient chips for light row cards.
const CHIP = {
  emerald: "from-emerald-500 to-teal-600 shadow-emerald-500/30",
  green: "from-emerald-500 to-teal-600 shadow-emerald-500/30",
  teal: "from-teal-500 to-cyan-600 shadow-teal-500/30",
  rose: "from-rose-500 to-pink-600 shadow-rose-500/30",
  red: "from-rose-500 to-red-600 shadow-rose-500/30",
  amber: "from-amber-400 to-orange-500 shadow-orange-500/30",
  orange: "from-orange-500 to-red-500 shadow-orange-500/30",
  sky: "from-sky-500 to-cyan-500 shadow-sky-500/30",
  cyan: "from-sky-500 to-cyan-500 shadow-sky-500/30",
  blue: "from-blue-500 to-indigo-600 shadow-blue-500/30",
  indigo: "from-indigo-500 to-violet-600 shadow-indigo-500/30",
  violet: "from-violet-500 to-fuchsia-600 shadow-violet-500/30",
  navy: "from-[#1e3a8a] to-[#0a1e4d] shadow-[#0a1e4d]/30",
};

/** Aurora blobs + interactive dots for a midnight surface (parent: relative isolate overflow-hidden). */
function Aurora({ tone = "indigo", dots = true, small = false }) {
  const t = themeOf(tone);
  return (
    <>
      <span aria-hidden className={`pointer-events-none absolute -left-10 -top-14 -z-10 ${small ? "h-24 w-32" : "h-40 w-56"} rounded-full ${t.auroraA} blur-3xl`} />
      <span aria-hidden className={`pointer-events-none absolute -right-10 -bottom-14 -z-10 ${small ? "h-24 w-28" : "h-36 w-48"} rounded-full ${t.auroraB} blur-3xl`} />
      {dots && <InteractiveDots spacing={small ? 13 : 16} size={small ? 0.9 : 1.1} influence={small ? 70 : 100} strength={small ? 18 : 28} glow={!small} />}
    </>
  );
}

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

/** Compact midnight stat tile with mouse-reactive dots. */
function MiniStat({
  label,
  value,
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
  const displayVal = typeof value === "string" ? value : money ? fmtMoney(value) : fmtNum(value);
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
        <p className={`relative ${valFontCls} font-black text-white mt-1.5 leading-none tracking-tight tabular-nums drop-shadow-sm break-all`}>{displayVal}</p>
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
  const Wrapper = href ? Link : "div";
  const wp = href ? { href } : {};
  return (
    <Wrapper
      {...wp}
      className={`group/row relative flex items-center justify-between gap-3 rounded-xl bg-slate-50/80 px-2.5 py-2 ring-1 ring-slate-100 transition-all duration-200 ${href ? "cursor-pointer hover:-translate-y-0.5 hover:bg-white hover:ring-slate-200 hover:shadow-[0_8px_20px_-12px_rgba(10,30,77,0.25)]" : ""}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${CHIP[tone] || CHIP.indigo} text-white shadow-md ring-1 ring-inset ring-white/20 shrink-0`}>
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </span>
        <span className="text-xs font-semibold text-slate-600 truncate">{label}</span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {loading ? (
          <div className="h-5 w-12 rounded bg-slate-200 animate-pulse" />
        ) : (
          <span className="text-base font-extrabold tabular-nums text-[#0a1e4d]">{money ? fmtMoney(value) : fmtNum(value)}</span>
        )}
        {href && (
          <ChevronRight className="h-3.5 w-3.5 text-slate-400 opacity-0 -translate-x-1 group-hover/row:opacity-100 group-hover/row:translate-x-0 transition-all duration-150" />
        )}
      </div>
    </Wrapper>
  );
}

// Pick a midnight theme from the legacy Tailwind gradient string a KPI passes in.
const themeFromGradient = (g = "") =>
  /violet|purple/.test(g) ? "violet"
    : /pink/.test(g) ? "crimson"
      : /rose|red/.test(g) ? "red"
        : /amber|orange/.test(g) ? "amber"
          : /emerald|teal/.test(g) ? "emerald"
            : /sky|cyan/.test(g) ? "cyan"
              : /blue|indigo/.test(g) ? "blue"
                : "indigo";

/** Executive KPI: midnight aurora card with interactive dots. */
function KpiCard({
  title,
  value,
  icon: Icon,
  gradient,
  href,
  chips,
  loading,
  isMoney = false,
}) {
  const t = KPI_THEME[themeFromGradient(gradient)] || KPI_THEME.indigo;
  const Wrapper = href ? Link : "div";
  const wp = href ? { href } : {};
  const display = isMoney ? fmtMoney(value) : fmtNum(value);
  const numCls = String(display).length > 9 ? "text-[24px] sm:text-[28px]" : String(display).length > 6 ? "text-[28px] sm:text-[32px]" : "text-[32px] sm:text-4xl";
  return (
    <Wrapper
      {...wp}
      className={`group relative isolate overflow-hidden rounded-2xl bg-[#070f2b] ${t.card} p-4 sm:p-5 text-white shadow-xl ring-1 ring-inset ring-white/15 min-h-[150px] sm:min-h-[160px] flex flex-col justify-between transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${href ? "cursor-pointer hover:-translate-y-1.5 hover:shadow-2xl" : ""}`}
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
          <span className={`text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider sm:tracking-widest ${t.label} leading-tight line-clamp-2`}>{title}</span>
        </div>
        {href && (
          <ArrowUpRight className="h-4 w-4 shrink-0 text-white/60 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
        )}
      </div>

      <div className="relative mt-3">
        {loading ? (
          <div className="h-9 w-20 rounded-lg bg-white/20 animate-pulse" />
        ) : (
          <p className={`${numCls} font-black text-white tracking-tight leading-none tabular-nums drop-shadow-md`}>{display}</p>
        )}
      </div>

      <div className="relative mt-3">
        {chips && !loading ? (
          <div className="flex flex-wrap gap-1.5">
            {chips.map((ch) => {
              const C = ch.icon;
              return (
                <span key={ch.label} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/90 ring-1 ring-inset ring-white/15 backdrop-blur">
                  <C className={`h-3 w-3 ${t.icon}`} strokeWidth={2.4} />
                  {fmtNum(ch.value)} {ch.label}
                </span>
              );
            })}
          </div>
        ) : (
          <div className="h-[18px]" />
        )}
        <div className="mt-2.5 h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <div className={`h-full w-full rounded-full bg-gradient-to-r ${t.bar}`} />
        </div>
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
    notified: 0,
    notifiedAmount: 0,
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
};

export default function TrafficManagerDashboard() {
  const router = useRouter();
  const [data, setData] = useState(EMPTY);
  const [baseLoading, setLoading] = useState(true);
  // Server-side stats for the selected period (null while "All Time").
  const [rangeStats, setRangeStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [showCustom, setShowCustom] = useState(false);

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
      const [dashStatsRes, passMineRes] = await Promise.all([
        g(`${AGENT_API}/pass-request/dashboard-stats`),
        g(`${AGENT_API}/pass-request/get-agent-pass-requests`, {
          limit: 1,
          page: 1,
          processedByMe: "true",
        }),
      ]);

      // ── Slow/static data: use cache or re-fetch ───────────────────────────
      let slowResults;
      if (needsSlowFetch) {
        slowResults = await Promise.allSettled([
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
          g(`${ADMIN_API}/overstay/stats`),
          g(`${ADMIN_API}/overstay/exception-requests`, { limit: 1, page: 1 }),
          g(`${ADMIN_API}/bulk-pass/queue`, { limit: 1, page: 1 }),
        ]);
        slowCache.current = slowResults;
        lastSlowFetch.current = nowMs;
      } else {
        slowResults = slowCache.current;
      }

      const [
        companyRes,
        profileRes,
        blStatsRes,
        blRecentRes,
        blPendingRes,
        overstayRes,
        overstayExcRes,
        bulkRes,
      ] = slowResults;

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

      const passMineCounts = passMineRes?.data?.counts || {};
      const companyCounts = val(companyRes, {}).counts || {};
      const profilePagination = val(profileRes, {}).pagination || {};

      // Build top companies from server-aggregated data
      const companyList = dCompanyList;
      const topCompanies = companyList.slice(0, 5).map((c) => ({
        name: c.name.length > 18 ? c.name.slice(0, 16) + "..." : c.name,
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

      // 4. Overstay — SQL-aggregated over every charge (/overstay/stats)
      const ovStats = val(overstayRes, {})?.data?.charges || {};
      const excData = val(overstayExcRes, {});
      const ovExc = num(
        excData.count ??
          excData.pagination?.totalRecords ??
          (excData.data || []).length,
      );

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
        "%c=== [TRAFFIC MANAGER EXECUTIVE DASHBOARD] FULL PORT REVENUE & STATISTICS ===",
        "background: #7c3aed; color: #fde68a; font-weight: bold; font-size: 12px; padding: 4px 8px; border-radius: 4px;",
      );
      console.log("[Pass Request Counts] (SQL-aggregated, full dataset):", dPass);
      console.log("[Revenue Summary] (SQL-aggregated, full dataset):", {
        "Total Revenue (All Passes)": `\u20B9 ${num(dRevenue.total).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        "Account (HEP)": `\u20B9 ${num(dRevenue.account).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        "E-Cash": `\u20B9 ${num(dRevenue.ecash).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        "Today's Revenue": `\u20B9 ${num(dRevenue.today).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        "This Month's Revenue": `\u20B9 ${num(dRevenue.month).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      });

      setData({
        pass: {
          pending: num(dPass.pending),
          processed: num(dPass.processed),
          total: num(dPass.total),
          rejected: num(dPass.rejected),
          reverted: num(dPass.reverted),
        },
        passMine: num(passMineCounts.processed),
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
          pending: num(ovStats.pending),
          paid: num(ovStats.paid),
          notified: num(ovStats.notified),
          exceptions: ovExc,
          pendingAmount: num(ovStats.totalPending),
          paidAmount: num(ovStats.totalCollected),
          notifiedAmount: num(ovStats.totalNotified),
          total: num(ovStats.total),
          todayPaid: num(ovStats.todayCollected),
          monthPaid: num(ovStats.monthCollected),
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
      });
      setLastUpdated(fmtDateTime());
      lastFetchTime.current = Date.now();
    } catch (err) {
      console.error("Dashboard fetchAll error:", err);
      toast.error("Failed to load dashboard. Please refresh.");
    } finally {
      setLoading(false);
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

  // Key for the selected period; null = All Time (served by fetchAll).
  const rangeKey =
    filterPeriod === "all" || (filterPeriod === "custom" && !(customFrom && customTo))
      ? null
      : `${filterPeriod}|${customFrom}|${customTo}`;

  // Fetch SQL-aggregated stats for the selected period. Re-runs when the
  // period changes and after every main refresh (lastUpdated) so the
  // filtered view stays as live as the All Time one.
  useEffect(() => {
    if (!rangeKey) return undefined;
    let cancelled = false;
    const headers = getAuthHeaders();
    const from = filterRange.from.toISOString();
    const to = filterRange.to.toISOString();
    Promise.allSettled([
      axios.get(`${AGENT_API}/pass-request/dashboard-stats`, { headers, params: { from, to } }),
      axios.get(`${ADMIN_API}/overstay/stats`, { headers, params: { date_from: from, date_to: to } }),
    ]).then(([dashRes, ovRes]) => {
      if (cancelled) return;
      const dash = dashRes.status === "fulfilled" ? dashRes.value.data : null;
      if (dash && !dash.range) {
        console.warn("[dashboard] user_service ignored the period filter — restart it to load the date-range support.");
      }
      setRangeStats({
        key: rangeKey,
        dash,
        ov: ovRes.status === "fulfilled" ? ovRes.value.data?.data?.charges || null : null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [rangeKey, filterRange, lastUpdated]);

  const rangeReady = !rangeKey || rangeStats?.key === rangeKey;
  const loading = baseLoading || !rangeReady;

  const displayData = useMemo(() => {
    const isAll = !rangeKey;
    const ds = (!isAll && rangeStats?.key === rangeKey && rangeStats.dash) || {};
    const ov = (!isAll && rangeStats?.key === rangeKey && rangeStats.ov) || {};
    const dPass = ds.pass || {};
    const dEnt = ds.entities || {};
    const dRev = ds.revenue || {};
    const dList = ds.pendingQueue?.list || [];
    const companyList = ds.companyList || [];

    const inRange = (dStr) => {
      if (!dStr) return false;
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return false;
      return d >= filterRange.from && d <= filterRange.to;
    };
    const filteredBlRecent = isAll
      ? data.blRecent
      : data.blRecent.filter((e) => inRange(e.createdAt));

    const pick = (all, filtered) => (isAll ? all : filtered);

    return {
      pass: {
        total: pick(data.pass.total, num(dPass.total)),
        pending: pick(data.pass.pending, num(dPass.pending)),
        processed: pick(data.pass.processed, num(dPass.processed)),
        reverted: pick(data.pass.reverted, num(dPass.reverted)),
        rejected: pick(data.pass.rejected, num(dPass.rejected)),
      },
      pendingQueue: {
        persons: pick(data.pendingQueue.persons, num(dEnt.pendingPersons)),
        vehicles: pick(data.pendingQueue.vehicles, num(dEnt.pendingVehicles)),
        companies: pick(data.pendingQueue.companies, num(ds.pendingQueue?.companies)),
        list: pick(data.pendingQueue.list, dList),
        counted: pick(data.pendingQueue.counted, dList.length),
      },
      processedQueue: {
        persons: pick(data.processedQueue.persons, num(dEnt.processedPersons)),
        vehicles: pick(data.processedQueue.vehicles, num(dEnt.processedVehicles)),
        counted: pick(data.processedQueue.counted, num(dPass.processed)),
        list: [],
      },
      hepRevenue: {
        total: pick(data.hepRevenue.total, num(dRev.total)),
        accountTotal: pick(data.hepRevenue.accountTotal, num(dRev.account)),
        ecashTotal: pick(data.hepRevenue.ecashTotal, num(dRev.ecash)),
        todayTotal: data.hepRevenue.todayTotal,
        monthTotal: data.hepRevenue.monthTotal,
        allTimeTotal: data.hepRevenue.total,
        totalPersons: pick(data.hepRevenue.totalPersons, num(dEnt.totalPersons)),
        totalVehicles: pick(data.hepRevenue.totalVehicles, num(dEnt.totalVehicles)),
        topCompanies: pick(
          data.hepRevenue.topCompanies,
          companyList.slice(0, 5).map((c) => ({
            name: c.name.length > 18 ? c.name.slice(0, 16) + "..." : c.name,
            fullName: c.name,
            value: c.total,
            passCount: c.passCount,
            persons: c.persons,
            vehicles: c.vehicles,
          })),
        ),
        companyList: pick(data.hepRevenue.companyList, companyList),
      },
      overstay: {
        total: pick(data.overstay.total, num(ov.total)),
        pending: pick(data.overstay.pending, num(ov.pending)),
        paid: pick(data.overstay.paid, num(ov.paid)),
        notified: pick(data.overstay.notified, num(ov.notified)),
        exceptions: data.overstay.exceptions,
        pendingAmount: pick(data.overstay.pendingAmount, num(ov.totalPending)),
        paidAmount: pick(data.overstay.paidAmount, num(ov.totalCollected)),
        notifiedAmount: pick(data.overstay.notifiedAmount, num(ov.totalNotified)),
        todayPaid: data.overstay.todayPaid,
        monthPaid: data.overstay.monthPaid,
        allTimePaid: data.overstay.paidAmount,
      },
      portActivity: {
        currentPeriod: pick(data.pass.total, num(dPass.total)),
        today: data.portActivity.today,
        week: data.portActivity.week,
        month: data.portActivity.month,
      },
      blRecent: filteredBlRecent,
      blPending: data.blPending,
      blType: data.blType,
      company: data.company,
      bulk: data.bulk,
      profileUpdates: data.profileUpdates,
      bl: data.bl,
      avgApprovalMins: isAll ? data.avgApprovalMins : (ds.avgApprovalMins ?? null),
    };
  }, [data, rangeKey, rangeStats, filterRange]);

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
    { key: "all", label: "All Time", icon: Globe },
    { key: "today", label: "Today", icon: Zap },
    { key: "week", label: "Last 7 Days", icon: CalendarDays },
    { key: "month", label: "This Month", icon: Calendar },
  ];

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

  return (
    <div className="relative space-y-5 font-sans text-slate-800 p-6 pb-8 bg-slate-50 min-h-screen">
      {/* HEADER STRIP */}
      <div className="relative isolate overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0a1e4d] via-[#12275f] to-[#1b1856] ring-1 ring-inset ring-white/15 px-4 py-4 sm:px-6 sm:py-5 text-white shadow-[0_12px_32px_-10px_rgba(10,30,77,0.65)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />
        <InteractiveDots spacing={18} influence={120} strength={32} />
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="pointer-events-none absolute left-1/3 -bottom-10 h-36 w-36 rounded-full bg-blue-500/15 blur-2xl" />

        <div className="relative flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              onClick={() => router.back()}
              title="Go back"
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-black ring-1 ring-inset ring-white/20 shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0 group"
            >
              <ArrowLeft className="h-4 w-4 text-orange-300 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back</span>
            </button>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/30 ring-1 ring-white/30 shrink-0">
              <BarChart3 className="h-6 w-6" strokeWidth={2.4} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-blue-200/70 hidden sm:inline">
                  Chennai Port Trust · Traffic Authority Division
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight mt-0.5">
                TRAFFIC MANAGER DASHBOARD
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/traffic_manager/companies"
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-bold text-white transition-all ring-1 ring-inset ring-white/15 shadow-sm"
            >
              <Building2 className="h-3.5 w-3.5 text-orange-300" />
              Operators
            </Link>
            <Link
              href="/traffic_manager/passes"
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-bold text-white transition-all ring-1 ring-inset ring-white/15 shadow-sm"
            >
              <FileText className="h-3.5 w-3.5 text-orange-300" />
              Pass Register
            </Link>
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 ring-1 ring-inset ring-white/15">
              <button
                onClick={() => fetchAll(true)}
                disabled={loading || refreshing}
                title="Refresh dashboard data"
                className="text-white/80 hover:text-white hover:scale-110 active:scale-95 transition-all disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading || refreshing ? "animate-spin text-orange-300" : ""}`}
                />
              </button>
              <div className="leading-tight">
                <span className="text-[10px] font-bold uppercase tracking-widest text-blue-200/70 block">
                  Last Synced
                </span>
                {lastUpdated ? (
                  <span className="text-[11px] font-bold text-white">
                    {lastUpdated}
                  </span>
                ) : (
                  <span className="text-[11px] text-white/60 animate-pulse">
                    Syncing...
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-r from-[#0a1e4d] via-[#112568] to-[#1a2f7a] shadow-[0_8px_28px_-8px_rgba(10,30,77,0.45)] ring-1 ring-inset ring-white/10">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
        <InteractiveDots spacing={16} influence={100} strength={26} />
        <div className="relative flex flex-wrap items-center gap-3 px-5 py-3.5">
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/20 ring-1 ring-orange-400/30 shadow-sm">
              <CalendarDays className="h-4 w-4 text-orange-300" />
            </span>
            <div className="leading-tight">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-blue-200/70">
                Dashboard Timeline
              </p>
              <p className="text-sm font-black text-white">Filter Period</p>
            </div>
          </div>
          <div className="h-8 w-px bg-white/15 shrink-0 hidden sm:block" />
          <div className="flex items-center gap-2 flex-wrap">
            {PERIOD_TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setFilterPeriod(t.key);
                  setShowCustom(false);
                }}
                className={`relative px-4 py-2 rounded-xl text-xs font-black tracking-wide transition-all duration-200 cursor-pointer select-none ${
                  filterPeriod === t.key && !showCustom
                    ? "bg-white text-[#0a1e4d] shadow-[0_4px_16px_rgba(255,255,255,0.25)] scale-105"
                    : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white ring-1 ring-inset ring-white/15"
                }`}
              >
                {filterPeriod === t.key && !showCustom && (
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-60" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500" />
                  </span>
                )}
                <t.icon className="mr-1.5 h-3.5 w-3.5 inline-block" />
                {t.label}
              </button>
            ))}
            <div className="h-6 w-px bg-white/15 shrink-0 hidden sm:block" />
            <button
              onClick={() => {
                setShowCustom((p) => !p);
                setFilterPeriod("custom");
              }}
              className={`px-4 py-2 rounded-xl text-xs font-black tracking-wide transition-all duration-200 flex items-center gap-2 cursor-pointer select-none ${
                showCustom
                  ? "bg-orange-500 text-white shadow-[0_4px_16px_rgba(249,115,22,0.5)] scale-105"
                  : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white ring-1 ring-inset ring-white/15"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Custom Range
            </button>
          </div>
          <div className="ml-auto shrink-0 flex items-center gap-2 bg-white/10 rounded-xl px-3 py-1.5 ring-1 ring-white/15">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-blue-200/70">
              Active:
            </span>
            <span className="text-xs font-black text-orange-300">
              {filterRange.label}
            </span>
          </div>
        </div>
        {showCustom && (
          <div className="relative border-t border-white/10 px-5 py-3 flex items-center gap-3 flex-wrap bg-white/5">
            <span className="text-[11px] font-bold text-blue-200/70 uppercase tracking-wider shrink-0">
              Select Dates:
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-white/60 uppercase">
                From
              </span>
              <input
                type="date"
                value={customFrom}
                max={customTo || undefined}
                onChange={(e) => {
                  setCustomFrom(e.target.value);
                  setFilterPeriod("custom");
                }}
                className="rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-orange-400/50 transition-all"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-white/60 uppercase">
                To
              </span>
              <input
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(e) => {
                  setCustomTo(e.target.value);
                  setFilterPeriod("custom");
                }}
                className="rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-orange-400/50 transition-all"
              />
            </div>
            {customFrom && customTo && (
              <button
                onClick={() => {
                  setCustomFrom("");
                  setCustomTo("");
                  setFilterPeriod("month");
                  setShowCustom(false);
                }}
                className="ml-2 px-3 py-1.5 rounded-xl text-[11px] font-bold text-rose-300 hover:bg-rose-500/30 border border-rose-400/30 transition-all cursor-pointer"
              >
                ✕ Clear
              </button>
            )}
          </div>
        )}
      </div>

      {/* — CRITICAL DECISIONS RIBBON — */}
      <div className="relative overflow-hidden rounded-2xl border border-rose-200/60 bg-gradient-to-r from-rose-50 via-orange-50 to-amber-50 p-4 shadow-sm">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 rounded-t-2xl" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-md shrink-0">
              <ShieldAlert className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.15em] text-rose-700">
                Pending Authorisation — Immediate Review Required
              </p>
              <p className="text-[11px] font-semibold text-slate-600">
                The following require Traffic Manager action and sign-off
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {[
              {
                href: "/traffic_manager/passes?tab=pending",
                label: `${displayData.pass.pending} Pass Applications`,
                icon: FileText,
                cls: "bg-amber-500 hover:bg-amber-600",
                urgent: displayData.pass.pending > 5,
              },
              {
                href: "/traffic_manager/companies?tab=pending",
                label: `${displayData.company.pending} Operator Approvals`,
                icon: Building2,
                cls: "bg-blue-600 hover:bg-blue-700",
                urgent: false,
              },
              {
                href: "/traffic_manager/blacklist",
                label: `${displayData.bl.pending_blacklist} Restriction Reviews`,
                icon: ShieldBan,
                cls: "bg-rose-600 hover:bg-rose-700",
                urgent: displayData.bl.pending_blacklist > 0,
              },
              {
                href: "/traffic_manager/overstay",
                label: `${displayData.overstay.pending} Overstay Dues`,
                icon: Timer,
                cls: "bg-violet-600 hover:bg-violet-700",
                urgent: false,
              },
            ].map((item) => {
              const I = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-2 px-3 py-1.5 rounded-xl ${item.cls} text-white text-xs font-black shadow-sm transition-all hover:scale-105`}
                >
                  {item.urgent && (
                    <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-300 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-yellow-400" />
                    </span>
                  )}
                  <I className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  <ChevronRight className="h-3 w-3 opacity-70" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* — SECTION NAV — */}
      <div className="sticky top-2 z-20 flex items-center gap-2 overflow-x-auto py-1 px-1 bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-md">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 pl-3 shrink-0 flex items-center gap-1">
          <Layers className="h-3 w-3 text-orange-500" />
          Jump To:
        </span>
        {[
          { id: "sec-overview", label: "Command Overview", icon: Sparkles },
          { id: "sec-revenue", label: "Revenue & Collections", icon: TrendingUp },
          {
            id: "sec-health",
            label: "Pass & Operator Status",
            icon: ClipboardCheck,
          },
          {
            id: "sec-security",
            label: "Security & Compliance",
            icon: ShieldBan,
          },
          { id: "sec-operations", label: "Port Operations", icon: Globe },
        ].map((sec) => {
          const Icon = sec.icon;
          return (
            <button
              key={sec.id}
              onClick={() => {
                const el = document.getElementById(sec.id);
                if (el)
                  el.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold text-slate-700 hover:text-[#0a1e4d] hover:bg-slate-100 transition-all shrink-0 cursor-pointer"
            >
              <Icon className="h-3.5 w-3.5 text-orange-500" />
              {sec.label}
            </button>
          );
        })}
      </div>

      {/* — EXECUTIVE OVERVIEW — Strategic KPIs — */}
      <div id="sec-overview">
        <SectionDivider label="Executive Overview" icon={Sparkles} />

        {/* Avg approval time banner */}
        <div className="relative isolate overflow-hidden mb-3 flex items-center justify-between gap-3 rounded-2xl bg-[#070f2b] px-4 py-3 sm:px-5 ring-1 ring-inset ring-white/10 shadow-xl">
          <Aurora tone="indigo" />
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 shrink-0">
              <Timer className="h-4 w-4 text-orange-300" />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-blue-200/70">
                Avg. Pass Processing Time
              </p>
              <p className={`text-lg font-black tabular-nums ${avgColor}`}>
                {fmtDuration(data.avgApprovalMins)}
              </p>
            </div>
            <div
              className={`h-2 w-2 rounded-full ${avgDot} animate-pulse ml-1`}
            />
          </div>
          <div className="hidden sm:flex items-center gap-6">
            {[
              {
                label: "Application Clearance Rate",
                value: `${Math.round(((displayData.pass.processed || 0) / (displayData.pass.total || 1)) * 100)}%`,
                color: "text-emerald-300",
              },
              {
                label: "Company Approval Rate",
                value: `${Math.round(((displayData.company.approved || 0) / (displayData.company.total || 1)) * 100)}%`,
                color: "text-blue-300",
              },
              {
                label: "Overstay Collection Rate",
                value:
                  displayData.overstay.total > 0
                    ? `${Math.round(((displayData.overstay.paid || 0) / (displayData.overstay.total || 1)) * 100)}%`
                    : "\u2014",
                color: "text-teal-300",
              },
            ].map((m) => (
              <div key={m.label} className="text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200/60">
                  {m.label}
                </p>
                <p className={`text-base font-black tabular-nums ${m.color}`}>
                  {m.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3">
          <KpiCard
            title="Total Revenue Collected"
            value={displayData.hepRevenue.total}
            icon={Wallet}
            gradient="from-emerald-500 to-teal-600"
            glow="shadow-emerald-500/30"
            href="/traffic_manager/revenue"
            isMoney
            loading={loading}
            chips={[
              {
                icon: PackageCheck,
                value: displayData.pass.total,
                label: "Passes",
              },
            ]}
          />
          {/* ── NEW: Passes Approved ── */}
          <KpiCard
            title="Passes Approved"
            value={displayData.pass.processed}
            icon={CheckCircle2}
            gradient="from-emerald-500 via-emerald-600 to-teal-600"
            glow="shadow-emerald-500/35"
            href="/traffic_manager/passes?tab=processed"
            loading={loading}
            chips={[
              {
                icon: Users,
                value: displayData.processedQueue?.persons ?? 0,
                label: "Persons",
              },
              {
                icon: Car,
                value: displayData.processedQueue?.vehicles ?? 0,
                label: "Vehicles",
              },
            ]}
          />
          {/* ── NEW: Passes Rejected ── */}
          <KpiCard
            title="Passes Rejected"
            value={displayData.pass.rejected}
            icon={XCircle}
            gradient="from-rose-500 via-rose-600 to-pink-700"
            glow="shadow-rose-500/35"
            href="/traffic_manager/passes"
            loading={loading}
            chips={[
              {
                icon: RotateCcw,
                value: displayData.pass.reverted,
                label: "Reverted",
              },
            ]}
          />
          <KpiCard
            title="Awaiting Clearance"
            value={displayData.pass.pending}
            icon={Clock}
            gradient="from-amber-500 to-orange-600"
            glow="shadow-amber-500/30"
            href="/traffic_manager/passes?tab=pending"
            loading={loading}
            chips={[
              {
                icon: Building2,
                value: displayData.pendingQueue.companies,
                label: "Operators",
              },
            ]}
          />
          <KpiCard
            title="Registered Operators"
            value={displayData.company.total}
            icon={Building2}
            gradient="from-violet-500 to-purple-600"
            glow="shadow-violet-500/30"
            href="/traffic_manager/companies"
            loading={loading}
            chips={[
              {
                icon: CheckCircle2,
                value: displayData.company.approved,
                label: "Verified",
              },
            ]}
          />
          <KpiCard
            title="Active Blacklist Entries"
            value={displayData.bl.active_blacklisted}
            icon={ShieldBan}
            gradient="from-rose-500 to-red-600"
            glow="shadow-rose-500/30"
            href="/traffic_manager/blacklist"
            loading={loading}
            chips={[
              {
                icon: Clock,
                value: displayData.bl.pending_blacklist,
                label: "Pending",
              },
            ]}
          />
          <KpiCard
            title="Overstay Dues"
            value={displayData.overstay.pendingAmount}
            icon={Timer}
            gradient="from-orange-500 to-amber-600"
            glow="shadow-orange-500/30"
            href="/traffic_manager/overstay"
            isMoney
            loading={loading}
            chips={[
              {
                icon: AlertTriangle,
                value: displayData.overstay.pending,
                label: "Cases",
              },
            ]}
          />
          <KpiCard
            title="Passes Cleared"
            value={displayData.pass.processed}
            icon={PackageCheck}
            gradient="from-blue-500 to-indigo-600"
            glow="shadow-blue-500/30"
            href="/traffic_manager/passes?tab=processed"
            loading={loading}
            chips={[
              {
                icon: Users,
                value: displayData.processedQueue?.persons ?? 0,
                label: "P",
              },
              {
                icon: Car,
                value: displayData.processedQueue?.vehicles ?? 0,
                label: "V",
              },
            ]}
          />
        </div>
      </div>

      {/* — 2. REVENUE INTELLIGENCE — */}
      <div id="sec-revenue">
        <SectionDivider label="Revenue & Financial Collections" icon={TrendingUp} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Panel
            title="HEP Pass Revenue & Collections"
            subtitle={`Payment mode breakdown (${filterRange.label})`}
            icon={TrendingUp}
            tone="emerald"
            action="View All Passes"
            actionHref="/traffic_manager/passes"
            className="lg:col-span-2"
          >
            {/* Payment mode & Entity split */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 mb-4">
              <MiniStat
                label="Account (HEP)"
                value={displayData.hepRevenue.accountTotal}
                tone="emerald"
                icon={Calculator}
                money
                loading={loading}
                href="/traffic_manager/revenue"
              />
              <MiniStat
                label="E-Cash"
                value={displayData.hepRevenue.ecashTotal}
                tone="violet"
                icon={Wallet}
                money
                loading={loading}
                href="/traffic_manager/revenue"
              />
              <MiniStat
                label="Total Entities"
                value={`${displayData.hepRevenue.totalPersons}P · ${displayData.hepRevenue.totalVehicles}V`}
                tone="blue"
                icon={Users}
                loading={loading}
                href="/traffic_manager/passes"
                sub={`${fmtNum(displayData.pass.total)} Pass Requests`}
              />
            </div>

            {/* Revenue collection efficiency bar */}
            <div className="relative isolate overflow-hidden mb-4 rounded-xl sm:rounded-2xl bg-[#070f2b] p-3 sm:p-3.5 text-white ring-1 ring-inset ring-white/10 shadow-lg">
              <Aurora tone="amber" />
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-white flex items-center gap-1.5 font-black">
                  <TrendingUp className="h-3.5 w-3.5 text-amber-300" />
                  Payment Mode Distribution
                </span>
                <span className="text-amber-200 font-black tabular-nums">
                  {fmtMoney(displayData.hepRevenue.total)} total
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10 flex gap-0.5">
                <div
                  style={{
                    width: `${Math.round(((displayData.hepRevenue.accountTotal || 0) / (displayData.hepRevenue.total || 1)) * 100)}%`,
                  }}
                  className="bg-gradient-to-r from-indigo-400 to-violet-400 rounded-full h-full transition-all duration-700"
                />
                <div
                  style={{
                    width: `${Math.round(((displayData.hepRevenue.ecashTotal || 0) / (displayData.hepRevenue.total || 1)) * 100)}%`,
                  }}
                  className="bg-gradient-to-r from-amber-300 to-orange-400 rounded-full h-full transition-all duration-700"
                />
              </div>
              <div className="flex items-center gap-4 text-[10.5px] text-white/75 mt-2 font-bold">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-indigo-400" />
                  Account (
                  {Math.round(
                    ((displayData.hepRevenue.accountTotal || 0) /
                      (displayData.hepRevenue.total || 1)) *
                      100,
                  )}
                  %)
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  E-Cash (
                  {Math.round(
                    ((displayData.hepRevenue.ecashTotal || 0) /
                      (displayData.hepRevenue.total || 1)) *
                      100,
                  )}
                  %)
                </span>
              </div>
            </div>

            {/* Top companies leaderboard */}
            {!loading && displayData.hepRevenue.companyList.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Revenue Contribution by Operator
                  </p>
                  <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    {fmtMoney(displayData.hepRevenue.total)} total
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-2xl bg-slate-50/80 p-1.5 ring-1 ring-slate-200/70">
                  {displayData.hepRevenue.companyList
                    .slice(0, 6)
                    .map((c, i) => {
                      const rankColors = [
                        "bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 text-amber-950 shadow-amber-400/40",
                        "bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400 text-slate-800 shadow-slate-400/40",
                        "bg-gradient-to-br from-orange-300 via-amber-600 to-orange-700 text-white shadow-orange-500/40",
                        "bg-gradient-to-br from-emerald-500 to-teal-600 text-white",
                        "bg-gradient-to-br from-blue-500 to-indigo-600 text-white",
                        "bg-gradient-to-br from-violet-500 to-purple-600 text-white",
                      ];
                      const leftBorders = [
                        "border-l-yellow-400",
                        "border-l-slate-400",
                        "border-l-orange-400",
                        "border-l-emerald-500",
                        "border-l-blue-500",
                        "border-l-violet-500",
                      ];
                      const pct = Math.round(
                        (c.total / (displayData.hepRevenue.total || 1)) * 100,
                      );
                      return (
                        <div
                          key={i}
                          className={`group/co relative flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-xl bg-white ring-1 ring-slate-100 shadow-[0_4px_12px_-10px_rgba(15,23,42,0.4)] text-xs transition-all duration-200 hover:-translate-y-0.5 hover:ring-emerald-200 ${leftBorders[i] ? "" : ""}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-black shadow-md ${rankColors[i] || "bg-slate-200 text-slate-600"}`}
                            >
                              {i + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="font-extrabold text-slate-800 truncate text-[11px]">
                                {c.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    style={{ width: `${pct}%` }}
                                    className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full transition-all duration-700"
                                  />
                                </div>
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {pct}%
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                {c.passCount} passes · {c.persons}P ·{" "}
                                {c.vehicles}V
                              </p>
                            </div>
                          </div>
                          <span className="font-black text-white tabular-nums shrink-0 text-[12px] sm:text-[13px] ml-1 bg-gradient-to-r from-emerald-500 to-teal-500 px-2 py-1 rounded-lg shadow-md shadow-emerald-500/25 ring-1 ring-inset ring-white/20">
                            {fmtMoney(c.total)}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
            {!loading && displayData.hepRevenue.companyList.length === 0 && (
              <EmptyRow label={`No pass revenue recorded for ${filterRange.label}.`} />
            )}
          </Panel>

          <Panel
            title="Overstay & Port Dues"
            icon={Timer}
            tone="teal"
            action="View Overstay"
            actionHref="/traffic_manager/overstay"
          >
            {/* Collection efficiency */}
            <div className="relative isolate overflow-hidden mb-3 rounded-xl sm:rounded-2xl bg-[#070f2b] p-3 sm:p-3.5 text-white ring-1 ring-inset ring-white/10 shadow-lg">
              <Aurora tone="emerald" />
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-white/85 text-[10.5px] font-black uppercase tracking-wider">
                  Dues Recovery Rate
                </span>
                <span className="text-teal-300 font-black text-sm">
                  {displayData.overstay.total > 0
                    ? `${Math.round(((displayData.overstay.paid || 0) / (displayData.overstay.total || 1)) * 100)}%`
                    : "\u2014"}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  style={{
                    width: `${displayData.overstay.total > 0 ? Math.round(((displayData.overstay.paid || 0) / (displayData.overstay.total || 1)) * 100) : 0}%`,
                  }}
                  className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-teal-400 transition-all duration-700"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5">
                <span>{displayData.overstay.paid} settled</span>
                <span>{displayData.overstay.pending} pending</span>
              </div>
            </div>

            <div className="space-y-2 mb-3">
              <IconStatRow
                label="Total Dues Collected"
                value={displayData.overstay.paidAmount}
                icon={CircleDollarSign}
                tone="emerald"
                money
                loading={loading}
                href="/traffic_manager/overstay"
              />
              <IconStatRow
                label="Pending Dues"
                value={displayData.overstay.pendingAmount}
                icon={AlertTriangle}
                tone="rose"
                money
                loading={loading}
                href="/traffic_manager/overstay"
              />
              <IconStatRow
                label="Waiver Requests"
                value={displayData.overstay.exceptions}
                icon={HelpCircle}
                tone="amber"
                loading={loading}
                href="/traffic_manager/overstay"
              />
              <IconStatRow
                label="Cases Settled"
                value={displayData.overstay.paid}
                icon={CheckCircle2}
                tone="sky"
                loading={loading}
                href="/traffic_manager/overstay"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 mt-3">
              {[
                {
                  label: "Today",
                  value: revBreakup[0]?.value,
                  grad: "from-[#92400e] via-[#c2410c] to-[#b91c1c]",
                  icon: Zap,
                },
                {
                  label: "This Month",
                  value: revBreakup[1]?.value,
                  grad: "from-[#064e3b] via-[#0f766e] to-[#0e7490]",
                  icon: Calendar,
                },
                {
                  label: "All Time",
                  value: revBreakup[2]?.value,
                  grad: "from-[#1e3a8a] via-[#3730a3] to-[#4c1d95]",
                  icon: Globe,
                },
              ].map((r) => (
                <div
                  key={r.label}
                  className={`relative isolate overflow-hidden flex items-center justify-between rounded-xl bg-gradient-to-r ${r.grad} px-3 py-2.5 shadow-lg ring-1 ring-inset ring-white/15`}
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                  <InteractiveDots spacing={13} size={0.9} influence={70} strength={18} glow={false} />
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/80 flex items-center gap-1.5">
                    <r.icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{r.label}</span>
                  </p>
                  {loading ? (
                    <div className="h-5 w-16 rounded bg-white/30 animate-pulse" />
                  ) : (
                    <p className="text-sm font-black text-white tabular-nums drop-shadow-sm">
                      {fmtMoney(r.value)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      {/* — 3. PASS & OPERATOR STATUS — */}
      <div id="sec-health">
        <SectionDivider label="Pass Application & Operator Status" icon={ClipboardCheck} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Pass Health */}
          <Panel
            title="Pass Application Status"
            subtitle={`Application status report — ${filterRange.label}`}
            icon={FileText}
            tone="blue"
            action="View Passes"
            actionHref="/traffic_manager/passes"
          >
            <div className="relative isolate overflow-hidden mb-4 rounded-xl sm:rounded-2xl bg-[#070f2b] p-3 sm:p-3.5 text-white ring-1 ring-inset ring-white/10 shadow-lg">
              <Aurora tone="amber" />
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-white flex items-center gap-1.5 font-black">
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-300" />
                  Application Clearance Rate
                </span>
                <span className="text-emerald-300 font-black text-lg tabular-nums">
                  {Math.round(
                    ((displayData.pass.processed || 0) /
                      (displayData.pass.total || 1)) *
                      100,
                  )}
                  %
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10 flex gap-0.5">
                <div
                  style={{
                    width: `${Math.round(((displayData.pass.processed || 0) / (displayData.pass.total || 1)) * 100)}%`,
                  }}
                  className="bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full h-full transition-all duration-700"
                />
                <div
                  style={{
                    width: `${Math.round(((displayData.pass.pending || 0) / (displayData.pass.total || 1)) * 100)}%`,
                  }}
                  className="bg-gradient-to-r from-amber-300 to-orange-400 rounded-full h-full transition-all duration-700"
                />
                <div
                  style={{
                    width: `${Math.round((((displayData.pass.rejected || 0) + (displayData.pass.reverted || 0)) / (displayData.pass.total || 1)) * 100)}%`,
                  }}
                  className="bg-gradient-to-r from-rose-400 to-fuchsia-500 rounded-full h-full transition-all duration-700"
                />
              </div>
              <div className="flex items-center justify-between flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-white/75 mt-2 font-bold">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />{" "}
                  Cleared ({displayData.pass.processed})
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />{" "}
                  Pending ({displayData.pass.pending})
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-400" />{" "}
                  Closed (
                  {displayData.pass.rejected + displayData.pass.reverted})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <MiniStat
                label="Total Applications"
                value={displayData.pass.total}
                tone="blue"
                icon={FileText}
                loading={loading}
                href="/traffic_manager/passes"
              />
              <MiniStat
                label="Approved"
                value={displayData.pass.processed}
                tone="emerald"
                icon={CheckCircle}
                loading={loading}
                href="/traffic_manager/passes?tab=processed"
              />
              <MiniStat
                label="Pending"
                value={displayData.pass.pending}
                tone="amber"
                icon={Clock}
                loading={loading}
                href="/traffic_manager/passes?tab=pending"
              />
              <MiniStat
                label="Rejected"
                value={displayData.pass.rejected}
                tone="rose"
                icon={XCircle}
                loading={loading}
                href="/traffic_manager/passes?tab=processed"
              />
              <MiniStat
                label="Reverted"
                value={displayData.pass.reverted}
                tone="violet"
                icon={RotateCcw}
                loading={loading}
                href="/traffic_manager/passes"
              />
              <MiniStat
                label="Bulk Applications"
                value={displayData.bulk.total}
                tone="indigo"
                icon={Layers}
                loading={loading}
                href="/traffic_manager/bulk-pass"
              />
            </div>

            {/* Key decision insight */}
            {!loading && displayData.pass.pending > 0 && (
              <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-amber-50 via-white to-white px-3 py-2.5 ring-1 ring-amber-200 shadow-[0_8px_20px_-14px_rgba(10,30,77,0.35)]">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <p className="text-[10px] font-bold text-amber-700">
                  {displayData.pass.pending} passes await approval —{" "}
                  {displayData.pendingQueue.persons} persons,{" "}
                  {displayData.pendingQueue.vehicles} vehicles across{" "}
                  {displayData.pendingQueue.companies} operators.
                </p>
                <Link
                  href="/traffic_manager/passes?tab=pending"
                  className="ml-auto shrink-0 text-[10px] font-black text-amber-700 hover:text-amber-800 underline"
                >
                  Review →
                </Link>
              </div>
            )}
          </Panel>

          {/* Company Health */}
          <Panel
            title="Operator Registration Status"
            subtitle="Registered operator compliance and approval status"
            icon={Building2}
            tone="violet"
            action="View All"
            actionHref="/traffic_manager/companies"
          >
            <div className="relative isolate overflow-hidden mb-4 rounded-xl sm:rounded-2xl bg-[#070f2b] p-3 sm:p-3.5 text-white ring-1 ring-inset ring-white/10 shadow-lg">
              <Aurora tone="indigo" />
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-slate-200 flex items-center gap-1.5">
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" />
                  Operator Approval Rate
                </span>
                <span className="text-emerald-300 font-black text-lg">
                  {Math.round(
                    ((displayData.company.approved || 0) /
                      (displayData.company.total || 1)) *
                      100,
                  )}
                  %
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10 flex">
                <div
                  style={{
                    width: `${Math.round(((displayData.company.approved || 0) / (displayData.company.total || 1)) * 100)}%`,
                  }}
                  className="bg-emerald-400 h-full transition-all duration-700"
                />
                <div
                  style={{
                    width: `${Math.round(((displayData.company.pending || 0) / (displayData.company.total || 1)) * 100)}%`,
                  }}
                  className="bg-amber-400 h-full transition-all duration-700"
                />
                <div
                  style={{
                    width: `${Math.round(((displayData.company.rejected || 0) / (displayData.company.total || 1)) * 100)}%`,
                  }}
                  className="bg-rose-500 h-full transition-all duration-700"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-300 mt-1.5 font-medium">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />{" "}
                  Approved ({displayData.company.approved})
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />{" "}
                  Pending ({displayData.company.pending})
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />{" "}
                  Rejected ({displayData.company.rejected})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <MiniStat
                label="Total Operators"
                value={displayData.company.total}
                tone="blue"
                icon={Building2}
                loading={loading}
                href="/traffic_manager/companies"
              />
              <MiniStat
                label="Approved"
                value={displayData.company.approved}
                tone="emerald"
                icon={CheckCircle2}
                loading={loading}
                href="/traffic_manager/companies?tab=processed"
              />
              <MiniStat
                label="Pending"
                value={displayData.company.pending}
                tone="amber"
                icon={Clock}
                loading={loading}
                href="/traffic_manager/companies?tab=pending"
              />
              <MiniStat
                label="Rejected"
                value={displayData.company.rejected}
                tone="rose"
                icon={Ban}
                loading={loading}
                href="/traffic_manager/companies?tab=processed"
              />
              <MiniStat
                label="Blacklisted"
                value={displayData.blType.COMPANY}
                tone="red"
                icon={ShieldBan}
                loading={loading}
                href="/traffic_manager/blacklist"
              />
              <MiniStat
                label="Profile Updates"
                value={displayData.profileUpdates}
                tone="sky"
                icon={ClipboardList}
                loading={loading}
                href="/traffic_manager/companies?tab=profile_updates"
              />
            </div>

            {!loading && displayData.company.pending > 0 && (
              <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-blue-50 via-white to-white px-3 py-2.5 ring-1 ring-blue-200 shadow-[0_8px_20px_-14px_rgba(10,30,77,0.35)]">
                <Building2 className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                <p className="text-[10px] font-bold text-blue-700">
                  {displayData.company.pending} operator registration(s) pending
                  approval.
                  {displayData.profileUpdates > 0
                    ? ` ${displayData.profileUpdates} profile updates need review.`
                    : ""}
                </p>
                <Link
                  href="/traffic_manager/companies?tab=pending"
                  className="ml-auto shrink-0 text-[10px] font-black text-blue-700 hover:text-blue-800 underline"
                >
                  Review →
                </Link>
              </div>
            )}
          </Panel>
        </div>
      </div>

      {/* — 4. SECURITY & COMPLIANCE — */}
      <div id="sec-security">
        <SectionDivider label="Security & Regulatory Compliance" icon={ShieldBan} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Blacklist Register */}
          <Panel
            title="Blacklist Register & Restrictions"
            subtitle="Active restrictions across all entity types"
            icon={ShieldBan}
            tone="red"
            action="View All"
            actionHref="/traffic_manager/blacklist"
          >
            {/* Security index */}
            <div className="relative isolate overflow-hidden mb-4 rounded-xl sm:rounded-2xl bg-[#070f2b] p-3 sm:p-3.5 text-white ring-1 ring-inset ring-white/10 shadow-lg">
              <Aurora tone="crimson" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-200/70">
                  Restriction Summary
                </span>
                <span className="text-rose-300 font-black text-lg">
                  {fmtNum(displayData.bl.active_blacklisted)} Active
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  {
                    label: "Companies",
                    value: displayData.blType.COMPANY,
                    color: "bg-red-400",
                  },
                  {
                    label: "Persons",
                    value: displayData.blType.PERSON,
                    color: "bg-rose-400",
                  },
                  {
                    label: "Drivers",
                    value: displayData.blType.DRIVER,
                    color: "bg-orange-400",
                  },
                  {
                    label: "Vehicles",
                    value: displayData.blType.VEHICLE,
                    color: "bg-amber-400",
                  },
                ].map((t) => (
                  <div key={t.label} className="text-center">
                    <div className="text-lg font-black tabular-nums text-white">
                      {loading ? "\u2014" : fmtNum(t.value)}
                    </div>
                    <div
                      className={`h-1 w-full rounded-full ${t.color} mt-1 mb-1 opacity-70`}
                    />
                    <div className="text-[8px] font-bold text-slate-300 uppercase tracking-wide">
                      {t.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <MiniStat
                label="Companies"
                value={displayData.blType.COMPANY}
                tone="red"
                icon={Building2}
                loading={loading}
                href="/traffic_manager/blacklist"
              />
              <MiniStat
                label="Persons"
                value={displayData.blType.PERSON}
                tone="rose"
                icon={Users}
                loading={loading}
                href="/traffic_manager/blacklist"
              />
              <MiniStat
                label="Drivers"
                value={displayData.blType.DRIVER}
                tone="orange"
                icon={UserCircle}
                loading={loading}
                href="/traffic_manager/blacklist"
              />
              <MiniStat
                label="Vehicles"
                value={displayData.blType.VEHICLE}
                tone="amber"
                icon={Car}
                loading={loading}
                href="/traffic_manager/blacklist"
              />
              <MiniStat
                label="Unblock Pending"
                value={displayData.bl.pending_unblacklist}
                tone="blue"
                icon={HelpCircle}
                loading={loading}
                href="/traffic_manager/blacklist"
              />
              <MiniStat
                label="Total Active"
                value={displayData.bl.active_blacklisted}
                tone="red"
                icon={ShieldBan}
                loading={loading}
                href="/traffic_manager/blacklist"
              />
            </div>

            {!loading && displayData.bl.pending_blacklist > 0 && (
              <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-rose-50 via-white to-white px-3 py-2.5 ring-1 ring-rose-200 shadow-[0_8px_20px_-14px_rgba(10,30,77,0.35)]">
                <ShieldBan className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                <p className="text-[10px] font-bold text-rose-700">
                  {displayData.bl.pending_blacklist} blacklist requests pending
                  your decision.
                  {displayData.bl.pending_unblacklist > 0
                    ? ` ${displayData.bl.pending_unblacklist} unblock requests also pending.`
                    : ""}
                </p>
                <Link
                  href="/traffic_manager/blacklist"
                  className="ml-auto shrink-0 text-[10px] font-black text-rose-700 hover:text-rose-800 underline"
                >
                  Review →
                </Link>
              </div>
            )}
          </Panel>

          {/* Overstay & Penalties */}
          <Panel
            title="Overstay & Penalty Register"
            subtitle="Port fee compliance and outstanding dues recovery"
            icon={Timer}
            tone="orange"
            action="Manage"
            actionHref="/traffic_manager/overstay"
          >
            <div className="relative isolate overflow-hidden mb-4 rounded-xl sm:rounded-2xl bg-[#070f2b] p-3 sm:p-3.5 text-white ring-1 ring-inset ring-white/10 shadow-lg">
              <Aurora tone="amber" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-200/70">
                  Dues Recovery Status
                </span>
                <span className="text-teal-300 font-black">
                  {displayData.overstay.total > 0
                    ? `${Math.round(((displayData.overstay.paid || 0) / (displayData.overstay.total || 1)) * 100)}% Settled`
                    : "No cases"}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10 flex">
                <div
                  style={{
                    width: `${displayData.overstay.total > 0 ? Math.round(((displayData.overstay.paid || 0) / (displayData.overstay.total || 1)) * 100) : 0}%`,
                  }}
                  className="bg-teal-400 h-full transition-all duration-700"
                />
                <div
                  style={{
                    width: `${displayData.overstay.total > 0 ? Math.round(((displayData.overstay.pending || 0) / (displayData.overstay.total || 1)) * 100) : 0}%`,
                  }}
                  className="bg-rose-400 h-full transition-all duration-700"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-300 mt-1.5">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />{" "}
                  Settled ({displayData.overstay.paid})
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />{" "}
                  Pending ({displayData.overstay.pending})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <MiniStat
                label="Dues Collected"
                value={displayData.overstay.paidAmount}
                tone="emerald"
                icon={CircleDollarSign}
                money
                loading={loading}
                href="/traffic_manager/overstay"
              />
              <MiniStat
                label="Dues Outstanding"
                value={displayData.overstay.pendingAmount}
                tone="rose"
                icon={AlertTriangle}
                money
                loading={loading}
                href="/traffic_manager/overstay"
              />
              <MiniStat
                label="Waiver Requests"
                value={displayData.overstay.exceptions}
                tone="amber"
                icon={HelpCircle}
                loading={loading}
                href="/traffic_manager/overstay"
              />
              <MiniStat
                label="Total Cases"
                value={displayData.overstay.total}
                tone="sky"
                icon={Timer}
                loading={loading}
                href="/traffic_manager/overstay"
              />
            </div>

            {!loading && displayData.overstay.pendingAmount > 0 && (
              <div className="flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-50 via-white to-white px-3 py-2.5 ring-1 ring-orange-200 shadow-[0_8px_20px_-14px_rgba(10,30,77,0.35)]">
                <AlertTriangle className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                <p className="text-[10px] font-bold text-orange-700">
                  {fmtMoney(displayData.overstay.pendingAmount)} in outstanding
                  overstay dues across {displayData.overstay.pending} open
                  cases.
                </p>
                <Link
                  href="/traffic_manager/overstay"
                  className="ml-auto shrink-0 text-[10px] font-black text-orange-700 hover:text-orange-800 underline"
                >
                  Settle →
                </Link>
              </div>
            )}
          </Panel>
        </div>
      </div>

      {/* — 5. OPERATIONS SUMMARY — */}
      <div id="sec-operations">
        <SectionDivider label="Operations Summary" icon={Globe} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Port Pass Transaction Volume */}
          <Panel
            title="Port Pass Transaction Volume"
            subtitle="Volume of pass submissions by period"
            icon={Activity}
            tone="cyan"
            action="View Passes"
            actionHref="/traffic_manager/passes"
          >
            <div className="grid grid-cols-1 gap-2.5">
              {[
                {
                  label: "Today",
                  value: displayData.portActivity.today,
                  icon: Zap,
                  grad: "from-[#92400e] via-[#c2410c] to-[#b91c1c]",
                  shadow: "shadow-orange-400/25",
                },
                {
                  label: "Last 7 Days",
                  value: displayData.portActivity.week,
                  icon: BarChart3,
                  grad: "from-[#0c4a6e] via-[#1d4ed8] to-[#3730a3]",
                  shadow: "shadow-blue-500/25",
                },
                {
                  label: "This Month",
                  value: displayData.portActivity.month,
                  icon: Calendar,
                  grad: "from-[#064e3b] via-[#0f766e] to-[#0e7490]",
                  shadow: "shadow-emerald-500/25",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`relative isolate overflow-hidden flex items-center justify-between rounded-xl bg-gradient-to-r ${item.grad} shadow-lg ${item.shadow} px-3.5 py-3 sm:px-4 ring-1 ring-inset ring-white/15`}
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                  <InteractiveDots spacing={13} size={0.9} influence={70} strength={18} glow={false} />
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20 shrink-0"><item.icon className="h-3.5 w-3.5 text-white" /></span>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/80">
                      {item.label}
                    </p>
                  </div>
                  {loading ? (
                    <div className="h-6 w-12 rounded bg-white/30 animate-pulse" />
                  ) : (
                    <p className="text-xl font-black text-white tabular-nums drop-shadow-sm">
                      {fmtNum(item.value)}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <MiniStat
                label="Persons Processed"
                value={displayData.processedQueue.persons}
                tone="blue"
                icon={Users}
                loading={loading}
              />
              <MiniStat
                label="Vehicles Processed"
                value={displayData.processedQueue.vehicles}
                tone="violet"
                icon={Car}
                loading={loading}
              />
            </div>
          </Panel>

          {/* Bulk Pass */}
          <Panel
            title="Group Pass Application Status"
            subtitle="Status of group pass applications submitted"
            icon={Users}
            tone="indigo"
            action="View All"
            actionHref="/traffic_manager/bulk-pass"
          >
            <div className="relative isolate overflow-hidden mb-3 rounded-xl sm:rounded-2xl bg-[#070f2b] p-3 sm:p-3.5 text-white ring-1 ring-inset ring-white/10 shadow-lg">
              <Aurora tone="violet" />
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-200/70">
                  Group Pass Approval Rate
                </span>
                <span className="text-indigo-300 font-black">
                  {displayData.bulk.total > 0
                    ? `${Math.round(((displayData.bulk.approved || 0) / (displayData.bulk.total || 1)) * 100)}%`
                    : "\u2014"}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10 flex">
                <div
                  style={{
                    width: `${displayData.bulk.total > 0 ? Math.round(((displayData.bulk.approved || 0) / (displayData.bulk.total || 1)) * 100) : 0}%`,
                  }}
                  className="bg-indigo-400 h-full transition-all duration-700"
                />
                <div
                  style={{
                    width: `${displayData.bulk.total > 0 ? Math.round(((displayData.bulk.pending || 0) / (displayData.bulk.total || 1)) * 100) : 0}%`,
                  }}
                  className="bg-amber-400 h-full transition-all duration-700"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5">
                <span>{displayData.bulk.approved} approved</span>
                <span>{displayData.bulk.pending} pending</span>
                <span>{displayData.bulk.rejected} rejected</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <MiniStat
                label="Total Applications"
                value={displayData.bulk.total}
                tone="indigo"
                icon={Layers}
                loading={loading}
                href="/traffic_manager/bulk-pass"
              />
              <MiniStat
                label="Pending"
                value={displayData.bulk.pending}
                tone="amber"
                icon={Clock}
                loading={loading}
                href="/traffic_manager/bulk-pass?tab=pending"
              />
              <MiniStat
                label="Approved"
                value={displayData.bulk.approved}
                tone="emerald"
                icon={CheckCircle2}
                loading={loading}
                href="/traffic_manager/bulk-pass?tab=approved"
              />
              <MiniStat
                label="Rejected"
                value={displayData.bulk.rejected}
                tone="rose"
                icon={XCircle}
                loading={loading}
                href="/traffic_manager/bulk-pass?tab=rejected"
              />
            </div>
          </Panel>

          {/* Quick Links / Reports */}
          <Panel
            title="Management Module Directory"
            subtitle="Direct access to operational management modules"
            icon={BarChart3}
            tone="navy"
          >
            <div className="space-y-2">
              {[
                {
                  href: "/traffic_manager/revenue",
                  label: "Revenue Report",
                  sub: `${fmtMoney(displayData.hepRevenue.total)} collected`,
                  icon: TrendingUp,
                  color: "bg-emerald-50 border-emerald-200 text-emerald-700",
                  icolor: "emerald",
                },
                {
                  href: "/traffic_manager/passes",
                  label: "Pass Register",
                  sub: `${displayData.pass.total} total · ${displayData.pass.pending} pending`,
                  icon: FileText,
                  color: "bg-blue-50 border-blue-200 text-blue-700",
                  icolor: "blue",
                },
                {
                  href: "/traffic_manager/companies",
                  label: "Operator Registration Registry",
                  sub: `${displayData.company.total} registered · ${displayData.company.approved} verified`,
                  icon: Building2,
                  color: "bg-violet-50 border-violet-200 text-violet-700",
                  icolor: "violet",
                },
                {
                  href: "/traffic_manager/blacklist",
                  label: "Blacklist & Restrictions Register",
                  sub: `${displayData.bl.active_blacklisted} active · ${displayData.bl.pending_blacklist} pending`,
                  icon: ShieldBan,
                  color: "bg-rose-50 border-rose-200 text-rose-700",
                  icolor: "rose",
                },
                {
                  href: "/traffic_manager/overstay",
                  label: "Overstay Management",
                  sub: `${fmtMoney(displayData.overstay.pendingAmount)} outstanding`,
                  icon: Timer,
                  color: "bg-orange-50 border-orange-200 text-orange-700",
                  icolor: "orange",
                },
                {
                  href: "/traffic_manager/bulk-pass",
                  label: "Group Pass Application Register",
                  sub: `${displayData.bulk.total} applications · ${displayData.bulk.pending} need review`,
                  icon: Layers,
                  color: "bg-indigo-50 border-indigo-200 text-indigo-700",
                  icolor: "indigo",
                },
              ].map((item) => {
                const I = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-center justify-between gap-3 rounded-xl bg-slate-50/80 px-2.5 py-2 text-[#0a1e4d] ring-1 ring-slate-100 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:ring-slate-200 hover:shadow-[0_8px_20px_-12px_rgba(10,30,77,0.25)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${CHIP[item.icolor]} text-white shadow-md shrink-0 transition-transform group-hover:rotate-[-8deg]`}>
                        <I className="h-4 w-4" strokeWidth={2.2} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12px] font-extrabold truncate">
                          {item.label}
                        </p>
                        <p className="text-[10.5px] font-medium text-slate-500 truncate">
                          {item.sub}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 opacity-40 group-hover:opacity-80 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </Link>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
