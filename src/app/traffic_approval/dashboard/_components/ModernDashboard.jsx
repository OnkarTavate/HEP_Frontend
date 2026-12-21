"use client";

/**
 * "Modern" view of the Traffic – Pass Operational Section dashboard.
 *
 * Pure presentation: it receives the same filtered `displayData` the classic
 * view renders, so period / shift filters, refresh and the company-ledger
 * modal all keep working when the user switches views.
 *
 * Motion lives in globals.css under `.tm-modern` (rise-in, ring spin-in,
 * sparkline draw, floating aurora, sheen) and is disabled for
 * prefers-reduced-motion.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  CalendarRange,
  Car,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  FileText,
  Flame,
  Gauge,
  Landmark,
  Layers,
  ShieldBan,
  Sparkles,
  Timer,
  TrendingDown,
  TrendingUp,
  Truck,
  UserCircle,
  Users,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import InteractiveDots from "@/components/dashboard/InteractiveDots";

/* ── formatting ─────────────────────────────────────────────────────────── */
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const fmtNum = (v) => Math.round(num(v)).toLocaleString("en-IN");
const fmtMoney = (v) => "₹" + Math.round(num(v)).toLocaleString("en-IN");
const fmtCompact = (v) => {
  const n = num(v);
  if (n >= 1e7) return "₹" + (n / 1e7).toFixed(n >= 1e8 ? 0 : 1) + "Cr";
  if (n >= 1e5) return "₹" + (n / 1e5).toFixed(n >= 1e6 ? 0 : 1) + "L";
  if (n >= 1e3) return "₹" + (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "K";
  return "₹" + Math.round(n);
};
const pctOf = (part, whole) => (num(whole) > 0 ? (num(part) / num(whole)) * 100 : 0);
const fmtDuration = (mins) => {
  if (mins == null) return "—";
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};
const dayLabel = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return isNaN(d.getTime()) ? String(iso || "") : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};
const ageMins = (d) => {
  const t = d ? new Date(d).getTime() : NaN;
  return isNaN(t) ? null : Math.max(0, Math.round((Date.now() - t) / 60000));
};
const timeAgo = (d) => {
  const mins = ageMins(d);
  if (mins == null) return "—";
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  return days < 30 ? `${days}d ago` : new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};
const initials = (name = "") =>
  String(name)
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "—";
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

/* ── count-up number ────────────────────────────────────────────────────── */
function CountUp({ value, format = fmtNum, duration = 1000 }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const to = num(value);
    const start = from.current;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const p = reduce ? 1 : Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      setShown(start + (to - start) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{format(shown)}</>;
}

/* ── building blocks ────────────────────────────────────────────────────── */
const PAD = "p-4 sm:p-5";
const SURFACE =
  "tm-rise relative overflow-hidden rounded-[20px] sm:rounded-3xl xl:rounded-[28px] bg-white ring-1 ring-slate-200/70 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_22px_44px_-30px_rgba(15,23,42,0.4)]";
const delay = (ms) => ({ animationDelay: `${ms}ms` });

function Shimmer({ className = "" }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} />;
}

/** Big numbered section kicker: "01  Today at a glance ─────" */
function Kicker({ n, title, hint, accent = "from-orange-500 to-amber-400" }) {
  return (
    <div className="tm-rise flex items-end gap-3 px-1 pt-2">
      <span className={`bg-gradient-to-br ${accent} bg-clip-text text-[30px] sm:text-[40px] font-black leading-[0.8] tracking-tighter text-transparent tabular-nums`}>
        {n}
      </span>
      <div className="min-w-0 pb-0.5">
        <h2 className="text-[15px] sm:text-[17px] font-black tracking-tight text-[#0a1e4d] leading-none">{title}</h2>
        {hint && <p className="mt-1 text-[11.5px] font-medium text-slate-500 leading-tight truncate">{hint}</p>}
      </div>
      <span className="mb-1.5 h-px flex-1 bg-gradient-to-r from-slate-300 via-slate-200 to-transparent" />
    </div>
  );
}

/**
 * Card header band: midnight aurora + interactive dots, bleeding to the card
 * edges. The parent card must use the shared `PAD` padding so the negative
 * margins line up at every breakpoint.
 */
function CardHead({ icon: Icon, tint, glow = ["bg-indigo-600/55", "bg-orange-500/35"], title, subtitle, action, href, onAction, right }) {
  const btnCls =
    "group/a relative inline-flex items-center gap-1 shrink-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-md shadow-orange-500/30 ring-1 ring-inset ring-white/25 transition-transform hover:-translate-y-0.5";
  return (
    <div className="relative isolate -mx-4 -mt-4 flex items-center justify-between gap-3 overflow-hidden bg-[#070f2b] px-4 py-3.5 sm:-mx-5 sm:-mt-5 sm:px-5 sm:py-4">
      <span aria-hidden className={`pointer-events-none absolute -left-10 -top-16 -z-10 h-40 w-56 rounded-full ${glow[0]} blur-3xl`} />
      <span aria-hidden className={`pointer-events-none absolute -right-10 -bottom-16 -z-10 h-36 w-48 rounded-full ${glow[1]} blur-3xl`} />
      <InteractiveDots spacing={16} influence={90} strength={26} />
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      <div className="relative flex items-center gap-3 min-w-0">
        <span className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br text-white shadow-lg ring-1 ring-inset ring-white/25 shrink-0 ${tint}`}>
          <Icon className="h-[18px] w-[18px] sm:h-5 sm:w-5" strokeWidth={2.3} />
        </span>
        <div className="min-w-0">
          <h3 className="text-[15px] sm:text-[16px] font-black tracking-tight text-white leading-tight line-clamp-2 sm:line-clamp-1">{title}</h3>
          {subtitle && <p className="text-[11px] sm:text-[11.5px] font-medium text-white/60 leading-snug mt-0.5 line-clamp-2 sm:line-clamp-1">{subtitle}</p>}
        </div>
      </div>
      {right && <div className="relative shrink-0">{right}</div>}
      {action && href && (
        <Link href={href} className={btnCls}>
          {action}
          <ArrowRight className="h-3 w-3 transition-transform group-hover/a:translate-x-0.5" />
        </Link>
      )}
      {action && onAction && (
        <button type="button" onClick={onAction} className={btnCls}>
          {action}
          <ArrowRight className="h-3 w-3 transition-transform group-hover/a:translate-x-0.5" />
        </button>
      )}
    </div>
  );
}

/** Multi-segment SVG ring that spins in on mount. segments: [{ value, color }] */
function Ring({ segments, size = 168, stroke = 16, children, track = "#eef2f7" }) {
  const gid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + num(x.value), 0);
  const gap = total > 0 && segments.filter((s) => num(s.value) > 0).length > 1 ? 5 : 0;
  let offset = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div className="tm-spin-in absolute inset-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <defs>
            {segments.map((s, i) =>
              s.grad ? (
                <linearGradient key={i} id={`${gid}g${i}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={s.grad[0]} />
                  <stop offset="100%" stopColor={s.grad[1]} />
                </linearGradient>
              ) : null,
            )}
          </defs>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
          {total > 0 &&
            segments.map((s, i) => {
              const len = (num(s.value) / total) * c;
              if (len <= 0) return null;
              const dash = Math.max(0.01, len - gap);
              const el = (
                <circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={s.grad ? `url(#${gid}g${i})` : s.color}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${c - dash}`}
                  strokeDashoffset={-offset}
                  style={{ transition: "stroke-dasharray 700ms ease, stroke-dashoffset 700ms ease" }}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** Tiny area sparkline that draws itself in. */
function Spark({ values, stroke = "#fff", fill = "rgba(255,255,255,0.22)", className = "h-10 w-full" }) {
  const v = values.length > 1 ? values : [0, 0];
  const max = Math.max(1, ...v);
  const pts = v.map((y, i) => [(i / (v.length - 1)) * 100, 30 - (y / max) * 26 - 2]);
  const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(2) + " " + p[1].toFixed(2)).join(" ");
  const area = `${line} L100 32 L0 32 Z`;
  const last = pts[pts.length - 1];
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={className} aria-hidden>
      <path d={area} fill={fill} className="tm-fade-in" />
      <path d={line} fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" pathLength="1" className="tm-draw" />
      <circle cx={last[0]} cy={last[1]} r="2.2" fill={stroke} className="tm-fade-in" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function TrendTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const get = (k) => payload.find((p) => p.dataKey === k)?.value ?? 0;
  return (
    <div className="rounded-2xl bg-[#0a1e4d] px-3.5 py-2.5 text-xs text-white shadow-2xl shadow-indigo-900/30 ring-1 ring-white/10">
      <p className="text-[10px] font-bold uppercase tracking-wider text-orange-300">{dayLabel(label)}</p>
      <div className="mt-1.5 space-y-1">
        {[
          ["received", "Received", "bg-indigo-400"],
          ["approved", "Approved", "bg-emerald-400"],
          ["rejected", "Rejected", "bg-rose-400"],
        ].map(([k, l, dot]) => (
          <p key={k} className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 font-semibold text-white/70">
              <span className={`h-2 w-2 rounded-full ${dot}`} />
              {l}
            </span>
            <span className="font-black tabular-nums">{fmtNum(get(k))}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

/** Last point of the received series pulses ("today"). */
function TodayDot({ cx, cy, index, dataLength }) {
  if (cx == null || cy == null || index !== dataLength - 1) return null;
  return (
    <g>
      <circle cx={cx} cy={cy} r="5" fill="#6366f1" opacity="0.35">
        <animate attributeName="r" values="5;13;5" dur="2s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.45;0;0.45" dur="2s" repeatCount="indefinite" />
      </circle>
      <circle cx={cx} cy={cy} r="5" fill="#6366f1" stroke="#fff" strokeWidth="2.5" />
    </g>
  );
}

const VIVID = {
  sky: "from-sky-500 via-blue-600 to-indigo-700 shadow-blue-600/35",
  emerald: "from-emerald-500 via-teal-600 to-cyan-700 shadow-emerald-600/35",
  rose: "from-rose-500 via-pink-600 to-fuchsia-700 shadow-rose-600/35",
  amber: "from-amber-400 via-orange-500 to-red-600 shadow-orange-500/35",
};

function VividTile({ label, value, format, sub, icon: Icon, tone, href, loading, alert, children, style }) {
  const Wrap = href ? Link : "div";
  return (
    <Wrap
      {...(href ? { href } : {})}
      style={style}
      className={`tm-rise group/v relative isolate flex min-h-[138px] sm:min-h-[150px] min-w-0 flex-col overflow-hidden rounded-[18px] sm:rounded-[22px] xl:rounded-[26px] bg-gradient-to-br ${VIVID[tone]} p-3.5 sm:p-4 text-white shadow-xl ring-1 ring-inset ring-white/15 transition-all duration-300 ${href ? "hover:-translate-y-1.5 hover:shadow-2xl" : ""}`}
    >
      <Icon aria-hidden className="pointer-events-none absolute -bottom-5 -right-4 -z-10 h-24 w-24 rotate-[-12deg] text-white/[0.12] transition-transform duration-500 group-hover/v:rotate-0 group-hover/v:scale-110" strokeWidth={1.5} />
      <div className="pointer-events-none absolute -left-8 -top-10 -z-10 h-28 w-28 rounded-full bg-white/20 blur-2xl" />
      <InteractiveDots spacing={14} size={0.9} baseAlpha={0.18} influence={80} strength={22} />
      <div className="flex items-center justify-between gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/25 backdrop-blur">
          <Icon className="h-[18px] w-[18px]" strokeWidth={2.3} />
        </span>
        {alert ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-orange-600 shadow">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-500 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-orange-500" />
            </span>
            Action
          </span>
        ) : href ? (
          <ArrowUpRight className="h-4 w-4 text-white/60 transition-all group-hover/v:translate-x-0.5 group-hover/v:-translate-y-0.5 group-hover/v:text-white" />
        ) : null}
      </div>
      <p className="mt-2.5 sm:mt-3 text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.1em] sm:tracking-[0.14em] text-white/75 leading-tight">{label}</p>
      {loading ? (
        <Shimmer className="mt-1.5 h-8 w-20 bg-white/25" />
      ) : (
        <p className="mt-0.5 text-[26px] sm:text-[30px] font-black leading-none tracking-tighter tabular-nums drop-shadow-sm">
          <CountUp value={value} format={format} />
        </p>
      )}
      {sub && <p className="mt-1 text-[11px] font-semibold text-white/80 leading-tight truncate">{loading ? "\u00a0" : sub}</p>}
      <div className="mt-auto pt-2">{!loading && children}</div>
    </Wrap>
  );
}

function Legend({ items }) {
  return (
    <div className="space-y-2 w-full min-w-0">
      {items.map((it) => (
        <div key={it.label} className="flex items-center justify-between gap-3 text-[12px]">
          <span className="flex items-center gap-2 font-semibold text-slate-600 min-w-0">
            <span className="h-2.5 w-2.5 rounded-[4px] shrink-0" style={{ background: it.color }} />
            <span className="truncate">{it.label}</span>
          </span>
          <span className="font-extrabold tabular-nums text-[#0a1e4d] shrink-0">
            {it.display ?? fmtNum(it.value)}
            {it.pct != null && <span className="ml-1.5 text-[10.5px] font-bold text-slate-400">{Math.round(it.pct)}%</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

const STATUS_PILL = {
  SUBMITTED: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  IN_REVIEW: "bg-violet-50 text-violet-700 ring-violet-200",
  RESUBMITTED: "bg-sky-50 text-sky-700 ring-sky-200",
};
const AVATAR_TONES = [
  "from-indigo-500 to-violet-500",
  "from-sky-500 to-cyan-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-500",
];
/** Wait-time heat for a queued application. */
const heatOf = (mins) =>
  mins == null
    ? { bar: "bg-slate-300", pill: "bg-slate-100 text-slate-500" }
    : mins < 120
      ? { bar: "bg-emerald-400", pill: "bg-emerald-50 text-emerald-700" }
      : mins < 1440
        ? { bar: "bg-amber-400", pill: "bg-amber-50 text-amber-700" }
        : { bar: "bg-rose-500", pill: "bg-rose-50 text-rose-700" };

const RANK = [
  "bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 text-white shadow-lg shadow-amber-500/40",
  "bg-gradient-to-br from-slate-200 via-slate-300 to-slate-400 text-slate-700 shadow-md shadow-slate-400/40",
  "bg-gradient-to-br from-orange-200 via-orange-300 to-amber-600 text-white shadow-md shadow-orange-400/40",
];

const QUICK_LINKS = [
  { label: "Pass Requests", href: "/traffic_approval/passes", icon: FileText, tint: "from-indigo-500 to-violet-600" },
  { label: "Companies", href: "/traffic_approval/companies", icon: Building2, tint: "from-sky-500 to-blue-600" },
  { label: "Bulk Pass", href: "/traffic_approval/bulk-pass", icon: Layers, tint: "from-teal-500 to-emerald-600" },
  { label: "VVIP Pass", href: "/traffic_approval/vvip-pass", icon: BadgeCheck, tint: "from-fuchsia-500 to-purple-600" },
  { label: "Blacklist", href: "/traffic_approval/blacklist", icon: ShieldBan, tint: "from-rose-500 to-red-600" },
  { label: "Overstay", href: "/traffic_approval/overstay", icon: Timer, tint: "from-amber-500 to-orange-600" },
  { label: "Revenue", href: "/traffic_approval/revenue", icon: Wallet, tint: "from-emerald-500 to-green-600" },
  { label: "Reports", href: "/traffic_approval/reports", icon: TrendingUp, tint: "from-slate-600 to-slate-900" },
];

/* ── main ───────────────────────────────────────────────────────────────── */
export default function ModernDashboard({
  d,
  loading,
  slowLoading,
  mineLoading,
  myProcessed,
  periodLabel,
  onOpenCompany,
  onOpenAllCompanies,
}) {
  const slow = loading || slowLoading;
  const passTotal = num(d.pass.total);
  const clearance = pctOf(d.pass.processed, passTotal);
  const rev = d.hepRevenue;

  const trend = useMemo(
    () =>
      (d.dailyTrend || []).map((r) => ({
        day: r.day,
        received: num(r.received),
        approved: num(r.approved),
        rejected: num(r.rejected),
        revenue: num(r.revenue),
      })),
    [d.dailyTrend],
  );
  const trendTotals = useMemo(
    () => trend.reduce((t, r) => ({ received: t.received + r.received, approved: t.approved + r.approved, rejected: t.rejected + r.rejected }), { received: 0, approved: 0, rejected: 0 }),
    [trend],
  );
  const trendEmpty = !loading && trendTotals.received === 0 && trendTotals.approved === 0;
  const peak = trend.reduce((best, r) => (r.received > (best?.received ?? -1) ? r : best), null);
  const todayRow = trend[trend.length - 1];
  const prev7 = trend.slice(-8, -1);
  const avg7 = prev7.length ? prev7.reduce((s, r) => s + r.received, 0) / prev7.length : 0;
  const vsAvg = todayRow && avg7 > 0 ? ((todayRow.received - avg7) / avg7) * 100 : null;

  const statusSegments = [
    { label: "Approved", value: d.pass.processed, color: "#10b981" },
    { label: "Pending", value: d.pass.pending, color: "#f59e0b" },
    { label: "Rejected", value: d.pass.rejected, color: "#f43f5e" },
    { label: "Reverted", value: d.pass.reverted, color: "#818cf8" },
  ];
  const statusSum = statusSegments.reduce((s, x) => s + num(x.value), 0);

  const revSegments = [
    { label: "Account (HEP)", value: rev.accountTotal, color: "#4338ca", grad: ["#6366f1", "#1e1b4b"] },
    { label: "E-cash", value: rev.ecashTotal, color: "#f97316", grad: ["#fbbf24", "#ea580c"] },
  ];
  const revSplitSum = num(rev.accountTotal) + num(rev.ecashTotal);

  const blTypes = [
    { key: "VEHICLE", label: "Vehicles", icon: Car, color: "from-rose-500 to-pink-500" },
    { key: "DRIVER", label: "Drivers", icon: UserCircle, color: "from-orange-500 to-amber-400" },
    { key: "PERSON", label: "Persons", icon: Users, color: "from-amber-400 to-yellow-300" },
    { key: "COMPANY", label: "Companies", icon: Building2, color: "from-fuchsia-500 to-purple-500" },
  ];
  const blMax = Math.max(1, ...blTypes.map((t) => num(d.blType?.[t.key])));
  const blTotalByType = blTypes.reduce((s, t) => s + num(d.blType?.[t.key]), 0);

  const companies = (rev.companyList || []).slice(0, 5);
  const topCompanyTotal = Math.max(1, ...companies.map((c) => num(c.total)));
  const queue = (d.pendingQueue.list || []).slice(0, 6);

  const ovTotal = num(d.overstay.paid) + num(d.overstay.pending);

  /* Plain-language insights computed from the data on screen. */
  const insights = [];
  if (!loading && passTotal > 0) {
    insights.push({
      icon: CheckCircle2,
      tone: clearance >= 85 ? "emerald" : clearance >= 60 ? "sky" : "amber",
      text: `${Math.round(clearance)}% clearance rate`,
      sub: clearance >= 85 ? "Excellent throughput" : clearance >= 60 ? "Steady throughput" : "Backlog building up",
    });
  }
  if (!loading && peak && peak.received > 0) {
    insights.push({ icon: Flame, tone: "rose", text: `Peak day ${dayLabel(peak.day)}`, sub: `${fmtNum(peak.received)} applications received` });
  }
  if (!loading && vsAvg != null) {
    insights.push({
      icon: vsAvg >= 0 ? TrendingUp : TrendingDown,
      tone: vsAvg >= 0 ? "indigo" : "slate",
      text: `Today ${vsAvg >= 0 ? "+" : "−"}${Math.abs(Math.round(vsAvg))}% vs 7-day avg`,
      sub: `${fmtNum(todayRow.received)} today · avg ${fmtNum(avg7)}`,
    });
  }
  if (!loading && d.avgApprovalMins != null) {
    const m = d.avgApprovalMins;
    insights.push({ icon: Gauge, tone: m < 30 ? "emerald" : m < 120 ? "sky" : "amber", text: `${fmtDuration(m)} avg approval`, sub: m < 30 ? "Lightning fast" : m < 120 ? "Within target" : "Slower than usual" });
  }
  if (!loading && revSplitSum > 0) {
    insights.push({ icon: Wallet, tone: "orange", text: `${Math.round(pctOf(rev.ecashTotal, revSplitSum))}% paid via e-cash`, sub: `${fmtCompact(rev.ecashTotal)} of ${fmtCompact(revSplitSum)}` });
  }
  const INSIGHT_TONE = {
    emerald: "from-emerald-500 to-teal-500",
    sky: "from-sky-500 to-blue-500",
    amber: "from-amber-400 to-orange-500",
    rose: "from-rose-500 to-pink-500",
    indigo: "from-indigo-500 to-violet-500",
    slate: "from-slate-500 to-slate-700",
    orange: "from-orange-500 to-red-500",
  };

  return (
    <div className="tm-modern relative space-y-4 sm:space-y-5">
      {/* floating aurora wash behind the view */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 -z-10 h-[520px] overflow-hidden">
        <div className="tm-float absolute left-[8%] top-0 h-72 w-72 rounded-full bg-indigo-300/30 blur-3xl" />
        <div className="tm-float absolute right-[6%] top-16 h-72 w-80 rounded-full bg-orange-200/40 blur-3xl" style={{ animationDelay: "-4s" }} />
        <div className="tm-float absolute left-[40%] top-40 h-60 w-60 rounded-full bg-cyan-200/30 blur-3xl" style={{ animationDelay: "-8s" }} />
      </div>

      <Kicker n="01" title="Today at a glance" hint={`${greeting()} — here's the live picture · ${periodLabel}`} />

      {/* ── ROW 1: queue hero · status ring · vivid tiles ────────────────── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        {/* Queue hero */}
        <section className="tm-rise relative isolate overflow-hidden rounded-[22px] sm:rounded-[26px] xl:rounded-[30px] bg-[#070f2b] p-4 sm:p-6 text-white shadow-[0_34px_70px_-30px_rgba(10,30,77,0.95)] ring-1 ring-white/10 md:col-span-2 xl:col-span-5">
          <div aria-hidden className="tm-float pointer-events-none absolute -left-16 -top-20 -z-10 h-64 w-64 rounded-full bg-indigo-600/60 blur-3xl" />
          <div aria-hidden className="tm-float pointer-events-none absolute -right-10 top-6 -z-10 h-56 w-56 rounded-full bg-orange-500/45 blur-3xl" style={{ animationDelay: "-5s" }} />
          <div aria-hidden className="pointer-events-none absolute bottom-[-30%] left-1/3 -z-10 h-56 w-56 rounded-full bg-fuchsia-500/25 blur-3xl" />
          <InteractiveDots spacing={18} influence={140} strength={44} />
          {/* intake sparkline across the bottom of the hero */}
          {!loading && trend.length > 1 && (
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-20 opacity-45 [mask-image:linear-gradient(to_right,transparent,black_35%)]">
              <Spark values={trend.map((r) => r.received)} stroke="#fb923c" fill="rgba(251,146,60,0.10)" className="h-full w-full" />
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.16em] text-orange-200 ring-1 ring-white/15 backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-400" />
              </span>
              Clearance queue
            </span>
            <span className="text-[11px] font-semibold text-white/60 truncate">{periodLabel}</span>
          </div>

          <div className="mt-4 flex items-end gap-3">
            {loading ? (
              <Shimmer className="h-20 w-36 bg-white/15" />
            ) : (
              <p className="text-[64px] min-[400px]:text-[76px] sm:text-[88px] xl:text-[96px] font-black leading-[0.8] tracking-tighter tabular-nums bg-gradient-to-br from-white via-orange-100 to-orange-400 bg-clip-text text-transparent drop-shadow-[0_6px_24px_rgba(251,146,60,0.35)]">
                <CountUp value={d.pass.pending} />
              </p>
            )}
            <p className="pb-1.5 sm:pb-2 text-[13px] sm:text-[15px] font-bold text-white/80 leading-tight">
              passes need
              <br />
              <span className="bg-gradient-to-r from-orange-300 to-amber-200 bg-clip-text text-transparent">your clearance</span>
            </p>
          </div>

          <div className="mt-4 sm:mt-5 grid grid-cols-3 gap-1.5 sm:gap-2">
            {[
              { label: "Persons", value: d.pendingQueue.persons, icon: Users, c: "text-indigo-300" },
              { label: "Vehicles", value: d.pendingQueue.vehicles, icon: Car, c: "text-cyan-300" },
              { label: "Companies", value: d.pendingQueue.companies, icon: Building2, c: "text-orange-300" },
            ].map(({ label, value, icon: Icon, c }) => (
              <div key={label} className="min-w-0 rounded-xl sm:rounded-2xl bg-white/[0.07] px-2.5 py-2 sm:px-3 sm:py-2.5 ring-1 ring-white/10 backdrop-blur-sm transition-colors hover:bg-white/[0.12]">
                <p className="flex items-center gap-1 sm:gap-1.5 text-[10px] font-bold uppercase tracking-wide sm:tracking-wider text-white/55 truncate">
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${c}`} /> {label}
                </p>
                <p className="mt-1 text-lg sm:text-xl font-black tabular-nums leading-none">{loading ? "—" : <CountUp value={value} />}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] text-white/75">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1 ring-1 ring-white/10">
              <Gauge className="h-3.5 w-3.5 text-cyan-300" />
              Avg approval <b className="font-extrabold text-white">{loading ? "—" : fmtDuration(d.avgApprovalMins)}</b>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1 ring-1 ring-white/10">
              <Zap className="h-3.5 w-3.5 text-amber-300" />
              You processed <b className="font-extrabold text-white">{mineLoading ? "…" : fmtNum(myProcessed)}</b>
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/traffic_approval/passes?tab=pending"
              className="tm-sheen group/c relative inline-flex items-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-orange-500 via-orange-400 to-amber-300 px-4 py-2.5 sm:px-5 sm:py-3 text-[13px] sm:text-[13.5px] font-black text-[#1a0f00] shadow-lg shadow-orange-500/40 transition-transform hover:-translate-y-0.5"
            >
              Start reviewing
              <ArrowRight className="h-4 w-4 transition-transform group-hover/c:translate-x-1" />
            </Link>
            <Link
              href="/traffic_approval/passes?tab=processed"
              className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 sm:py-3 text-[13px] font-bold text-white ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/20"
            >
              Processed
            </Link>
          </div>
        </section>

        {/* Status ring */}
        <section className={`${SURFACE} flex flex-col ${PAD} xl:col-span-3`} style={delay(80)}>
          <CardHead icon={CheckCircle2} tint="from-emerald-400 to-teal-600 shadow-emerald-500/30" glow={["bg-emerald-500/45", "bg-indigo-600/45"]} title="Clearance Mix" subtitle="Status of all applications" />
          <div className="flex flex-1 flex-col items-center justify-center gap-4 pt-4 min-[480px]:flex-row md:flex-col">
            {loading ? (
              <Shimmer className="h-[156px] w-[156px] rounded-full" />
            ) : (
              <div className="relative">
                <div aria-hidden className="absolute inset-3 rounded-full bg-emerald-400/20 blur-2xl" />
                <Ring segments={statusSegments} size={156} stroke={18}>
                  <p className="text-[34px] font-black leading-none tracking-tighter text-[#0a1e4d] tabular-nums">
                    <CountUp value={clearance} format={(v) => Math.round(v) + "%"} />
                  </p>
                  <p className="mt-1 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-600">cleared</p>
                </Ring>
              </div>
            )}
            <Legend items={statusSegments.map((s) => ({ ...s, pct: pctOf(s.value, statusSum) }))} />
          </div>
        </section>

        {/* Vivid tiles */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:col-span-4">
          <VividTile label="Today's traffic" value={d.portActivity.today} sub={`${fmtNum(d.portActivity.week)} this week`} icon={Truck} tone="sky" href="/traffic_approval/passes" loading={loading} style={delay(140)}>
            <Spark values={trend.map((r) => r.received)} className="h-9 w-full" />
          </VividTile>
          <VividTile label="Revenue" value={rev.total} format={fmtCompact} sub={`${fmtCompact(rev.todayTotal)} today`} icon={Wallet} tone="emerald" href="/traffic_approval/revenue" loading={loading} style={delay(200)}>
            <Spark values={trend.map((r) => r.revenue)} className="h-9 w-full" />
          </VividTile>
          <VividTile label="Blacklisted" value={d.bl.active_blacklisted} sub={`${fmtNum(d.bl.pending_blacklist)} awaiting review`} icon={ShieldBan} tone="rose" href="/traffic_approval/blacklist" loading={slow} style={delay(260)}>
            <div className="flex h-2 overflow-hidden rounded-full bg-white/20" title="By type: vehicles · drivers · persons · companies">
              {blTotalByType > 0 &&
                blTypes.map((t, i) => (
                  <div key={t.key} className={["bg-white", "bg-white/75", "bg-white/50", "bg-white/30"][i]} style={{ width: `${pctOf(d.blType?.[t.key], blTotalByType)}%` }} />
                ))}
            </div>
          </VividTile>
          <VividTile label="Overstay" value={d.overstay.pending} sub={`${fmtCompact(d.overstay.pendingAmount)} due`} icon={Timer} tone="amber" href="/traffic_approval/overstay" loading={slow} alert={num(d.overstay.pending) > 0} style={delay(320)}>
            <div className="flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/25">
                <div className="h-full rounded-full bg-white transition-[width] duration-700" style={{ width: `${pctOf(d.overstay.paid, ovTotal)}%` }} />
              </div>
              <span className="text-[10px] font-black tabular-nums text-white/90">{Math.round(pctOf(d.overstay.paid, ovTotal))}% settled</span>
            </div>
          </VividTile>
        </div>
      </div>

      {/* ── Insight strip ────────────────────────────────────────────────── */}
      {insights.length > 0 && (
        <div className="tm-rise -mx-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={delay(380)}>
          <div className="flex w-max gap-3 xl:w-full">
            {insights.map(({ icon: Icon, tone, text, sub }) => (
              <div key={text} className="group/i relative flex min-w-[220px] flex-1 items-center gap-3 rounded-xl sm:rounded-2xl bg-white/90 p-3 pr-4 ring-1 ring-slate-200/70 shadow-[0_10px_24px_-20px_rgba(15,23,42,0.5)] backdrop-blur transition-transform hover:-translate-y-0.5">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${INSIGHT_TONE[tone]} text-white shadow-md transition-transform group-hover/i:rotate-[-8deg] group-hover/i:scale-110`}>
                  <Icon className="h-[18px] w-[18px]" strokeWidth={2.4} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-black tracking-tight text-[#0a1e4d] leading-tight whitespace-nowrap">{text}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-500 leading-tight whitespace-nowrap">{sub}</p>
                </div>
                <Sparkles className="absolute right-2.5 top-2.5 h-3 w-3 text-slate-300" />
              </div>
            ))}
          </div>
        </div>
      )}

      <Kicker n="02" title="Flow & collections" hint="How applications and money moved over the last 14 days" accent="from-indigo-500 to-violet-500" />

      {/* ── ROW 2: intake trend · revenue ─────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className={`${SURFACE} ${PAD} flex flex-col xl:col-span-8`} style={delay(60)}>
          <CardHead
            icon={TrendingUp}
            tint="from-indigo-500 to-violet-600 shadow-indigo-500/30"
            glow={["bg-indigo-600/60", "bg-fuchsia-500/35"]}
            title="Application Flow"
            subtitle="Daily intake vs clearance · last 14 days"
            right={
              !loading && peak && peak.received > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-2.5 py-1.5 text-[11px] font-black text-white shadow-md shadow-rose-500/30 ring-1 ring-inset ring-white/25">
                  <Flame className="h-3.5 w-3.5" /> <span className="hidden min-[420px]:inline">Peak</span> {dayLabel(peak.day)} · {fmtNum(peak.received)}
                </span>
              ) : null
            }
          />
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { key: "received", label: "Received", value: trendTotals.received, bg: "from-indigo-500 via-violet-500 to-purple-600 shadow-indigo-500/30", icon: FileText, sub: `${fmtNum(Math.round(trendTotals.received / Math.max(1, trend.length)))}/day avg` },
              { key: "approved", label: "Approved", value: trendTotals.approved, bg: "from-emerald-500 via-teal-500 to-cyan-600 shadow-emerald-500/30", icon: CheckCircle2, sub: `${Math.round(pctOf(trendTotals.approved, trendTotals.received))}% of intake` },
              { key: "rejected", label: "Rejected", value: trendTotals.rejected, bg: "from-rose-500 via-pink-500 to-fuchsia-600 shadow-rose-500/30", icon: XCircle, sub: `${Math.round(pctOf(trendTotals.rejected, trendTotals.received))}% of intake` },
            ].map((s, i) => (
              <div key={s.label} className={`tm-rise group/f relative isolate flex min-w-0 flex-col overflow-hidden rounded-2xl sm:rounded-[20px] bg-gradient-to-br ${s.bg} p-2.5 sm:p-3.5 text-white shadow-lg ring-1 ring-inset ring-white/15 transition-transform duration-300 hover:-translate-y-1`} style={delay(120 + i * 70)}>
                <span aria-hidden className="pointer-events-none absolute -left-6 -top-8 -z-10 h-20 w-20 rounded-full bg-white/25 blur-2xl" />
                <InteractiveDots spacing={13} size={0.8} baseAlpha={0.14} influence={70} strength={18} glow={false} />
                <div className="flex items-center justify-between gap-1.5">
                  <p className="min-w-0 truncate text-[10px] sm:text-[10.5px] font-bold uppercase tracking-wide sm:tracking-[0.12em] text-white/85">{s.label}</p>
                  <span className="hidden min-[400px]:flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-white/20 ring-1 ring-white/30 backdrop-blur transition-transform group-hover/f:rotate-[-8deg] group-hover/f:scale-110">
                    <s.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.4} />
                  </span>
                </div>
                <p className="mt-1.5 sm:mt-2 text-[22px] sm:text-[30px] font-black leading-none tracking-tighter tabular-nums drop-shadow-sm">{loading ? "—" : <CountUp value={s.value} />}</p>
                <p className="mt-1 truncate text-[10px] sm:text-[11px] font-semibold text-white/80">{loading ? "\u00a0" : s.sub}</p>
                {!trendEmpty && !loading && <Spark values={trend.map((r) => r[s.key])} stroke="rgba(255,255,255,0.95)" fill="rgba(255,255,255,0.18)" className="-mx-2.5 -mb-2.5 mt-2 h-8 w-[calc(100%+20px)] sm:-mx-3.5 sm:-mb-3.5 sm:h-9 sm:w-[calc(100%+28px)]" />}
              </div>
            ))}
          </div>

          <div className="mt-3 flex min-h-[250px] flex-1 flex-col rounded-2xl sm:rounded-[22px] bg-gradient-to-b from-slate-50 via-white to-white p-3 sm:p-4 ring-1 ring-slate-200/70">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  ["Received", "bg-gradient-to-r from-indigo-500 to-violet-600", "solid"],
                  ["Approved", "bg-emerald-500", "solid"],
                  ["Rejected", "border-t-2 border-dashed border-rose-500 h-0", "dash"],
                ].map(([l, c, kind]) => (
                  <span key={l} className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-600 ring-1 ring-slate-200/80 shadow-sm">
                    <span className={kind === "dash" ? `w-3.5 ${c}` : `h-2 w-3.5 rounded-full ${c}`} />
                    {l}
                  </span>
                ))}
              </div>
              {!loading && !trendEmpty && todayRow && (
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-slate-500">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500" />
                  </span>
                  Today <b className="font-black tabular-nums text-[#0a1e4d]">{fmtNum(todayRow.received)}</b> in
                </span>
              )}
            </div>
            <div className="relative mt-2 min-h-[200px] flex-1">
              {loading ? (
                <Shimmer className="absolute inset-0 rounded-xl" />
              ) : trendEmpty ? (
                <div className="absolute inset-0 flex flex-col">
                  <div aria-hidden className="relative flex flex-1 items-end gap-1 sm:gap-2 border-b border-dashed border-slate-200 px-1">
                    {[34, 52, 41, 66, 55, 74, 48, 60, 80, 57, 69, 46, 63, 38].map((h, i) => (
                      <span key={i} className="tm-rise flex-1 rounded-t-md sm:rounded-t-lg bg-gradient-to-t from-indigo-100 via-violet-100/80 to-fuchsia-50/40" style={{ height: `${h}%`, ...delay(i * 35) }} />
                    ))}
                    {[25, 50, 75].map((y) => (
                      <span key={y} className="absolute inset-x-0 border-t border-dashed border-slate-200/70" style={{ bottom: `${y}%` }} />
                    ))}
                  </div>
                  <div aria-hidden className="mt-1.5 flex gap-1 sm:gap-2 px-1">
                    {(trend.length ? trend : Array.from({ length: 14 }, () => null)).slice(-14).map((r, i) => (
                      <span key={i} className={`flex-1 text-center text-[10px] font-semibold text-slate-400 ${i % 2 ? "hidden sm:block" : ""}`}>
                        {r ? dayLabel(r.day).split(" ")[0] : "·"}
                      </span>
                    ))}
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center p-3">
                    <div className="tm-rise flex max-w-[340px] items-center gap-3 rounded-2xl bg-white/85 p-3 pr-4 text-left shadow-[0_18px_40px_-18px_rgba(79,70,229,0.45)] ring-1 ring-indigo-100 backdrop-blur-md" style={delay(200)}>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
                        <TrendingUp className="h-5 w-5" strokeWidth={2.4} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-black leading-tight text-[#0a1e4d]">No applications in the last 14 days</p>
                        <p className="mt-0.5 text-[11.5px] font-medium leading-snug text-slate-500">The flow chart fills in as passes come in.</p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="absolute inset-0 -ml-3 sm:-ml-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trend} margin={{ top: 14, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="mdReceived" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#6366f1" stopOpacity={0.45} />
                          <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="mdApproved" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="mdReceivedStroke" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#818cf8" />
                          <stop offset="100%" stopColor="#7c3aed" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 6" stroke="#e8ecf3" vertical={false} />
                      <XAxis dataKey="day" tickFormatter={dayLabel} tick={{ fontSize: 10, fill: "#64748b", fontWeight: 600 }} axisLine={false} tickLine={false} tickMargin={8} minTickGap={12} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={34} />
                      <Tooltip content={<TrendTip />} cursor={{ stroke: "#a5b4fc", strokeWidth: 1.5, strokeDasharray: "4 4" }} />
                      <Area type="monotone" dataKey="received" stroke="url(#mdReceivedStroke)" strokeWidth={3} fill="url(#mdReceived)" dot={(p) => <TodayDot key={p.index} {...p} dataLength={trend.length} />} activeDot={{ r: 6, fill: "#6366f1", stroke: "#fff", strokeWidth: 2.5 }} />
                      <Area type="monotone" dataKey="approved" stroke="#10b981" strokeWidth={2.5} fill="url(#mdApproved)" dot={false} activeDot={{ r: 5, fill: "#10b981", stroke: "#fff", strokeWidth: 2 }} />
                      <Area type="monotone" dataKey="rejected" stroke="#f43f5e" strokeWidth={1.8} strokeDasharray="5 4" fill="none" dot={false} activeDot={{ r: 4, fill: "#f43f5e", stroke: "#fff", strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="tm-rise relative isolate flex flex-col overflow-hidden rounded-[20px] sm:rounded-3xl xl:rounded-[28px] bg-gradient-to-br from-[#fff7ed] via-white to-[#eef2ff] p-4 sm:p-5 ring-1 ring-orange-100 shadow-[0_22px_44px_-30px_rgba(234,88,12,0.45)] xl:col-span-4" style={delay(120)}>
          <div aria-hidden className="tm-float pointer-events-none absolute -right-16 top-24 -z-10 h-48 w-48 rounded-full bg-orange-300/30 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -left-16 bottom-10 -z-10 h-44 w-44 rounded-full bg-indigo-300/25 blur-3xl" />
          <CardHead icon={Wallet} tint="from-orange-400 to-red-500 shadow-orange-500/30" glow={["bg-orange-500/50", "bg-rose-600/40"]} title="Pass Revenue" subtitle="HEP collections" action="Details" href="/traffic_approval/revenue" />

          <div className="@container mt-4">
            <div className="flex flex-col items-center gap-4 @[340px]:flex-row @[340px]:items-center">
              <div className="relative shrink-0">
                <span aria-hidden className="absolute inset-3 rounded-full bg-gradient-to-br from-orange-400/40 to-indigo-500/30 blur-xl" />
                {loading ? (
                  <Shimmer className="h-[136px] w-[136px] rounded-full" />
                ) : (
                  <Ring segments={revSegments} size={136} stroke={13} track="#ffedd5">
                    <div className="flex h-[94px] w-[94px] flex-col items-center justify-center rounded-full bg-white shadow-[inset_0_2px_10px_rgba(15,23,42,0.06),0_10px_24px_-12px_rgba(234,88,12,0.5)]">
                      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-orange-500">Total</p>
                      <p className="text-[20px] font-black leading-tight tracking-tight text-[#0a1e4d] tabular-nums">
                        <CountUp value={rev.total} format={fmtCompact} />
                      </p>
                    </div>
                  </Ring>
                )}
              </div>
              <div className="w-full min-w-0 space-y-2">
                {revSegments.map((sg) => {
                  const p = pctOf(sg.value, revSplitSum);
                  const g = `linear-gradient(90deg, ${sg.grad[0]}, ${sg.grad[1]})`;
                  return (
                    <div key={sg.label} className="rounded-xl bg-white/85 px-3 py-2 ring-1 ring-slate-200/60 shadow-[0_6px_16px_-14px_rgba(15,23,42,0.5)] backdrop-blur">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-600">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white shadow" style={{ background: g }} />
                          <span className="truncate">{sg.label}</span>
                        </span>
                        <span className="shrink-0 font-black tabular-nums text-[#0a1e4d]">
                          {loading ? "—" : fmtCompact(sg.value)}
                          <span className="ml-1.5 text-[10.5px] font-bold text-slate-400">{loading ? "" : `${Math.round(p)}%`}</span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full transition-[width] duration-700" style={{ width: loading ? "0%" : `${p}%`, background: g }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-white/85 p-3 ring-1 ring-slate-200/60 shadow-[0_10px_24px_-20px_rgba(15,23,42,0.5)] backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Billed entities</span>
              <span className="rounded-full bg-[#0a1e4d] px-2 py-0.5 text-[10.5px] font-black tabular-nums text-white">{loading ? "—" : fmtNum(num(rev.totalPersons) + num(rev.totalVehicles))}</span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {[
                { label: "Persons", value: rev.totalPersons, icon: Users, c: "from-indigo-500 to-violet-600 shadow-indigo-500/30" },
                { label: "Vehicles", value: rev.totalVehicles, icon: Car, c: "from-sky-500 to-cyan-500 shadow-sky-500/30" },
              ].map((e) => (
                <div key={e.label} className="flex min-w-0 items-center gap-2.5 rounded-xl bg-slate-50/80 p-2 ring-1 ring-slate-100">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${e.c} text-white shadow-md`}>
                    <e.icon className="h-4 w-4" strokeWidth={2.3} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[16px] font-black leading-none tabular-nums text-[#0a1e4d]">{loading ? "—" : fmtNum(e.value)}</p>
                    <p className="mt-0.5 truncate text-[10.5px] font-semibold text-slate-500">{e.label}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2.5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-slate-200/70">
              <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-[width] duration-700" style={{ width: loading ? "0%" : `${pctOf(rev.totalPersons, num(rev.totalPersons) + num(rev.totalVehicles))}%` }} />
              {num(rev.totalVehicles) > 0 && <div className="h-full flex-1 rounded-full bg-gradient-to-r from-sky-400 to-cyan-400" />}
            </div>
          </div>

          <div className="mt-auto grid grid-cols-3 gap-2 pt-4">
            {[
              { label: "Today", value: rev.todayTotal, icon: CalendarDays, c: "from-orange-500 via-orange-500 to-red-500 shadow-orange-500/35" },
              { label: "Month", value: rev.monthTotal, icon: CalendarRange, c: "from-indigo-500 via-violet-500 to-purple-600 shadow-indigo-500/35" },
              { label: "All time", value: rev.allTimeTotal ?? rev.total, icon: Landmark, c: "from-[#0a1e4d] via-[#13296b] to-[#1e3a8a] shadow-[#0a1e4d]/35" },
            ].map((x) => (
              <div key={x.label} className={`group/t relative isolate min-w-0 overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-br ${x.c} p-2.5 sm:p-3 text-white shadow-lg ring-1 ring-inset ring-white/15 transition-transform duration-300 hover:-translate-y-1`}>
                <span aria-hidden className="pointer-events-none absolute -right-5 -top-5 -z-10 h-14 w-14 rounded-full bg-white/20 blur-lg" />
                <x.icon aria-hidden className="pointer-events-none absolute -bottom-2 -right-2 -z-10 h-10 w-10 text-white/10 transition-transform duration-500 group-hover/t:scale-110 group-hover/t:rotate-[-8deg]" strokeWidth={1.6} />
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide sm:tracking-wider text-white/80">
                  <x.icon className="h-3 w-3 shrink-0" strokeWidth={2.4} />
                  <span className="truncate">{x.label}</span>
                </p>
                <p className="mt-1.5 text-[16px] sm:text-[18px] font-black leading-none tracking-tight tabular-nums truncate" title={fmtMoney(x.value)}>
                  {loading ? "—" : fmtCompact(x.value)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Kicker n="03" title="Queue & security" hint="Who is waiting, for how long, and what is restricted" accent="from-rose-500 to-orange-500" />

      {/* ── ROW 3: live queue · security & overstay ──────────────────────── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className={`${SURFACE} ${PAD} xl:col-span-7`} style={delay(60)}>
          <CardHead
            icon={Clock}
            tint="from-amber-400 to-orange-500 shadow-amber-500/30"
            glow={["bg-amber-500/45", "bg-rose-600/40"]}
            title="Live Clearance Queue"
            subtitle={`Latest submissions · ${fmtNum(d.pass.pending)} waiting`}
            action="Review all"
            href="/traffic_approval/passes?tab=pending"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3 text-[10.5px] font-bold text-slate-500">
            <span className="uppercase tracking-wider text-slate-400">Waiting</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-400" /> under 2h</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" /> 2–24h</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-500" /> over a day</span>
          </div>
          <div className="mt-3 space-y-2">
            {loading ? (
              [0, 1, 2, 3].map((i) => <Shimmer key={i} className="h-[62px] w-full rounded-2xl" />)
            ) : queue.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 py-10 text-center ring-1 ring-emerald-100">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-lg shadow-emerald-500/30">
                  <Sparkles className="h-7 w-7" />
                </span>
                <p className="mt-1 text-base font-black text-emerald-700">Queue is clear</p>
                <p className="text-xs font-medium text-emerald-600/80">No passes awaiting clearance in this period.</p>
              </div>
            ) : (
              queue.map((p, i) => {
                const status = String(p.status || "PENDING").toUpperCase();
                const heat = heatOf(ageMins(p.createdAt));
                return (
                  <Link
                    key={p.id ?? p.referenceNo ?? i}
                    href="/traffic_approval/passes?tab=pending"
                    style={delay(120 + i * 50)}
                    className="tm-rise group/q relative flex items-center gap-2.5 sm:gap-3 overflow-hidden rounded-xl sm:rounded-2xl bg-white py-2.5 pl-3.5 pr-2.5 sm:pl-4 sm:pr-3 ring-1 ring-slate-200/70 transition-all duration-200 hover:-translate-y-[2px] hover:ring-orange-300 hover:shadow-[0_16px_28px_-20px_rgba(234,88,12,0.7)]"
                  >
                    <span className={`absolute inset-y-0 left-0 w-1.5 ${heat.bar}`} />
                    <span className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br ${AVATAR_TONES[i % AVATAR_TONES.length]} text-[12px] font-black text-white shadow-md transition-transform group-hover/q:rotate-[-6deg] group-hover/q:scale-105 shrink-0`}>
                      {initials(p.entityName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[12.5px] sm:text-[13px] font-black tracking-tight text-[#0a1e4d] truncate">
                          {p.referenceNo || (p.id ? `REQ-${p.id}` : "—")}
                        </span>
                        <span className={`hidden sm:inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ring-1 ${STATUS_PILL[status] || "bg-slate-100 text-slate-600 ring-slate-200"}`}>
                          {status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] font-semibold text-slate-500">{p.entityName || "—"}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700">
                        <Users className="h-3 w-3" /> {p.persons?.length || 0}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2 py-1 text-[11px] font-bold text-cyan-700">
                        <Car className="h-3 w-3" /> {p.vehicles?.length || 0}
                      </span>
                    </div>
                    <span className={`hidden shrink-0 rounded-full px-2 py-1 text-[10.5px] font-bold sm:block ${heat.pill}`}>{timeAgo(p.createdAt)}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-all group-hover/q:translate-x-0.5 group-hover/q:text-orange-500" />
                  </Link>
                );
              })
            )}
          </div>
          {!loading && queue.length > 0 && num(d.pass.pending) > queue.length && (
            <Link href="/traffic_approval/passes?tab=pending" className="mt-3 flex items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-200 py-2.5 text-[12px] font-bold text-slate-500 transition-colors hover:border-orange-300 hover:text-orange-600">
              +{fmtNum(num(d.pass.pending) - queue.length)} more waiting in the queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </section>

        <section className="tm-rise relative isolate flex flex-col overflow-hidden rounded-[20px] sm:rounded-3xl xl:rounded-[28px] bg-[#1a0b14] p-4 sm:p-5 text-white ring-1 ring-white/10 shadow-[0_30px_60px_-32px_rgba(136,19,55,0.9)] xl:col-span-5" style={delay(120)}>
          <div aria-hidden className="tm-float pointer-events-none absolute -right-16 -top-20 -z-10 h-60 w-60 rounded-full bg-rose-600/45 blur-3xl" />
          <div aria-hidden className="tm-float pointer-events-none absolute -bottom-20 -left-10 -z-10 h-52 w-52 rounded-full bg-orange-500/30 blur-3xl" style={{ animationDelay: "-6s" }} />
          <InteractiveDots color="255,228,230" spacing={17} influence={120} strength={36} />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 shadow-lg shadow-rose-600/40 shrink-0">
                <ShieldBan className="h-5 w-5" strokeWidth={2.3} />
              </span>
              <div className="min-w-0">
                <h3 className="text-[16px] font-black tracking-tight leading-tight">Security Watch</h3>
                <p className="mt-0.5 text-[11.5px] font-medium text-rose-100/70 leading-tight truncate">Restrictions &amp; overstay</p>
              </div>
            </div>
            <Link href="/traffic_approval/blacklist" className="group/a inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/15 transition-colors hover:bg-white/20">
              Blacklist <ArrowRight className="h-3 w-3 transition-transform group-hover/a:translate-x-0.5" />
            </Link>
          </div>

          <div className="mt-4 flex items-end gap-2">
            <p className="text-[44px] sm:text-[52px] font-black leading-[0.85] tracking-tighter tabular-nums bg-gradient-to-br from-white to-rose-300 bg-clip-text text-transparent">
              {slow ? "—" : <CountUp value={d.bl.active_blacklisted} />}
            </p>
            <p className="pb-1 text-[12px] font-bold text-rose-100/75 leading-tight">active<br />restrictions</p>
          </div>

          <div className="mt-4 space-y-2.5">
            {blTypes.map(({ key, label, icon: Icon, color }) => {
              const v = num(d.blType?.[key]);
              return (
                <div key={key}>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="flex items-center gap-2 font-semibold text-rose-50/85">
                      <Icon className="h-3.5 w-3.5 text-rose-200/70" /> {label}
                    </span>
                    <span className="font-black tabular-nums">{slow ? "—" : fmtNum(v)}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                    <div className={`h-full rounded-full bg-gradient-to-r ${color} shadow-[0_0_12px_rgba(244,63,94,0.6)] transition-[width] duration-700`} style={{ width: slow ? "0%" : `${Math.max(v > 0 ? 4 : 0, (v / blMax) * 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href="/traffic_approval/blacklist" className="rounded-2xl bg-white/[0.07] px-3 py-2.5 text-white ring-1 ring-white/10 transition-colors hover:bg-white/[0.12]">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-200">
                <AlertTriangle className="h-3 w-3" /> Pending review
              </p>
              <p className="mt-0.5 text-2xl font-black tabular-nums">
                {slow ? "—" : fmtNum(num(d.bl.pending_blacklist) + num(d.bl.pending_unblacklist))}
              </p>
            </Link>
            <Link href="/traffic_approval/overstay" className="rounded-2xl bg-white/[0.07] px-3 py-2.5 text-white ring-1 ring-white/10 transition-colors hover:bg-white/[0.12]">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                <Timer className="h-3 w-3" /> Overstay settled
              </p>
              <p className="mt-0.5 text-2xl font-black tabular-nums">
                {slow ? "—" : `${fmtNum(d.overstay.paid)}/${fmtNum(ovTotal)}`}
              </p>
            </Link>
          </div>

          {!slow && (d.blPending || []).length > 0 && (
            <div className="mt-3 space-y-1">
              {d.blPending.slice(0, 3).map((e, i) => (
                <Link key={e.id ?? i} href="/traffic_approval/blacklist" className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-white transition-colors hover:bg-white/[0.06]">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-400" />
                  </span>
                  <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] font-bold uppercase">{e.identifier}</span>
                  <span className="shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-100/80">{e.entity_type}</span>
                  <span className="w-14 shrink-0 text-right text-[10.5px] font-semibold text-rose-100/55">{timeAgo(e.createdAt)}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      <Kicker n="04" title="Partners & registry" hint="Top earning companies, approvals and bulk batches" accent="from-sky-500 to-teal-400" />

      {/* ── ROW 4: top companies · registry ──────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className={`${SURFACE} ${PAD} xl:col-span-7`} style={delay(60)}>
          <CardHead
            icon={Crown}
            tint="from-amber-400 to-orange-500 shadow-amber-500/30"
            glow={["bg-sky-500/45", "bg-amber-500/35"]}
            title="Top Companies"
            subtitle="By pass revenue · tap a row for the ledger"
            action={(rev.companyList || []).length > 0 ? `All ${fmtNum((rev.companyList || []).length)}` : null}
            onAction={onOpenAllCompanies}
          />
          <div className="mt-4 space-y-1.5">
            {loading ? (
              [0, 1, 2, 3, 4].map((i) => <Shimmer key={i} className="h-12 w-full rounded-2xl" />)
            ) : companies.length === 0 ? (
              <p className="py-10 text-center text-xs font-semibold text-slate-400">No revenue recorded in this period</p>
            ) : (
              companies.map((c, i) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => onOpenCompany(c)}
                  style={delay(100 + i * 60)}
                  className={`tm-rise group/r flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-all hover:bg-slate-50 hover:-translate-y-[1px] ${i === 0 ? "bg-gradient-to-r from-amber-50 via-orange-50/60 to-transparent ring-1 ring-amber-200/70" : ""}`}
                >
                  <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[13px] font-black ${RANK[i] || "bg-slate-100 text-slate-500"}`}>
                    {i === 0 && <Crown className="absolute -top-2.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 text-amber-500 drop-shadow" fill="currentColor" />}
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <span className="truncate text-[13.5px] font-extrabold text-[#0a1e4d]" title={c.name}>{c.name}</span>
                      <span className={`shrink-0 text-[14px] font-black tabular-nums ${i === 0 ? "text-orange-600" : "text-[#0a1e4d]"}`}>{fmtCompact(c.total)}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ${i === 0 ? "from-amber-400 via-orange-500 to-rose-500" : "from-sky-400 via-indigo-500 to-violet-500"}`}
                          style={{ width: `${Math.max(3, (num(c.total) / topCompanyTotal) * 100)}%` }}
                        />
                      </div>
                      <span className="hidden shrink-0 text-[10.5px] font-semibold text-slate-400 min-[480px]:inline">
                        {fmtNum(c.passCount)} passes · {fmtNum(c.persons)}P · {fmtNum(c.vehicles)}V
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-all group-hover/r:translate-x-0.5 group-hover/r:text-orange-500" />
                </button>
              ))
            )}
          </div>
        </section>

        <section className={`${SURFACE} flex flex-col ${PAD} xl:col-span-5`} style={delay(120)}>
          <CardHead icon={Layers} tint="from-violet-500 to-fuchsia-600 shadow-violet-500/30" glow={["bg-violet-600/55", "bg-teal-500/35"]} title="Registry & Bulk Pass" subtitle="Companies, bulk batches & profile updates" />
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {[
              { label: "Companies approved", value: d.company.approved, of: d.company.total, href: "/traffic_approval/companies?tab=processed", ring: "#6366f1", bg: "from-indigo-50 to-sky-50" },
              { label: "Bulk approved", value: d.bulk.approved, of: d.bulk.total, href: "/traffic_approval/bulk-pass?tab=approved", ring: "#14b8a6", bg: "from-teal-50 to-emerald-50" },
            ].map((x) => (
              <Link key={x.label} href={x.href} className={`group/g flex min-w-0 flex-col items-start gap-2 min-[480px]:flex-row min-[480px]:items-center min-[480px]:gap-3 rounded-xl sm:rounded-2xl bg-gradient-to-br ${x.bg} p-3 ring-1 ring-slate-200/70 transition-transform hover:-translate-y-0.5`}>
                {slow ? (
                  <Shimmer className="h-14 w-14 rounded-full" />
                ) : (
                  <Ring segments={[{ value: x.value, color: x.ring }, { value: Math.max(0, num(x.of) - num(x.value)), color: "transparent" }]} size={56} stroke={7} track="#e2e8f0">
                    <span className="text-[11px] font-black tabular-nums text-[#0a1e4d]">{Math.round(pctOf(x.value, x.of))}%</span>
                  </Ring>
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 leading-tight">{x.label}</p>
                  <p className="mt-1 text-[20px] font-black leading-none tabular-nums text-[#0a1e4d]">
                    {slow ? "—" : fmtNum(x.value)}
                    <span className="ml-1 text-[11px] font-bold text-slate-400">/ {slow ? "—" : fmtNum(x.of)}</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[
              { label: "Companies pending", value: d.company.pending, icon: Building2, href: "/traffic_approval/companies", tint: "bg-amber-500/10 text-amber-600" },
              { label: "Bulk pending", value: d.bulk.pending, icon: Layers, href: "/traffic_approval/bulk-pass?tab=pending", tint: "bg-orange-500/10 text-orange-600" },
              { label: "Bulk rejected", value: d.bulk.rejected, icon: XCircle, href: "/traffic_approval/bulk-pass?tab=rejected", tint: "bg-rose-500/10 text-rose-600" },
              { label: "Profile updates", value: d.profileUpdates, icon: UserCircle, href: "/traffic_approval/companies", tint: "bg-indigo-500/10 text-indigo-600" },
            ].map(({ label, value, icon: Icon, href, tint }) => (
              <Link key={label} href={href} className="group/l flex min-w-0 items-center gap-2 sm:gap-2.5 rounded-xl sm:rounded-2xl px-2.5 py-2.5 ring-1 ring-slate-200/70 transition-all hover:-translate-y-0.5 hover:shadow-md">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tint} transition-transform group-hover/l:scale-110`}>
                  <Icon className="h-4 w-4" strokeWidth={2.3} />
                </span>
                <div className="min-w-0">
                  <p className="text-[18px] font-black leading-none tabular-nums text-[#0a1e4d]">{slow ? "—" : fmtNum(value)}</p>
                  <p className="mt-0.5 text-[10.5px] font-semibold leading-tight text-slate-500">{label}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* ── Quick action dock ────────────────────────────────────────────── */}
      <nav aria-label="Quick actions" className="tm-rise relative isolate overflow-hidden rounded-[20px] sm:rounded-3xl xl:rounded-[28px] bg-[#0a1e4d] p-2.5 sm:p-4 shadow-[0_24px_48px_-28px_rgba(10,30,77,0.9)] ring-1 ring-white/10" style={delay(60)}>
        <InteractiveDots spacing={16} influence={110} strength={32} />
        <div aria-hidden className="pointer-events-none absolute -left-10 -top-16 h-40 w-64 rounded-full bg-indigo-500/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-10 -bottom-16 h-40 w-64 rounded-full bg-orange-500/30 blur-3xl" />
        <div className="relative grid grid-cols-4 gap-1 sm:grid-cols-8 sm:gap-2">
          {QUICK_LINKS.map(({ label, href, icon: Icon, tint }) => (
            <Link key={label} href={href} className="group/d flex flex-col items-center gap-2 rounded-2xl px-1 py-2.5 text-center transition-colors hover:bg-white/[0.07]">
              <span className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br ${tint} text-white shadow-lg ring-1 ring-inset ring-white/20 transition-transform duration-300 group-hover/d:-translate-y-1.5 group-hover/d:rotate-[-8deg] group-hover/d:scale-110`}>
                <Icon className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <span className="text-[11px] font-bold leading-tight text-white/75 group-hover/d:text-white">{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
