"use client";
import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  CheckCircle2, Clock, AlertTriangle, RefreshCw, TrendingUp, TrendingDown, Activity,
} from "lucide-react";
import { exportCSV, exportExcel, exportPDF, ExportMenu } from "@/lib/exporters";

const periods = ["Today", "This Week", "This Month"];

const dataByPeriod = {
  Today: {
    kpi: { collected: 48200, pending: 12300, variance: -1800 },
    spark: {
      collected: [6.2, 8.1, 7.4, 9.8, 8.6, 11.2, 10.4, 12.8, 11.6, 13.9, 13.1, 15.2],
      pending:   [4.8, 4.1, 5.6, 3.9, 4.4, 3.2, 3.8, 2.9, 3.4, 2.4, 2.8, 2.1],
      variance:  [0.4, 0.9, 0.6, 1.2, 0.8, 1.5, 1.1, 1.8, 1.3, 2.1, 1.7, 2.4],
    },
    chart: [
      { category: "Pass Fees",  expected: 25000, collected: 24200 },
      { category: "Overstay",   expected: 8000,  collected: 7600  },
      { category: "Penalties",  expected: 6000,  collected: 5900  },
      { category: "HEP",        expected: 10000, collected: 10500 },
    ],
    table: [
      { category: "Pass Fees",  expected: 25000, collected: 24200, variance: -800,  status: "Partial"  },
      { category: "Overstay",   expected: 8000,  collected: 7600,  variance: -400,  status: "Partial"  },
      { category: "Penalties",  expected: 6000,  collected: 5900,  variance: -100,  status: "Matched"  },
      { category: "HEP",        expected: 10000, collected: 10500, variance: 500,   status: "Matched"  },
    ],
  },
  "This Week": {
    kpi: { collected: 285000, pending: 42000, variance: -5200 },
    spark: {
      collected: [18, 24, 21, 32, 28, 41, 37, 48, 44, 58, 52, 66],
      pending:   [12, 10, 14, 9, 11, 8, 10, 7, 9, 6, 8, 5],
      variance:  [1.2, 1.8, 1.4, 2.6, 2.1, 3.4, 2.8, 4.1, 3.6, 4.8, 4.2, 5.6],
    },
    chart: [
      { category: "Pass Fees",  expected: 140000, collected: 136000 },
      { category: "Overstay",   expected: 52000,  collected: 49000  },
      { category: "Penalties",  expected: 38000,  collected: 36000  },
      { category: "HEP",        expected: 60000,  collected: 64000  },
    ],
    table: [
      { category: "Pass Fees",  expected: 140000, collected: 136000, variance: -4000, status: "Partial"  },
      { category: "Overstay",   expected: 52000,  collected: 49000,  variance: -3000, status: "Partial"  },
      { category: "Penalties",  expected: 38000,  collected: 36000,  variance: -2000, status: "Partial"  },
      { category: "HEP",        expected: 60000,  collected: 64000,  variance: 4000,  status: "Matched"  },
    ],
  },
  "This Month": {
    kpi: { collected: 1120000, pending: 185000, variance: -22000 },
    spark: {
      collected: [72, 96, 88, 124, 112, 151, 138, 176, 162, 201, 188, 226],
      pending:   [48, 42, 51, 38, 44, 33, 39, 28, 34, 24, 30, 21],
      variance:  [4.2, 5.1, 4.6, 6.8, 5.9, 7.6, 6.9, 8.4, 7.8, 9.2, 8.6, 10.4],
    },
    chart: [
      { category: "Pass Fees",  expected: 540000, collected: 520000  },
      { category: "Overstay",   expected: 210000, collected: 198000  },
      { category: "Penalties",  expected: 148000, collected: 145000  },
      { category: "HEP",        expected: 240000, collected: 257000  },
    ],
    table: [
      { category: "Pass Fees",  expected: 540000, collected: 520000,  variance: -20000, status: "Partial"  },
      { category: "Overstay",   expected: 210000, collected: 198000,  variance: -12000, status: "Partial"  },
      { category: "Penalties",  expected: 148000, collected: 145000,  variance: -3000,  status: "Matched"  },
      { category: "HEP",        expected: 240000, collected: 257000,  variance: 17000,  status: "Matched"  },
    ],
  },
};

/* ── Palette roles (validated default data-viz instance, light surface) ─────
   series: collected = amber accent · expected = recessive neutral gray
   status: good / warning / pending(neutral) — always paired with icon + label  */
const C = {
  collected:  "#f59e0b",
  expected:   "#c3c2b7",
  grid:       "#e1e0d9",
  axis:       "#898781",
  ink:        "#1f1f1f",
  ink2:       "#52514e",
  good:       "#0ca30c",
  warn:       "#fab219",
  neutral:    "#c3c2b7",
};

const statusConfig = {
  Matched: { chip: "bg-emerald-50 text-emerald-700 ring-emerald-200/70", icon: CheckCircle2, dot: C.good },
  Partial: { chip: "bg-amber-50 text-amber-700 ring-amber-200/70",     icon: Clock,         dot: C.warn },
  Pending: { chip: "bg-stone-100 text-stone-600 ring-stone-200/70",    icon: AlertTriangle, dot: C.neutral },
};

const fmt = (n) => "₹" + Math.abs(n).toLocaleString("en-IN");
const fmtSigned = (n) => (n < 0 ? "− " : "+ ") + "₹" + Math.abs(n).toLocaleString("en-IN");

/* 12-point sparkline: 2px line, 8px end-dot with 2px surface ring */
function Spark({ points, color, w = 96, h = 30 }) {
  const min = Math.min(...points), max = Math.max(...points);
  const range = max - min || 1;
  const step = w / (points.length - 1);
  const y = (v) => h - ((v - min) / range) * (h - 8) - 4;
  const path = points.map((v, i) => `${i === 0 ? "M" : "L"}${(i * step).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg width={w} height={h} className="shrink-0 overflow-visible" aria-hidden>
      <path d={path} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
      <circle cx={w} cy={y(points[points.length - 1])} r={3.5} fill={color} stroke="#ffffff" strokeWidth={2} />
    </svg>
  );
}

function KpiTile({ label, value, sub, subClass, icon: Icon, gradient, spark, delay = 0 }) {
  return (
    <div
      className={"rise relative isolate overflow-hidden rounded-2xl bg-gradient-to-br " + gradient + " p-4 sm:p-5 text-white shadow-lg last:min-[560px]:max-lg:col-span-2"}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 leading-tight break-words">{label}</p>
          <p className="mt-1.5 text-[22px] sm:text-2xl 2xl:text-3xl font-black tracking-tight tabular-nums leading-none break-words">{value}</p>
          <p className={"mt-1 text-[11px] font-semibold leading-tight " + (subClass || "text-white/70")}>{sub}</p>
        </div>
        <div className="flex flex-col items-end gap-2 pt-0.5 shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 shrink-0">
            <Icon className="h-4 w-4" strokeWidth={2.2} />
          </span>
          {spark && <Spark points={spark} color="#ffffff" />}
        </div>
      </div>
    </div>
  );
}

/* Custom grouped-bar tooltip: text in ink tokens, identity from swatches */
function BarTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const by = Object.fromEntries(payload.map((p) => [p.dataKey, p.value]));
  const exp = by.expected ?? 0, col = by.collected ?? 0;
  const gap = col - exp;
  return (
    <div className="w-[160px] rounded-2xl bg-white px-3.5 py-3 shadow-xl ring-1 ring-stone-200/70 text-xs">
      <p className="font-extrabold mb-2" style={{ color: C.ink }}>{label}</p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 font-medium" style={{ color: C.ink2 }}>
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.collected }} />Collected
          </span>
          <span className="font-extrabold tabular-nums" style={{ color: C.ink }}>{fmt(col)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 font-medium" style={{ color: C.ink2 }}>
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.expected }} />Expected
          </span>
          <span className="font-extrabold tabular-nums" style={{ color: C.ink }}>{fmt(exp)}</span>
        </div>
      </div>
      <div className={"mt-2 pt-2 border-t flex items-center justify-between gap-2 font-bold tabular-nums"}
        style={{ borderColor: C.grid, color: gap < 0 ? "#d03b3b" : C.good }}>
        <span className="font-semibold" style={{ color: C.ink2 }}>{gap < 0 ? "Short" : "Surplus"}</span>
        <span>{fmtSigned(gap)}</span>
      </div>
    </div>
  );
}

export default function ReconciliationPage() {
  const [period, setPeriod] = useState("Today");
  const d = dataByPeriod[period];

  /* health meter segments (one whole split into parts, 28px tall) */
  const counts = {
    Matched: d.table.filter((r) => r.status === "Matched").length,
    Partial: d.table.filter((r) => r.status === "Partial").length,
    Pending: d.table.filter((r) => r.status === "Pending").length,
  };
  const total = d.table.length || 1;
  const segs = [
    { label: "Matched", n: counts.Matched, color: C.good,    ink: "#ffffff" },
    { label: "Partial", n: counts.Partial, color: C.warn,    ink: "#0b0b0b" },
    { label: "Pending", n: counts.Pending, color: C.neutral, ink: "#ffffff" },
  ];
  const rate = Math.round(((d.kpi.collected) / (d.kpi.collected + d.kpi.pending + Math.abs(d.kpi.variance))) * 100) || 100;

  return (
    <div className="pt-1 sm:pt-2 space-y-4 sm:space-y-5">
      <style>{`
        @keyframes riseIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .rise { animation: riseIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) both; }
      `}</style>

      {/* Dark hero banner with period control + export */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl ring-1 ring-black/10">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10 shrink-0">
            <Activity className="h-6 w-6 text-white" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-slate-300 uppercase tracking-wider font-medium leading-tight">Account Reconciliation</p>
            <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-tight">Reconciliation</h1>
            <p className="text-xs text-slate-300 mt-0.5 leading-tight">Expected vs collected revenue analysis</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 w-full sm:w-auto" role="tablist" aria-label="Period">
            {periods.map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                role="tab" aria-selected={period === p}
                className={"flex-1 sm:flex-none px-3 sm:px-3.5 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all duration-200 ring-1 " +
                  (period === p
                    ? "bg-amber-500 text-white ring-amber-400 shadow-sm shadow-amber-500/30"
                    : "bg-white/10 text-slate-300 ring-white/10 hover:bg-white/15")}
              >
                {p}
              </button>
            ))}
          </div>
          <button onClick={() => { /* refresh is a no-op on the static sample data */ }} className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 text-white px-3.5 py-2 text-xs font-bold ring-1 ring-white/10 transition-all active:scale-95">
            <RefreshCw size={13} /> Refresh
          </button>
          <ExportMenu
            label="Export"
            onExport={(kind) => {
              const base = {
                filename: "reconciliation",
                title: "Reconciliation Details",
                subtitle: "Expected vs collected · " + period,
                headers: ["Category", "Expected", "Collected", "Variance", "Status"],
                rows: d.table.map((r) => [r.category, fmt(r.expected), fmt(r.collected), fmtSigned(r.variance), r.status]),
              };
              if (kind === "pdf") return exportPDF(base);
              if (kind === "excel") return exportExcel(base);
              return exportCSV(base);
            }}
          />
        </div>
      </div>

      {/* KPI stat tiles */}
      <div className="grid grid-cols-1 min-[560px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <KpiTile
          label="Total Collected"
          value={fmt(d.kpi.collected)}
          sub={`Collection rate ${rate}% · ${period.toLowerCase()}`}
          icon={TrendingUp}
          gradient="from-emerald-600 via-green-500 to-teal-400"
          spark={d.spark.collected}
        />
        <KpiTile
          label="Pending Reconciliation"
          value={fmt(d.kpi.pending)}
          sub="Awaiting confirmation"
          icon={Clock}
          gradient="from-amber-500 via-amber-400 to-orange-400"
          spark={d.spark.pending}
          delay={70}
        />
        <KpiTile
          label="Variance"
          value={fmtSigned(d.kpi.variance)}
          sub="Expected vs collected gap"
          subClass={d.kpi.variance < 0 ? "text-rose-200" : "text-emerald-100"}
          icon={TrendingDown}
          gradient={d.kpi.variance < 0 ? "from-rose-600 via-rose-500 to-red-400" : "from-blue-600 via-blue-500 to-indigo-500"}
          spark={d.spark.variance}
          delay={140}
        />
      </div>

      {/* Health meter */}
      <div className="rise rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-4 sm:p-5" style={{ animationDelay: "200ms" }}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-3.5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-500">
              <Activity size={14} strokeWidth={2.2} />
            </span>
            <div>
              <h3 className="text-[13px] font-extrabold" style={{ color: C.ink }}>Reconciliation Health</h3>
              <p className="text-[11px] font-medium" style={{ color: C.axis }}>Category match status · {period}</p>
            </div>
          </div>
          <p className="text-[11px] font-bold" style={{ color: C.ink2 }}>
            {segs[0].n}/{total} categories matched
          </p>
        </div>
        {/* tall segmented bar: 28px, 4px corners, 2px surface gap, shares printed inside */}
        <div className="flex h-7 gap-[2px]" role="img" aria-label={`${segs.map((s) => `${s.label}: ${s.n}`).join(", ")}`}>
          {segs.filter((s) => s.n > 0).map((s) => (
            <div
              key={s.label}
              title={`${s.label}: ${s.n} of ${total} (${Math.round((s.n / total) * 100)}%)`}
              className="rounded flex items-center justify-start px-2 overflow-hidden"
              style={{ flexGrow: s.n, flexBasis: 0, background: s.color }}
            >
              {s.n / total >= 0.15 && (
                <span className="text-[11px] font-extrabold" style={{ color: s.ink }}>
                  {Math.round((s.n / total) * 100)}%
                </span>
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {segs.map((s) => (
            <span key={s.label} className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: C.ink2 }}>
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
              {s.label}
              <span className="tabular-nums font-extrabold" style={{ color: C.ink }}>{s.n}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Grouped bar chart */}
      <div className="rise rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-4 sm:p-5 min-w-0" style={{ animationDelay: "260ms" }}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[13px] font-extrabold" style={{ color: C.ink }}>Revenue by Category</h3>
            <p className="text-[11px] font-medium" style={{ color: C.axis }}>Expected vs collected · {period}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {[{ c: C.collected, n: "Collected" }, { c: C.expected, n: "Expected" }].map((l) => (
              <span key={l.n} className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: C.ink2 }}>
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: l.c }} />{l.n}
              </span>
            ))}
          </div>
        </div>
        <div className="h-[220px] sm:h-[260px] -ml-2 sm:ml-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={d.chart} barCategoryGap="24%" barGap={4} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={C.grid} strokeWidth={1} vertical={false} />
            <XAxis dataKey="category" tick={{ fontSize: 11, fill: C.axis }} axisLine={false} tickLine={false} tickMargin={8} interval={0} />
            <YAxis tick={{ fontSize: 11, fill: C.axis }} axisLine={false} tickLine={false} tickFormatter={(v) => "₹" + (v / 1000).toFixed(0) + "k"} width={48} />
            <Tooltip content={<BarTip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
            <Bar dataKey="collected" name="Collected" fill={C.collected} maxBarSize={28} radius={[4, 4, 0, 0]} />
            <Bar dataKey="expected" name="Expected" fill={C.expected} maxBarSize={28} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        </div>
      </div>

      {/* Reconciliation table */}
      <div className="rise rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm overflow-hidden min-w-0" style={{ animationDelay: "320ms" }}>
        <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-stone-100">
          <div>
            <h3 className="text-[13px] font-extrabold" style={{ color: C.ink }}>Reconciliation Details</h3>
            <p className="text-[11px] font-medium" style={{ color: C.axis }}>Line items · {period}</p>
          </div>
        </div>
        <div className="fi-rwrap overflow-x-auto">
          <table className="fi-rtable w-full text-xs">
            <thead>
              <tr className="text-[10px] uppercase tracking-widest" style={{ color: C.axis }}>
                <th className="text-left px-5 py-3 font-bold">Category</th>
                <th className="text-right px-5 py-3 font-bold">Expected</th>
                <th className="text-right px-5 py-3 font-bold">Collected</th>
                <th className="text-right px-5 py-3 font-bold">Variance</th>
                <th className="text-left px-5 py-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {d.table.map((row, idx) => {
                const sc = statusConfig[row.status] || statusConfig.Pending;
                const StatusIcon = sc.icon;
                return (
                  <tr key={idx} className="transition-colors hover:bg-stone-50/80"
                    style={{ borderTop: idx ? "1px solid #f5f5f4" : undefined }}>
                    <td data-primary className="px-5 py-3.5 font-bold" style={{ color: C.ink }}>{row.category}</td>
                    <td data-label="Expected" className="px-5 py-3.5 text-right tabular-nums font-medium" style={{ color: C.ink2 }}>{fmt(row.expected)}</td>
                    <td data-label="Collected" className="px-5 py-3.5 text-right tabular-nums font-extrabold" style={{ color: C.ink }}>{fmt(row.collected)}</td>
                    <td data-label="Variance" className={"px-5 py-3.5 text-right tabular-nums font-extrabold " + (row.variance < 0 ? "text-[#d03b3b]" : "text-emerald-700")}>
                      {fmtSigned(row.variance)}
                    </td>
                    <td data-label="Status" className="px-5 py-3.5">
                      <span className={"inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 " + sc.chip}>
                        <StatusIcon size={11} strokeWidth={2.5} />
                        {row.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-center text-[10px] font-medium pb-2" style={{ color: C.axis }}>
        APACS · Finance Department · Chennai Port Authority · Reconciliation is a static sample dataset.
      </p>
    </div>
  );
}
