"use client";

/**
 * Data-driven insight cards for the Traffic Department dashboard.
 *
 * Chart rules followed (dataviz method):
 *  - status data (approved / pending / rejected / reverted) uses the fixed status
 *    palette and is always paired with a text label;
 *  - identity pairs (persons vs vehicles, account vs e-cash) use the validated
 *    categorical slots 1–2 (blue #257de0, orange #f47230); orange is < 3:1 on
 *    white, so every chart prints its figures as text (relief rule);
 *  - thin marks (≤ 24px columns, 4px rounded data-end, square at the baseline),
 *    2px surface gaps between stacked segments, hairline solid gridlines;
 *  - hover + keyboard focus tooltips that never gate: the trend chart has a
 *    table view, the bars print their values.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, ListChecks, Table2, BarChart3, ShieldBan, Users, CheckCircle2, TrendingUp, Building2 } from "lucide-react";
import InteractiveDots from "./InteractiveDots";

// ── Tokens ───────────────────────────────────────────────────────────────────
const C = {
  surface: "#ffffff",
  ink: "#0a1e4d",
  ink2: "#64748b",
  grid: "#e7e7e7",
  axis: "#c2c2c2",
  good: "#0aac23",
  warning: "#fbb315",
  serious: "#f18a59",
  critical: "#dc3c3d",
  other: "#94a3b8",
  s1: "#257de0",
  s2: "#f47230",
};

const CARD =
  "relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-14px_rgba(15,23,42,0.14)]";

const nf = (v) => Number(v || 0).toLocaleString("en-IN");
const inr = (v) => `₹${Math.round(Number(v || 0)).toLocaleString("en-IN")}`;
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
const fmtDuration = (mins) => {
  if (mins == null) return "—";
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h === 0) return `${m}m`;
  if (h >= 48) return `${Math.round(h / 24)}d`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
};
const dayLabel = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const dayLong = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setW(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

function niceScale(max, target = 4) {
  if (!max || max <= 0) return { max: 4, step: 1 };
  const raw = max / target;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  const step = Math.max(1, Math.round((m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p));
  return { max: Math.ceil(max / step) * step, step };
}

// Gradient accents — same recipe as the dashboard's premium stat cards.
const HEAD = {
  indigo: { chip: "from-indigo-500 to-violet-600", bar: "from-blue-300 via-indigo-300 to-violet-300", a: "bg-indigo-600/60", b: "bg-orange-500/35" },
  blue: { chip: "from-sky-500 to-blue-700", bar: "from-sky-300 via-blue-300 to-indigo-300", a: "bg-blue-600/60", b: "bg-cyan-400/30" },
  emerald: { chip: "from-emerald-500 to-teal-700", bar: "from-emerald-300 via-teal-300 to-cyan-300", a: "bg-emerald-500/45", b: "bg-indigo-600/45" },
  green: { chip: "from-green-500 to-emerald-700", bar: "from-lime-300 via-green-300 to-emerald-300", a: "bg-green-500/45", b: "bg-amber-400/25" },
  crimson: { chip: "from-rose-500 to-red-700", bar: "from-rose-300 via-pink-300 to-fuchsia-300", a: "bg-rose-600/55", b: "bg-orange-500/30" },
};

function CardHeader({ icon: Icon, title, subtitle, right, theme = "indigo" }) {
  const h = HEAD[theme] || HEAD.indigo;
  return (
    <div className="relative isolate mb-3.5 sm:mb-4 flex items-center justify-between gap-3 overflow-hidden bg-[#070f2b] px-4 py-3.5 sm:px-5 sm:py-4">
      <span aria-hidden className={`pointer-events-none absolute -left-10 -top-16 -z-10 h-40 w-56 rounded-full ${h.a} blur-3xl`} />
      <span aria-hidden className={`pointer-events-none absolute -right-10 -bottom-16 -z-10 h-36 w-48 rounded-full ${h.b} blur-3xl`} />
      <InteractiveDots spacing={16} influence={90} strength={26} />
      <span className={`absolute inset-x-0 bottom-0 h-px bg-gradient-to-r ${h.bar} opacity-60`} />
      <div className="relative flex items-center gap-3 min-w-0">
        {Icon && (
          <span className={`relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${h.chip} text-white shadow-lg ring-1 ring-inset ring-white/25 shrink-0`}>
            <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
            <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-[13.5px] sm:text-sm font-extrabold text-white leading-tight line-clamp-2 sm:line-clamp-1">{title}</h3>
          {subtitle && <p className="text-[11px] text-white/60 font-medium leading-snug mt-0.5 line-clamp-2">{subtitle}</p>}
        </div>
      </div>
      {right && <div className="relative shrink-0">{right}</div>}
    </div>
  );
}

// ── 1. Hero: the approver's actionable number ────────────────────────────────
export function QueueHeroCard({ pending, persons, vehicles, companies, avgApprovalMins, myProcessed, loading, mineLoading }) {
  return (
    <div className="relative isolate overflow-hidden rounded-2xl bg-[#070f2b] p-4 sm:p-5 text-white shadow-[0_24px_50px_-24px_rgba(10,30,77,0.9)] ring-1 ring-inset ring-white/10 flex flex-col min-h-[260px] lg:min-h-[300px]">
      <div className="pointer-events-none absolute -left-16 -top-20 -z-10 h-64 w-64 rounded-full bg-indigo-600/60 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 top-8 -z-10 h-56 w-56 rounded-full bg-orange-500/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-[-30%] left-1/3 -z-10 h-52 w-52 rounded-full bg-fuchsia-500/20 blur-3xl" />
      <InteractiveDots />

      <div className="relative flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-100/80">Awaiting your clearance</p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-blue-50 ring-1 ring-inset ring-white/15">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-orange-400" />
          </span>
          Live queue
        </span>
      </div>

      {loading ? (
        <div className="relative mt-4 h-14 w-28 rounded-xl bg-white/15 animate-pulse" />
      ) : (
        <p className="relative mt-3 text-[46px] sm:text-[56px] font-extrabold leading-none tracking-tight">{nf(pending)}</p>
      )}
      <p className="relative mt-2 text-[13px] font-medium text-blue-100/85">
        {loading ? "\u00a0" : `${nf(persons)} persons · ${nf(vehicles)} vehicles · ${nf(companies)} companies`}
      </p>

      <div className="relative mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-100/70">
            <Clock className="h-3 w-3" /> Avg. approval time
          </p>
          <p className="mt-1 text-xl font-extrabold">{loading ? "—" : fmtDuration(avgApprovalMins)}</p>
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-100/70">
            <CheckCircle2 className="h-3 w-3" /> Processed by you
          </p>
          <p className="mt-1 text-xl font-extrabold">{mineLoading && !myProcessed ? "…" : nf(myProcessed)}</p>
        </div>
      </div>

      <Link
        href="/traffic_approval/passes?tab=pending"
        className="relative mt-auto pt-5 group"
      >
        <span className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(249,115,22,0.7)] transition-colors group-hover:bg-orange-600">
          Review pending queue
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </Link>
    </div>
  );
}

// ── 2. Applications received — 14-day stacked columns by current status ─────
const TREND_SERIES = [
  { key: "approved", name: "Approved", color: C.good },
  { key: "pending", name: "Pending", color: C.warning },
  { key: "rejected", name: "Rejected", color: C.critical },
  { key: "other", name: "Other", color: C.other },
];

function topRoundedRect(x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, h, w / 2));
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}

export function ApplicationsTrendChart({ data, loading }) {
  const [wrapRef, width] = useWidth();
  const [hover, setHover] = useState(null);
  const [view, setView] = useState("chart");

  const rows = useMemo(
    () =>
      (data || []).map((d) => ({
        day: d.day,
        received: Number(d.received || 0),
        approved: Number(d.approved || 0),
        pending: Number(d.pending || 0),
        rejected: Number(d.rejected || 0),
        other: Number(d.other || 0),
        revenue: Number(d.revenue || 0),
      })),
    [data],
  );

  const totals = useMemo(() => {
    const t = { received: 0, approved: 0, pending: 0, rejected: 0, other: 0, revenue: 0 };
    rows.forEach((r) => Object.keys(t).forEach((k) => (t[k] += r[k])));
    return t;
  }, [rows]);
  const today = rows[rows.length - 1];
  const empty = !loading && totals.received === 0;
  const series = TREND_SERIES.filter((s) => s.key !== "other" || totals.other > 0);

  // geometry
  const H = 210;
  const M = { top: 10, right: 8, bottom: 26, left: 34 };
  const plotW = Math.max(0, width - M.left - M.right);
  const plotH = H - M.top - M.bottom;
  const n = rows.length || 14;
  const band = n ? plotW / n : 0;
  const barW = Math.max(6, Math.min(24, band * 0.56));
  const maxVal = Math.max(0, ...rows.map((r) => r.received));
  const { max: yMax, step } = niceScale(maxVal);
  const ticks = [];
  for (let v = 0; v <= yMax; v += step) ticks.push(v);
  const y = (v) => M.top + plotH - (v / yMax) * plotH;
  const labelEvery = band < 34 ? 3 : band < 52 ? 2 : 1;

  const hovered = hover != null ? rows[hover] : null;
  const tipLeft = hover != null ? Math.min(Math.max(M.left + band * (hover + 0.5) - 88, 0), Math.max(0, width - 176)) : 0;

  return (
    <div className={`${CARD} flex flex-col min-h-[300px]`}>
      <CardHeader
        icon={TrendingUp}
        theme="indigo"
        title="Applications received — last 14 days"
        subtitle="By current status · not affected by the period filter"
        right={
          <div className="inline-flex rounded-lg bg-white/10 p-0.5 ring-1 ring-white/15 shrink-0" role="group" aria-label="Chart or table view">
            {[
              { k: "chart", icon: BarChart3, label: "Chart" },
              { k: "table", icon: Table2, label: "Table" },
            ].map(({ k, icon: I, label }) => (
              <button
                key={k}
                type="button"
                aria-pressed={view === k}
                onClick={() => setView(k)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${view === k ? "bg-white text-[#0a1e4d] shadow-sm" : "text-white/70 hover:text-white"}`}
              >
                <I className="h-3 w-3" />
                {label}
              </button>
            ))}
          </div>
        }
      />

      {/* Summary + legend (legend carries 14-day totals as visible labels) */}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-4 sm:px-5">
        <div>
          <p className="text-[28px] font-extrabold leading-none text-[#0a1e4d]">{loading ? "—" : nf(totals.received)}</p>
          <p className="mt-1 text-[11px] font-semibold text-slate-500">
            received · {loading ? "—" : nf(today?.received)} today · {loading ? "—" : inr(totals.revenue)} pass value
          </p>
        </div>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
              <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
              {s.name}
              <span className="font-bold text-[#0a1e4d]">{loading ? "—" : nf(totals[s.key])}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative flex-1 px-3 pt-2 pb-3" ref={wrapRef}>
        {view === "table" ? (
          <div className="max-h-[210px] overflow-y-auto px-2 [scrollbar-width:thin]">
            <table className="w-full text-[12px]">
              <thead className="sticky top-0 bg-white">
                <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="py-1.5 font-bold">Day</th>
                  <th className="py-1.5 font-bold text-right">Received</th>
                  {series.map((s) => (
                    <th key={s.key} className="py-1.5 font-bold text-right">{s.name}</th>
                  ))}
                  <th className="py-1.5 font-bold text-right">Value</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {[...rows].reverse().map((r) => (
                  <tr key={r.day} className="border-t border-slate-100 text-slate-700">
                    <td className="py-1.5 font-semibold">{dayLabel(r.day)}</td>
                    <td className="py-1.5 text-right font-bold text-[#0a1e4d]">{nf(r.received)}</td>
                    {series.map((s) => (
                      <td key={s.key} className="py-1.5 text-right">{nf(r[s.key])}</td>
                    ))}
                    <td className="py-1.5 text-right">{inr(r.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            {width > 0 && (
              <svg
                width={width}
                height={H}
                role="img"
                aria-label={`Applications received per day over the last 14 days. Total ${totals.received}.`}
                className={`block transition-opacity ${loading ? "opacity-40" : ""}`}
                onMouseLeave={() => setHover(null)}
              >
                {/* gridlines + y ticks */}
                {ticks.map((t) => (
                  <g key={t}>
                    <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? C.axis : C.grid} strokeWidth="1" shapeRendering="crispEdges" />
                    <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill={C.ink2} style={{ fontVariantNumeric: "tabular-nums" }}>
                      {nf(t)}
                    </text>
                  </g>
                ))}

                {/* stacked columns */}
                {rows.map((r, i) => {
                  const cx = M.left + band * (i + 0.5);
                  const x = cx - barW / 2;
                  const visible = series.filter((s) => r[s.key] > 0);
                  let acc = 0;
                  const dim = hover != null && hover !== i;
                  return (
                    <g key={r.day} opacity={dim ? 0.4 : 1} style={{ transition: "opacity 120ms" }}>
                      {visible.map((s, si) => {
                        const y0 = y(acc);
                        acc += r[s.key];
                        const y1 = y(acc);
                        const isTop = si === visible.length - 1;
                        const gap = isTop ? 0 : 2;
                        const h = Math.max(1, y0 - y1 - gap);
                        const top = y1 + gap;
                        return isTop ? (
                          <path key={s.key} d={topRoundedRect(x, y1, barW, Math.max(1, y0 - y1), 4)} fill={s.color} />
                        ) : (
                          <rect key={s.key} x={x} y={top} width={barW} height={h} fill={s.color} />
                        );
                      })}
                    </g>
                  );
                })}

                {/* x labels */}
                {rows.map((r, i) => {
                  const isLast = i === rows.length - 1;
                  if (!isLast && (rows.length - 1 - i) % labelEvery !== 0) return null;
                  return (
                    <text
                      key={r.day}
                      x={M.left + band * (i + 0.5)}
                      y={H - 8}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isLast ? 700 : 400}
                      fill={isLast ? C.ink : C.ink2}
                    >
                      {isLast ? "Today" : dayLabel(r.day)}
                    </text>
                  );
                })}

                {/* hit targets: the whole day band, bigger than the mark */}
                {rows.map((r, i) => (
                  <rect
                    key={r.day}
                    x={M.left + band * i}
                    y={M.top}
                    width={band}
                    height={plotH}
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={`${dayLong(r.day)}: ${r.received} received, ${r.approved} approved, ${r.pending} pending, ${r.rejected} rejected`}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    style={{ outline: "none", cursor: "default" }}
                  />
                ))}
              </svg>
            )}

            {/* Tooltip — values lead, labels follow, line keys */}
            {hovered && (
              <div
                className="pointer-events-none absolute top-1 z-10 w-44 rounded-xl bg-white px-3 py-2.5 text-[12px] shadow-[0_10px_30px_-10px_rgba(15,23,42,0.35)] ring-1 ring-slate-200"
                style={{ left: tipLeft + 12 }}
              >
                <p className="text-[10px] font-semibold text-slate-500">{dayLong(hovered.day)}</p>
                <p className="mt-0.5 font-extrabold text-[#0a1e4d]">
                  {nf(hovered.received)} <span className="font-semibold text-slate-500">received</span>
                </p>
                <ul className="mt-1.5 space-y-1">
                  {series.map((s) => (
                    <li key={s.key} className="flex items-center gap-2">
                      <span className="h-[2px] w-3 rounded-full" style={{ background: s.color }} />
                      <span className="font-bold text-[#0a1e4d] tabular-nums">{nf(hovered[s.key])}</span>
                      <span className="text-slate-500">{s.name}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 border-t border-slate-100 pt-1.5 font-bold text-[#0a1e4d]">
                  {inr(hovered.revenue)} <span className="font-semibold text-slate-500">value</span>
                </p>
              </div>
            )}

            {empty && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center">
                <p className="inline-block rounded-full bg-slate-50 px-3 py-1.5 text-[12px] font-semibold text-slate-500 ring-1 ring-slate-200">
                  No applications received in the last 14 days
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ── 3. Status split — tall segmented bar (one whole, ≤ 6 parts) ──────────────
export function StatusSplitCard({ approved, pending, rejected, reverted, loading, periodLabel }) {
  const [barRef, barW] = useWidth();
  const [active, setActive] = useState(null);
  const parts = [
    { key: "approved", name: "Approved", value: approved, color: C.good, ink: "#ffffff" },
    { key: "pending", name: "Pending", value: pending, color: C.warning, ink: "#0b0b0b" },
    { key: "rejected", name: "Rejected", value: rejected, color: C.critical, ink: "#ffffff" },
    { key: "reverted", name: "Reverted", value: reverted, color: C.serious, ink: "#0b0b0b" },
  ];
  const total = parts.reduce((s, p) => s + Number(p.value || 0), 0);
  const decided = Number(approved || 0) + Number(rejected || 0);
  const approvalRate = decided > 0 ? pct(approved, decided) : null;
  const shown = parts.filter((p) => p.value > 0);
  const act = active ? parts.find((p) => p.key === active) : null;

  return (
    <div className={`${CARD} flex flex-col`}>
      <CardHeader icon={ListChecks} theme="emerald" title="Application status" subtitle={`Share of all applications · ${periodLabel}`} />
      <div className="px-4 sm:px-5 pb-5 flex-1 flex flex-col">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[28px] font-extrabold leading-none text-[#0a1e4d]">
              {loading ? "—" : approvalRate == null ? <span className="text-lg font-bold text-slate-400">No decisions yet</span> : `${approvalRate}%`}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-slate-500">approval rate (approved ÷ decided)</p>
          </div>
          <p className="text-right text-[11px] font-semibold text-slate-500">
            <span className="block text-base font-extrabold text-[#0a1e4d]">{loading ? "—" : nf(total)}</span>
            applications
          </p>
        </div>

        <div
          ref={barRef}
          className={`mt-4 flex h-7 w-full gap-[2px] ${loading ? "opacity-40" : ""}`}
          role="img"
          aria-label={shown.map((p) => `${p.name} ${p.value} (${pct(p.value, total)}%)`).join(", ") || "No applications"}
        >
          {total === 0 ? (
            <div className="h-full w-full rounded bg-slate-100" />
          ) : (
            shown.map((p) => {
              const share = pct(p.value, total);
              const px = (p.value / total) * barW;
              const label = `${share}%`;
              const fits = px >= label.length * 7.5 + 12;
              return (
                <div
                  key={p.key}
                  tabIndex={0}
                  onMouseEnter={() => setActive(p.key)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(p.key)}
                  onBlur={() => setActive(null)}
                  className="flex h-full items-center rounded px-2 text-[11px] font-bold outline-none transition-[filter] hover:brightness-105 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#0a1e4d]/40"
                  style={{ width: `${(p.value / total) * 100}%`, background: p.color, color: p.ink, minWidth: 3 }}
                >
                  {fits ? label : null}
                </div>
              );
            })
          )}
        </div>
        <p className="mt-1.5 h-4 text-[11px] font-semibold text-slate-500">
          {act ? (
            <>
              <span className="font-bold text-[#0a1e4d]">{nf(act.value)}</span> {act.name.toLowerCase()} · {pct(act.value, total)}%
            </>
          ) : null}
        </p>

        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
          {parts.map((p) => (
            <li key={p.key} className="flex items-center justify-between gap-2 text-[12px]">
              <span className="flex items-center gap-2 font-semibold text-slate-600">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: p.color }} />
                {p.name}
              </span>
              <span className="font-bold text-[#0a1e4d] tabular-nums">{loading ? "—" : nf(p.value)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ── 4. Composition — thin segmented bars with figures beside them ───────────
function ThinSplit({ title, a, b, money }) {
  const total = Number(a.value || 0) + Number(b.value || 0);
  const fmt = money ? inr : nf;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="text-[12px] font-extrabold text-[#0a1e4d]">{fmt(total)}</p>
      </div>
      <div className="mt-2 flex h-2 w-full gap-[2px]">
        {total === 0 ? (
          <div className="h-full w-full rounded-full bg-slate-100" />
        ) : (
          [a, b]
            .filter((p) => p.value > 0)
            .map((p) => (
              <div key={p.name} className="h-full rounded-full" style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />
            ))
        )}
      </div>
      <ul className="mt-2.5 space-y-1.5">
        {[a, b].map((p) => (
          <li key={p.name} className="flex items-center justify-between text-[12px]">
            <span className="flex items-center gap-2 font-semibold text-slate-600">
              <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: p.color }} />
              {p.name}
            </span>
            <span className="tabular-nums">
              <span className="font-bold text-[#0a1e4d]">{fmt(p.value)}</span>
              <span className="ml-1.5 text-slate-400">{pct(p.value, total)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CompositionCard({ persons, vehicles, account, ecash, loading }) {
  return (
    <div className={`${CARD} flex flex-col`}>
      <CardHeader icon={Users} theme="blue" title="Composition" subtitle="Who passes cover, and how they were paid" />
      <div className={`px-4 sm:px-5 pb-5 space-y-5 ${loading ? "opacity-40" : ""}`}>
        <ThinSplit
          title="Entities on passes"
          a={{ name: "Persons", value: persons, color: C.s1 }}
          b={{ name: "Vehicles", value: vehicles, color: C.s2 }}
        />
        <ThinSplit
          title="Revenue by payment mode"
          money
          a={{ name: "Account (HEP)", value: account, color: C.s1 }}
          b={{ name: "E-Cash", value: ecash, color: C.s2 }}
        />
      </div>
    </div>
  );
}

// ── 5. Blacklist by entity type — ranked horizontal bars, one hue ───────────
export function BlacklistByTypeCard({ byType, active, pending, loading }) {
  const rows = [
    { name: "Vehicles", value: Number(byType?.VEHICLE || 0) },
    { name: "Drivers", value: Number(byType?.DRIVER || 0) },
    { name: "Persons", value: Number(byType?.PERSON || 0) },
    { name: "Companies", value: Number(byType?.COMPANY || 0) },
  ].sort((a, b) => b.value - a.value);
  const max = Math.max(0, ...rows.map((r) => r.value));

  return (
    <div className={`${CARD} flex flex-col`}>
      <CardHeader
        icon={ShieldBan}
        theme="crimson"
        title="Blacklist by entity type"
        subtitle="Restriction records, largest first"
        right={
          <Link href="/traffic_approval/blacklist" className="shrink-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-md shadow-orange-500/30 ring-1 ring-inset ring-white/25 transition-transform hover:-translate-y-0.5">
            Manage
          </Link>
        }
      />
      <div className={`px-4 sm:px-5 pb-5 flex-1 flex flex-col ${loading ? "opacity-40" : ""}`}>
        <ul className="space-y-3 mb-4">
          {rows.map((r) => (
            <li key={r.name} className="grid grid-cols-[76px_1fr] items-center gap-3" title={`${r.name}: ${nf(r.value)}`}>
              <span className="text-[12px] font-semibold text-slate-600">{r.name}</span>
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-3 flex-1 min-w-0">
                  <div
                    className="h-full rounded-r-[4px]"
                    style={{ width: max > 0 ? `${(r.value / max) * 100}%` : "0%", minWidth: r.value > 0 ? 3 : 0, background: C.s1 }}
                  />
                </div>
                <span className="w-12 shrink-0 text-right text-[12px] font-bold text-[#0a1e4d] tabular-nums">{nf(r.value)}</span>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-auto grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Active now</p>
            <p className="text-lg font-extrabold text-[#0a1e4d]">{nf(active)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Awaiting ATM</p>
            <p className="text-lg font-extrabold text-[#0a1e4d]">{nf(pending)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}


// ── 6. Top companies by pass value — ranked horizontal bars, one hue ────────
export function TopCompaniesCard({ companies, loading }) {
  const rows = (companies || [])
    .map((c) => ({
      name: c.fullName || c.name || "—",
      value: Number(c.value ?? c.total ?? 0),
      passes: Number(c.passCount || 0),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
  const max = Math.max(0, ...rows.map((r) => r.value));

  return (
    <div className={`${CARD} flex flex-col`}>
      <CardHeader
        icon={Building2}
        theme="green"
        title="Top companies by pass value"
        subtitle="Largest first · hover a row for its pass count"
        right={
          <Link href="/traffic_approval/revenue" className="shrink-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-md shadow-orange-500/30 ring-1 ring-inset ring-white/25 transition-transform hover:-translate-y-0.5">
            Revenue
          </Link>
        }
      />
      <div className={`px-4 sm:px-5 pb-5 flex-1 ${loading ? "opacity-40" : ""}`}>
        {rows.length === 0 ? (
          <p className="py-10 text-center text-[12px] font-semibold text-slate-400">No company revenue in this period</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((r, i) => (
              <li key={`${r.name}-${i}`} title={`${r.name}: ${inr(r.value)} · ${nf(r.passes)} passes`}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[12px] font-semibold text-slate-600">{r.name}</span>
                  <span className="shrink-0 text-[12px] font-bold text-[#0a1e4d] tabular-nums">{inr(r.value)}</span>
                </div>
                <div className="mt-1.5 h-2.5 w-full">
                  <div
                    className="h-full rounded-r-[4px]"
                    style={{ width: max > 0 ? `${(r.value / max) * 100}%` : "0%", minWidth: r.value > 0 ? 3 : 0, background: C.s1 }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
