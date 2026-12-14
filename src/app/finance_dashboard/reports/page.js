"use client";

import { useState } from "react";
import {
  BarChart3, Download, FileSpreadsheet, FileType2,
  Calendar, RefreshCw, TrendingUp
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import { exportCSV, exportExcel, exportPDF, stamp } from "@/lib/exporters";
import { toast } from "sonner";

const fmt = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n || 0);

const REPORT_TYPES = [
  { id: "revenue", label: "Revenue", color: "amber" },
  { id: "pass", label: "Pass Issuance", color: "blue" },
  { id: "overstay", label: "Overstay", color: "orange" },
  { id: "penalties", label: "Penalties", color: "red" },
  { id: "tax", label: "Tax Summary", color: "purple" },
];

const revenueData = [
  { period: "Apr", value: 380000, prev: 310000 },
  { period: "May", value: 420000, prev: 350000 },
  { period: "Jun", value: 510000, prev: 420000 },
  { period: "Jul", value: 480000, prev: 400000 },
  { period: "Aug", value: 620000, prev: 540000 },
  { period: "Sep", value: 540000, prev: 480000 },
  { period: "Oct", value: 710000, prev: 580000 },
];

const passData = [
  { period: "Apr", daily: 420, monthly: 38, yearly: 5 },
  { period: "May", daily: 510, monthly: 42, yearly: 7 },
  { period: "Jun", daily: 480, monthly: 45, yearly: 6 },
  { period: "Jul", daily: 620, monthly: 51, yearly: 8 },
  { period: "Aug", daily: 540, monthly: 47, yearly: 6 },
  { period: "Sep", daily: 680, monthly: 55, yearly: 9 },
  { period: "Oct", daily: 720, monthly: 58, yearly: 10 },
];

const penaltyData = [
  { period: "Apr", amount: 12000, count: 24 },
  { period: "May", amount: 15000, count: 30 },
  { period: "Jun", amount: 11000, count: 22 },
  { period: "Jul", amount: 18000, count: 36 },
  { period: "Aug", amount: 22000, count: 44 },
  { period: "Sep", amount: 16000, count: 32 },
  { period: "Oct", amount: 25000, count: 50 },
];

const overstayData = [
  { period: "Apr", vehicles: 85, amount: 42500 },
  { period: "May", vehicles: 92, amount: 46000 },
  { period: "Jun", vehicles: 78, amount: 39000 },
  { period: "Jul", vehicles: 110, amount: 55000 },
  { period: "Aug", vehicles: 98, amount: 49000 },
  { period: "Sep", vehicles: 120, amount: 60000 },
  { period: "Oct", vehicles: 135, amount: 67500 },
];

const taxData = [
  { period: "Apr", cgst: 24000, sgst: 24000, total: 48000 },
  { period: "May", cgst: 28000, sgst: 28000, total: 56000 },
  { period: "Jun", cgst: 32000, sgst: 32000, total: 64000 },
  { period: "Jul", cgst: 30000, sgst: 30000, total: 60000 },
  { period: "Aug", cgst: 38000, sgst: 38000, total: 76000 },
  { period: "Sep", cgst: 34000, sgst: 34000, total: 68000 },
  { period: "Oct", cgst: 38420, sgst: 38420, total: 76840 },
];

/* Series colors: brand amber (story series) + validated blue / violet / red */
const SERIES = {
  thisYear: "#f59e0b",
  prevYear: "#c3c2b7",
  daily: "#f59e0b",
  monthly: "#2a78d6",
  yearly: "#6250d6",
  penalty: "#e34948",
  cgst: "#6250d6",
  sgst: "#2a78d6",
  overstay: "#f59e0b",
};

/* Two-series tip: identity from swatches, values in ink tokens, counts shown plain */
const ChartTip = ({ active, payload, label, money = true }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl bg-white px-3.5 py-3 shadow-xl ring-1 ring-stone-200/70 text-xs w-[160px]">
      <p className="font-extrabold text-[#1f1f1f] mb-2">{label}</p>
      <div className="space-y-1.5">
        {payload.map((p) => (
          <div key={p.dataKey} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 font-medium text-[#52514e]">
              <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: p.color }} />
              {p.name}
            </span>
            <span className="font-extrabold tabular-nums text-[#1f1f1f]">
              {money && p.value > 999 ? "₹" + fmt(p.value) : p.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const Tip = (props) => <ChartTip {...props} />;

const grid = { stroke: "#e1e0d9", strokeWidth: 1, vertical: false };
const xTick = { fontSize: 11, fill: "#898781" };
const yTick = { fontSize: 10, fill: "#898781" };

function LegendRow({ items }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {items.map((l) => (
        <span key={l.n} className="flex items-center gap-1.5 text-[11px] font-semibold text-[#52514e]">
          <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: l.c }} />{l.n}
        </span>
      ))}
    </div>
  );
}

function RevenueChart() {
  return (
    <div>
      <div className="mb-3"><LegendRow items={[{ n: "This Year", c: SERIES.thisYear }, { n: "Previous Year", c: SERIES.prevYear }]} /></div>
      <ResponsiveContainer width="100%" height={250}>
        <AreaChart data={revenueData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={SERIES.thisYear} stopOpacity={0.18} />
              <stop offset="100%" stopColor={SERIES.thisYear} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid {...grid} />
          <XAxis dataKey="period" tick={xTick} axisLine={false} tickLine={false} tickMargin={8} />
          <YAxis tick={yTick} axisLine={false} tickLine={false}
            tickFormatter={(v) => "₹" + (v / 100000).toFixed(1) + "L"} width={56} />
          <Tooltip content={<Tip />} />
          <Area type="monotone" dataKey="prev" name="Previous Year" stroke={SERIES.prevYear} fill="none" strokeWidth={2} dot={false} strokeDasharray="5 4" />
          <Area type="monotone" dataKey="value" name="This Year" stroke={SERIES.thisYear} fill="url(#revGrad)" strokeWidth={2.5}
            dot={{ r: 4, fill: SERIES.thisYear, strokeWidth: 2, stroke: "#ffffff" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function PassChart() {
  return (
    <div>
      <div className="mb-3"><LegendRow items={[{ n: "Daily", c: SERIES.daily }, { n: "Monthly", c: SERIES.monthly }, { n: "Yearly", c: SERIES.yearly }]} /></div>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={passData} barGap={4} barCategoryGap="28%" margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid {...grid} />
          <XAxis dataKey="period" tick={xTick} axisLine={false} tickLine={false} tickMargin={8} />
          <YAxis tick={yTick} axisLine={false} tickLine={false} width={44} />
          <Tooltip content={<Tip money={false} />} />
          <Bar dataKey="daily" name="Daily Passes" fill={SERIES.daily} maxBarSize={24} radius={[4, 4, 0, 0]} />
          <Bar dataKey="monthly" name="Monthly Passes" fill={SERIES.monthly} maxBarSize={24} radius={[4, 4, 0, 0]} />
          <Bar dataKey="yearly" name="Yearly Passes" fill={SERIES.yearly} maxBarSize={24} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* Two different-scale measures -> small multiples, not a dual axis */
function OverstayChart() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#57534e] mb-2">Overstay Vehicles</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={overstayData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid {...grid} />
            <XAxis dataKey="period" tick={xTick} axisLine={false} tickLine={false} tickMargin={8} />
            <YAxis tick={yTick} axisLine={false} tickLine={false} width={36} />
            <Tooltip content={<Tip money={false} />} />
            <Bar dataKey="vehicles" name="Vehicles" fill={SERIES.overstay} maxBarSize={24} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#57534e] mb-2">Overstay Charges</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={overstayData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid {...grid} />
            <XAxis dataKey="period" tick={xTick} axisLine={false} tickLine={false} tickMargin={8} />
            <YAxis tick={yTick} axisLine={false} tickLine={false} width={52}
              tickFormatter={(v) => "₹" + (v / 1000).toFixed(0) + "k"} />
            <Tooltip content={<Tip />} />
            <Bar dataKey="amount" name="Charges" fill={SERIES.monthly} maxBarSize={24} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function PenaltyChart() {
  return (
    <div>
      <div className="mb-3"><LegendRow items={[{ n: "Penalty Amount", c: SERIES.penalty }]} /></div>
      <ResponsiveContainer width="100%" height={250}>
        <AreaChart data={penaltyData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="penGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={SERIES.penalty} stopOpacity={0.18} />
              <stop offset="100%" stopColor={SERIES.penalty} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid {...grid} />
          <XAxis dataKey="period" tick={xTick} axisLine={false} tickLine={false} tickMargin={8} />
          <YAxis tick={yTick} axisLine={false} tickLine={false}
            tickFormatter={(v) => "₹" + (v / 1000).toFixed(0) + "k"} width={48} />
          <Tooltip content={<Tip />} />
          <Area type="monotone" dataKey="amount" name="Penalty Amount" stroke={SERIES.penalty} fill="url(#penGrad)" strokeWidth={2.5}
            dot={{ r: 4, fill: SERIES.penalty, strokeWidth: 2, stroke: "#ffffff" }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function TaxChart() {
  return (
    <div>
      <div className="mb-3"><LegendRow items={[{ n: "CGST (9%)", c: SERIES.cgst }, { n: "SGST (9%)", c: SERIES.sgst }]} /></div>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={taxData} barGap={4} barCategoryGap="28%" margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid {...grid} />
          <XAxis dataKey="period" tick={xTick} axisLine={false} tickLine={false} tickMargin={8} />
          <YAxis tick={yTick} axisLine={false} tickLine={false}
            tickFormatter={(v) => "₹" + (v / 1000).toFixed(0) + "k"} width={48} />
          <Tooltip content={<Tip />} />
          <Bar dataKey="cgst" name="CGST (9%)" fill={SERIES.cgst} maxBarSize={24} radius={[4, 4, 0, 0]} />
          <Bar dataKey="sgst" name="SGST (9%)" fill={SERIES.sgst} maxBarSize={24} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const sum = (arr, k) => arr.reduce((a, r) => a + (r[k] || 0), 0);
const revTotal = sum(revenueData, "value");
const revLast = revenueData[revenueData.length - 1], revPrev = revenueData[revenueData.length - 2];
const revBest = revenueData.reduce((b, r) => (r.value > b.value ? r : b), revenueData[0]);
const mom = Math.round(((revLast.value - revPrev.value) / revPrev.value) * 1000) / 10;
const cgstTotal = sum(taxData, "cgst"), sgstTotal = sum(taxData, "sgst");

const SUMMARIES = {
  revenue: [
    { label: "Total Revenue", value: "₹" + fmt(revTotal) },
    { label: "MoM Growth", value: (mom >= 0 ? "+" : "−") + Math.abs(mom) + "%" },
    { label: "Best Month", value: revBest.period + " 2026" },
    { label: "Avg Monthly", value: "₹" + fmt(revTotal / revenueData.length) },
  ],
  pass: [
    { label: "Total Passes Issued", value: "29,750" },
    { label: "Daily Passes", value: "24,870 (83.6%)" },
    { label: "Monthly Passes", value: "4,336 (14.6%)" },
    { label: "Yearly Passes", value: "544 (1.8%)" },
  ],
  overstay: [
    { label: "Total Overstay Cases", value: "718" },
    { label: "Total Charges", value: "₹3,59,000" },
    { label: "Avg per Case", value: "₹500" },
    { label: "Highest Month", value: "Oct 2026 (135)" },
  ],
  penalties: [
    { label: "Total Penalties", value: "238" },
    { label: "Total Amount", value: "₹1,19,000" },
    { label: "Collected", value: "₹89,250 (75%)" },
    { label: "Pending", value: "₹29,750 (25%)" },
  ],
  tax: [
    { label: "Total CGST Collected", value: "₹" + fmt(cgstTotal) },
    { label: "Total SGST Collected", value: "₹" + fmt(sgstTotal) },
    { label: "Total Tax (CGST+SGST)", value: "₹" + fmt(cgstTotal + sgstTotal) },
    { label: "Tax Rate", value: "CGST 9% + SGST 9%" },
  ],
};

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState("revenue");
  const [fromDate, setFromDate] = useState("2026-04-01");
  const [toDate, setToDate] = useState("2026-10-31");

  const charts = {
    revenue: <RevenueChart />,
    pass: <PassChart />,
    overstay: <OverstayChart />,
    penalties: <PenaltyChart />,
    tax: <TaxChart />,
  };

  const summary = SUMMARIES[activeReport] || [];

  const activeLabel = REPORT_TYPES.find(r => r.id === activeReport)?.label;

  /* Per-report export payloads (headers + rows) */
  const EXPORT_SPECS = {
    revenue: { headers: ["Month", "This Year", "Previous Year"], rows: revenueData.map((d) => [d.period, "₹" + fmt(d.value), "₹" + fmt(d.prev)]) },
    pass: { headers: ["Month", "Daily Passes", "Monthly Passes", "Yearly Passes"], rows: passData.map((d) => [d.period, d.daily, d.monthly, d.yearly]) },
    overstay: { headers: ["Month", "Vehicles", "Charges"], rows: overstayData.map((d) => [d.period, d.vehicles, "₹" + fmt(d.amount)]) },
    penalties: { headers: ["Month", "Penalty Amount", "Cases"], rows: penaltyData.map((d) => [d.period, "₹" + fmt(d.amount), d.count]) },
    tax: { headers: ["Month", "CGST (9%)", "SGST (9%)", "Total"], rows: taxData.map((d) => [d.period, "₹" + fmt(d.cgst), "₹" + fmt(d.sgst), "₹" + fmt(d.total)]) },
  };
  const spec = EXPORT_SPECS[activeReport] || EXPORT_SPECS.revenue;
  const runExport = (kind) => {
    const base = {
      filename: activeReport + "_report",
      title: activeLabel + " Report",
      subtitle: `Period ${fromDate} to ${toDate} · ${stamp()}`,
      headers: spec.headers,
      rows: spec.rows,
    };
    if (kind === "pdf") return exportPDF(base);
    if (kind === "excel") return exportExcel(base);
    return exportCSV(base);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Dark hero banner */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl ring-1 ring-black/10">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10 shrink-0">
            <BarChart3 className="h-6 w-6 text-white" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-slate-300 uppercase tracking-wider font-medium leading-tight">Financial Reporting</p>
            <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-tight">Reports</h1>
            <p className="text-xs text-slate-300 mt-0.5 leading-tight">Generate &amp; export analytical reports</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => toast.success("Reports refreshed", { description: "Showing latest sample data" })} className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 text-white px-3.5 py-2 text-xs font-bold ring-1 ring-white/10 transition-all active:scale-95 whitespace-nowrap">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button onClick={() => runExport("pdf")} className="flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-amber-500/30 hover:bg-amber-600 active:scale-95 transition-all whitespace-nowrap">
            <Download className="w-3.5 h-3.5" /> Generate Report
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-4 sm:p-5">
        <div className="flex flex-col xl:flex-row xl:items-end gap-4 sm:gap-5">
          {/* Report Type Tabs */}
          <div className="flex-1 min-w-0">
            <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-2">Report Type</label>
            <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex items-center gap-1 rounded-2xl bg-stone-200/60 p-1 ring-1 ring-stone-200/70 w-max" role="tablist" aria-label="Report type">
              {REPORT_TYPES.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setActiveReport(r.id)}
                  className={
                    "px-3 sm:px-4 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all duration-200 " +
                    (activeReport === r.id
                      ? "bg-white text-[#1f1f1f] shadow-sm ring-1 ring-stone-200/80"
                      : "text-stone-500 hover:text-stone-700 hover:bg-white/50")
                  }
                >
                  {r.label}
                </button>
              ))}
            </div>
            </div>
          </div>
          {/* Date Range */}
          <div className="grid grid-cols-2 gap-3 sm:flex sm:gap-4 items-end">
            {[{ label: "From", val: fromDate, set: setFromDate }, { label: "To", val: toDate, set: setToDate }].map(({ label, val, set }) => (
              <div key={label} className="min-w-0">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-2">{label}</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="date"
                    value={val}
                    onChange={(e) => set(e.target.value)}
                    className="w-full pl-9 pr-2 sm:pr-3 py-2 text-xs font-semibold text-stone-800 border border-stone-200 rounded-xl bg-stone-50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 focus:bg-white transition-all"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chart Preview */}
      <div className="rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-4 sm:p-5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <TrendingUp className="w-3.5 h-3.5" strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="text-[13px] font-extrabold text-[#1f1f1f] leading-tight">{activeLabel} Report Preview</h2>
              <p className="text-[11px] font-medium text-[#57534e]">{fromDate} to {toDate}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => runExport("pdf")} className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-600 rounded-lg text-[11px] font-bold hover:bg-rose-100 ring-1 ring-rose-100 transition-colors">
              <FileType2 className="w-3.5 h-3.5" /> PDF
            </button>
            <button onClick={() => runExport("excel")} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-[11px] font-bold hover:bg-emerald-100 ring-1 ring-emerald-100 transition-colors">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
            <button onClick={() => runExport("csv")} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-[11px] font-bold hover:bg-blue-100 ring-1 ring-blue-100 transition-colors">
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
        </div>
        {charts[activeReport]}
      </div>

      {/* Summary Table */}
      <div className="rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-4">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-500">
            <BarChart3 className="w-3.5 h-3.5" strokeWidth={2.2} />
          </span>
          <h2 className="text-[13px] font-extrabold text-[#1f1f1f]">Summary Statistics</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {summary.map((s) => (
            <div key={s.label} className="rounded-2xl p-3 sm:p-4 ring-1 ring-stone-200/70 bg-stone-50/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1.5 leading-tight break-words">{s.label}</p>
              <p className="text-base sm:text-xl font-black tracking-tight text-[#1f1f1f] tabular-nums leading-tight break-words">{s.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
