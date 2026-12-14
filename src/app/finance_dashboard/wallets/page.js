"use client";

import { useState } from "react";
import {
  TrendingUp, TrendingDown, Wallet, ArrowUpRight,
  RefreshCw, Search, MoreVertical, Lock, Unlock,
  Building2, Calculator, ReceiptText, ChevronRight,
  BarChart3, Percent, CalendarRange, X, Inbox, Clock,
} from "lucide-react";
import {
  ComposedChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";
import { exportCSV, exportExcel, exportPDF, ExportMenu } from "@/lib/exporters";
import { toast } from "sonner";
import AnimatedNumber from "../_components/AnimatedNumber";

const fmt = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n || 0);

/* Compact Indian notation for axes & tight spaces: 7.1Cr / 24.5L / 850K */
const fmtCompact = (v) => {
  const n = Math.abs(v || 0);
  if (n >= 1e7) return (v / 1e7).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, "") + "Cr";
  if (n >= 1e5) return (v / 1e5).toFixed(n >= 1e6 ? 0 : 1).replace(/\.0$/, "") + "L";
  if (n >= 1e3) return (v / 1e3).toFixed(0) + "K";
  return String(v || 0);
};

const dailyData = [
  { day: "11 Oct", payments: 2100000, topups: 850000 },
  { day: "12 Oct", payments: 1800000, topups: 920000 },
  { day: "13 Oct", payments: 2400000, topups: 1100000 },
  { day: "14 Oct", payments: 2200000, topups: 780000 },
  { day: "15 Oct", payments: 2800000, topups: 1300000 },
  { day: "16 Oct", payments: 2500000, topups: 1050000 },
  { day: "17 Oct", payments: 2486500, topups: 4763000 },
];
const weeklyData = [
  { day: "W1 Oct", payments: 12000000, topups: 5200000 },
  { day: "W2 Oct", payments: 15000000, topups: 6100000 },
  { day: "W3 Oct", payments: 13500000, topups: 5800000 },
  { day: "W4 Oct", payments: 17200000, topups: 7300000 },
];
const monthlyData = [
  { day: "May", payments: 42000000, topups: 18500000 },
  { day: "Jun", payments: 51000000, topups: 22000000 },
  { day: "Jul", payments: 48000000, topups: 20000000 },
  { day: "Aug", payments: 62000000, topups: 28000000 },
  { day: "Sep", payments: 54000000, topups: 24000000 },
  { day: "Oct", payments: 71000000, topups: 31000000 },
];

const refundRequests = [
  { id: "RW-2026-0214", company: "Oceanic Shipping Ltd", amount: 24500, date: "16 Oct 2026", age: "1 day", status: "Pending" },
  { id: "RW-2026-0213", company: "Kaveri Logistics", amount: 18750, date: "15 Oct 2026", age: "2 days", status: "Pending" },
  { id: "RW-2026-0212", company: "Southern Marine Co.", amount: 32400, date: "14 Oct 2026", age: "3 days", status: "In Review" },
  { id: "RW-2026-0211", company: "Gulf Lines", amount: 15200, date: "13 Oct 2026", age: "4 days", status: "Approved" },
  { id: "RW-2026-0210", company: "Chola Stevedores", amount: 9800, date: "12 Oct 2026", age: "5 days", status: "Approved" },
];

const companyWallets = [
  { id: "W001", company: "Oceanic Shipping Ltd", balance: 842300, status: "Active" },
  { id: "W002", company: "Kaveri Logistics", balance: 518760, status: "Active" },
  { id: "W003", company: "Southern Marine Co.", balance: 1206450, status: "Frozen" },
  { id: "W004", company: "Chola Stevedores", balance: 395680, status: "Active" },
  { id: "W005", company: "Gulf Lines", balance: 723400, status: "Active" },
  { id: "W006", company: "Port Freight Co.", balance: 0, status: "Frozen" },
];

const PERIOD_TABS = ["Daily", "Weekly", "Monthly", "Yearly"];
const WALLET_PERIODS = ["Today", "This Week", "This Month", "This Year"];
const TAB_TO_PERIOD = { Daily: "Today", Weekly: "This Week", Monthly: "This Month", Yearly: "This Year" };
const PERIOD_TO_TAB = Object.fromEntries(Object.entries(TAB_TO_PERIOD).map(([k, v]) => [v, k]));

const statusStyles = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-200/70",
  "In Review": "bg-blue-50 text-blue-700 ring-blue-200/70",
  Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-200/70",
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  Frozen: "bg-sky-50 text-sky-700 ring-sky-200/70",
};
const statusDot = {
  Pending: "bg-amber-500",
  "In Review": "bg-blue-500",
  Approved: "bg-emerald-500",
  Rejected: "bg-rose-500",
  Active: "bg-emerald-500",
  Frozen: "bg-sky-500",
};

/* Series colors: brand amber (story series) + validated blue */
const SERIES = { payments: "#f59e0b", topups: "#2a78d6" };

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60 focus-visible:ring-offset-1";

function StatusPill({ status }) {
  return (
    <span className={"inline-flex items-center gap-1.5 w-fit whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 " + (statusStyles[status] || "bg-stone-100 text-stone-600 ring-stone-200")}>
      <span className={"h-1.5 w-1.5 rounded-full " + (statusDot[status] || "bg-stone-400")} />
      {status}
    </span>
  );
}

function SectionTitle({ icon: Icon, tint, title, subtitle }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <span className={"flex h-8 w-8 items-center justify-center rounded-xl shrink-0 " + tint}>
        <Icon className="h-4 w-4" strokeWidth={2.2} />
      </span>
      <div className="min-w-0">
        <h2 className="text-[13px] sm:text-sm font-extrabold text-[#1f1f1f] leading-tight truncate">{title}</h2>
        {subtitle && <p className="text-[11px] font-medium text-[#57534e] leading-snug">{subtitle}</p>}
      </div>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-stone-100 text-stone-400">
        <Inbox className="h-5 w-5" />
      </span>
      <p className="text-xs font-semibold text-stone-500">{text}</p>
    </div>
  );
}

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const by = Object.fromEntries(payload.map((p) => [p.dataKey, p.value]));
  const net = (by.topups ?? 0) - (by.payments ?? 0);
  return (
    <div className="w-[190px] rounded-2xl bg-white px-3.5 py-3 shadow-xl ring-1 ring-stone-200/70 text-xs">
      <p className="font-extrabold text-[#1f1f1f] mb-2">{label}</p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 font-medium text-[#52514e]">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES.payments }} />Payments
          </span>
          <span className="font-extrabold tabular-nums text-[#1f1f1f]">₹{fmt(by.payments ?? 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 font-medium text-[#52514e]">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES.topups }} />Top-ups
          </span>
          <span className="font-extrabold tabular-nums text-[#1f1f1f]">₹{fmt(by.topups ?? 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-stone-100 pt-1.5 mt-1.5">
          <span className="font-semibold text-stone-500">Net flow</span>
          <span className={"font-extrabold tabular-nums " + (net >= 0 ? "text-emerald-600" : "text-rose-600")}>
            {net >= 0 ? "+" : "−"}₹{fmt(Math.abs(net))}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function WalletsPage() {
  const [chartTab, setChartTab] = useState("Daily");
  const [search, setSearch] = useState("");
  const [frozenMap, setFrozenMap] = useState({ W003: true, W006: true });
  const [period, setPeriod] = useState("Today");

  const chartDataMap = { Daily: dailyData, Weekly: weeklyData, Monthly: monthlyData, Yearly: monthlyData };

  /* frozenMap is the source of truth once a wallet has been toggled; fall back to API status otherwise */
  const isFrozen = (w) => frozenMap[w.id] ?? w.status === "Frozen";

  const toggleFreeze = (w) => {
    const next = !isFrozen(w);
    setFrozenMap((p) => ({ ...p, [w.id]: next }));
    toast[next ? "warning" : "success"](next ? "Wallet frozen" : "Wallet unfrozen", {
      description: `${w.company} (${w.id}) · balance ₹${fmt(w.balance)}`,
    });
  };

  /* Period pills drive both the chart dataset and the KPI figures */
  const selectPeriod = (p) => { setPeriod(p); setChartTab(PERIOD_TO_TAB[p] || "Daily"); };
  const selectTab = (t) => { setChartTab(t); setPeriod(TAB_TO_PERIOD[t] || "Today"); };
  const activeChart = chartDataMap[chartTab] || dailyData;

  /* KPI figures: Today/Week/Month → the latest bucket; Year → the full-year sum */
  const lastOf = (arr) => arr[arr.length - 1];
  const sumKey = (arr, key) => arr.reduce((a, r) => a + (r[key] || 0), 0);
  let paymentsTotal, topupsTotal, prevPay, prevTop;
  if (period === "Today") {
    const c = lastOf(dailyData), p = dailyData[dailyData.length - 2];
    paymentsTotal = c.payments; topupsTotal = c.topups;
    prevPay = p.payments; prevTop = p.topups;
  } else if (period === "This Week") {
    const c = lastOf(weeklyData), p = weeklyData[weeklyData.length - 2];
    paymentsTotal = c.payments; topupsTotal = c.topups;
    prevPay = p.payments; prevTop = p.topups;
  } else if (period === "This Month") {
    const c = lastOf(monthlyData), p = monthlyData[monthlyData.length - 2];
    paymentsTotal = c.payments; topupsTotal = c.topups;
    prevPay = p.payments; prevTop = p.topups;
  } else { /* This Year */
    paymentsTotal = sumKey(monthlyData, "payments"); topupsTotal = sumKey(monthlyData, "topups");
    prevPay = 0; prevTop = 0;
  }

  /* Real period-over-period deltas, computed from the data (never hardcoded) */
  const pctDelta = (cur, prev) => prev
    ? { txt: (cur >= prev ? "+" : "−") + Math.abs(Math.round(((cur - prev) / prev) * 100)) + "%", up: cur >= prev }
    : null;
  const payDelta = pctDelta(paymentsTotal, prevPay);
  const topDelta = pctDelta(topupsTotal, prevTop);
  const deltaSub = period === "Today" ? "vs yesterday" : period === "This Year" ? "year to date" : "vs previous period";

  /* Tax panel: 9% + 9% = 18% on wallet-funded payments; delta vs previous period */
  const taxTotal = Math.round(paymentsTotal * 0.18);
  const taxHalf = Math.round(taxTotal / 2);
  const taxDelta = pctDelta(taxTotal, prevPay ? Math.round(prevPay * 0.18) : 0);

  /* Live KPIs derived from the same data the tables below use */
  const activeWallets = companyWallets.filter((w) => !isFrozen(w));
  const activeWalletCount = activeWallets.length;
  const frozenCount = companyWallets.length - activeWalletCount;
  const totalActiveBalance = activeWallets.reduce((s, w) => s + (w.balance || 0), 0);
  const frozenBalance = companyWallets.filter(isFrozen).reduce((s, w) => s + (w.balance || 0), 0);
  const maxBalance = Math.max(...companyWallets.map((w) => w.balance || 0), 1);
  const pendingRefunds = refundRequests.filter((r) => r.status === "Pending" || r.status === "In Review");
  const pendingRefundAmt = pendingRefunds.reduce((s, r) => s + (r.amount || 0), 0);
  const totalRefundAmt = refundRequests.reduce((s, r) => s + (r.amount || 0), 0);
  const netFlow = topupsTotal - paymentsTotal;

  const kpiCards = [
    { label: "Total Wallet Balance", value: "₹" + fmt(totalActiveBalance), num: totalActiveBalance, format: (n) => "₹" + fmt(n), change: activeWalletCount + " active · " + frozenCount + " frozen", sub: "₹" + fmtCompact(frozenBalance) + " on hold", neutral: true, icon: Wallet, gradient: "from-blue-600 via-blue-500 to-indigo-500", glow: "shadow-blue-500/30" },
    { label: "Wallet Payments", tag: period, value: "₹" + fmt(paymentsTotal), num: paymentsTotal, format: (n) => "₹" + fmt(n), change: payDelta ? payDelta.txt : "YTD", up: payDelta?.up, neutral: !payDelta, sub: deltaSub, icon: ArrowUpRight, gradient: "from-emerald-600 via-green-500 to-teal-400", glow: "shadow-green-500/30" },
    { label: "Wallet Top-ups", tag: period, value: "₹" + fmt(topupsTotal), num: topupsTotal, format: (n) => "₹" + fmt(n), change: topDelta ? topDelta.txt : "YTD", up: topDelta?.up, neutral: !topDelta, sub: deltaSub, icon: TrendingUp, gradient: "from-orange-600 via-amber-500 to-amber-400", glow: "shadow-amber-500/30" },
    { label: "Refund Requests", value: pendingRefunds.length + " Pending", num: pendingRefunds.length, format: (n) => Math.round(n) + " Pending", change: "₹" + fmt(pendingRefundAmt) + " outstanding", sub: "of " + refundRequests.length + " total", neutral: true, icon: RefreshCw, gradient: "from-violet-600 via-purple-500 to-fuchsia-500", glow: "shadow-purple-500/30" },
  ];

  const q = search.trim().toLowerCase();
  const filteredWallets = companyWallets.filter((w) => !q || w.company.toLowerCase().includes(q) || w.id.toLowerCase().includes(q));
  const filteredBalance = filteredWallets.reduce((s, w) => s + (w.balance || 0), 0);

  return (
    <div className="space-y-4 sm:space-y-5 pb-2">
      {/* Dark hero banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-4 sm:p-5 shadow-xl ring-1 ring-black/10">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10 shrink-0">
              <Wallet className="h-5 w-5 sm:h-6 sm:w-6 text-white" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-300 uppercase tracking-wider font-medium leading-tight">Wallet Control &amp; Reporting</p>
              <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-tight">Wallets Overview</h1>
              <p className="text-[11px] text-slate-400 mt-0.5 hidden sm:block">
                {companyWallets.length} company wallets · net flow{" "}
                <span className={"font-bold tabular-nums " + (netFlow >= 0 ? "text-emerald-400" : "text-rose-400")}>
                  {netFlow >= 0 ? "+" : "−"}₹{fmtCompact(Math.abs(netFlow))}
                </span>{" "}
                ({period.toLowerCase()})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-white/5 ring-1 ring-white/10 px-3 py-2 self-start sm:self-auto">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/30 shrink-0">
              <RefreshCw className="w-3.5 h-3.5" />
            </span>
            <div>
              <p className="text-[10px] text-slate-300 uppercase tracking-wider font-medium leading-tight">Last Updated</p>
              <p className="text-xs sm:text-sm font-semibold text-white tabular-nums">17 Oct 2026, 10:28 am</p>
            </div>
          </div>
        </div>
      </div>

      {/* Report period bar */}
      <div className="rounded-2xl bg-[#0f172a] ring-1 ring-black/10 p-2.5 sm:p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300 px-1 sm:mr-1 shrink-0">Report Period</span>
          {/* Horizontally scrollable on small screens instead of overflowing */}
          <div className="-mx-1 px-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex items-center gap-1 w-max" role="tablist" aria-label="Report period">
              {WALLET_PERIODS.map((tab) => (
                <button key={tab} role="tab" aria-selected={period === tab} onClick={() => selectPeriod(tab)}
                  className={"px-3 sm:px-3.5 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all duration-200 ring-1 " + focusRing + " " + (period === tab ? "bg-white text-[#0f172a] ring-white shadow-sm" : "bg-white/5 text-slate-300 ring-white/10 hover:bg-white/10")}>{tab}</button>
              ))}
              <button onClick={() => toast.info("Custom range", { description: "Pick a start and end date to filter wallet activity" })}
                className={"inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap text-slate-300 ring-1 ring-white/10 bg-white/5 hover:bg-white/10 hover:text-slate-200 transition-all " + focusRing}>
                <CalendarRange className="h-3.5 w-3.5" /> Custom Range
              </button>
            </div>
          </div>
        </div>
        <div className="shrink-0 self-stretch md:self-auto flex justify-end">
          <ExportMenu
            label="Export Report"
            onExport={(kind) => {
              const base = {
                filename: "wallets_report",
                title: "Wallets Report",
                subtitle: "Company wallets & refund requests",
                headers: ["Wallet ID", "Company", "Wallet Balance", "Status"],
                rows: companyWallets.map((w) => [w.id, w.company, "₹" + fmt(w.balance), isFrozen(w) ? "Frozen" : "Active"]),
              };
              if (kind === "pdf") return exportPDF(base);
              if (kind === "excel") return exportExcel(base);
              return exportCSV(base);
            }}
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {kpiCards.map((k) => (
          <div key={k.label} className={"group relative isolate overflow-hidden rounded-2xl bg-gradient-to-br " + k.gradient + " p-4 sm:p-5 text-white shadow-lg transition-transform duration-200 hover:-translate-y-0.5 " + (k.glow || "")}>
            <div aria-hidden className="pointer-events-none absolute -right-6 -bottom-6 -z-10 h-24 w-24 rounded-full bg-white/10 transition-transform duration-300 group-hover:scale-110" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-85 leading-tight">
                  {k.label}
                  {k.tag && <span className="ml-1.5 inline-block rounded-md bg-white/20 px-1.5 py-px text-[9px] normal-case tracking-normal align-middle">{k.tag}</span>}
                </p>
                <p className="text-[22px] sm:text-2xl 2xl:text-3xl font-black tracking-tight mt-2 leading-none tabular-nums break-all" title={k.value}>{k.format ? <AnimatedNumber value={k.num} format={k.format} /> : k.value}</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/20 shrink-0">
                <k.icon className="h-4 w-4" strokeWidth={2.2} />
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] mt-3 pt-3 border-t border-white/15 leading-tight">
              {k.neutral
                ? <span className="font-bold bg-white/15 rounded-full px-2 py-0.5">{k.change}</span>
                : <span className="inline-flex items-center gap-1 font-extrabold bg-white/15 rounded-full px-2 py-0.5">
                    {k.up ? <TrendingUp className="h-3 w-3 shrink-0" /> : <TrendingDown className="h-3 w-3 shrink-0" />}
                    {k.change}
                  </span>}
              <span className="opacity-80 font-medium">{k.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Chart + Tax Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Wallet Activity Chart */}
        <div className="lg:col-span-2 rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-4 sm:p-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
            <SectionTitle icon={BarChart3} tint="bg-blue-50 text-blue-600" title="Wallet Activity" subtitle={"Payments vs top-ups · " + period} />
            <div className="flex items-center gap-1 rounded-2xl bg-stone-200/60 p-1 ring-1 ring-stone-200/70 self-start w-full sm:w-auto" role="tablist" aria-label="Chart granularity">
              {PERIOD_TABS.map((tab) => (
                <button key={tab} role="tab" aria-selected={chartTab === tab}
                  onClick={() => selectTab(tab)}
                  className={"flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all duration-200 " + focusRing + " " + (chartTab === tab ? "bg-white text-[#1f1f1f] shadow-sm ring-1 ring-stone-200/80" : "text-stone-500 hover:text-stone-700 hover:bg-white/50")}
                >{tab}</button>
              ))}
            </div>
          </div>

          <div className="h-[220px] sm:h-[260px] xl:h-[290px] -ml-2 sm:ml-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={activeChart} barGap={4} barCategoryGap="24%" margin={{ top: 5, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#e1e0d9" strokeDasharray="3 3" strokeWidth={1} vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#898781" }} axisLine={false} tickLine={false} tickMargin={8} interval="preserveStartEnd" minTickGap={4} />
                <YAxis tick={{ fontSize: 10, fill: "#898781" }} axisLine={false} tickLine={false}
                  tickFormatter={fmtCompact} width={44} />
                <Tooltip content={<ChartTip />} cursor={{ fill: "rgba(0,0,0,0.04)", radius: 6 }} />
                <Bar dataKey="payments" name="Wallet Payments" fill={SERIES.payments} maxBarSize={28} radius={[5, 5, 0, 0]} />
                <Bar dataKey="topups" name="Wallet Top-ups" fill={SERIES.topups} maxBarSize={28} radius={[5, 5, 0, 0]} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Legend / period summary */}
          <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2 mt-4">
            {[
              { label: "Wallet Payments", value: paymentsTotal, color: SERIES.payments },
              { label: "Wallet Top-ups", value: topupsTotal, color: SERIES.topups },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-2.5 rounded-xl bg-stone-50 ring-1 ring-stone-200/60 px-3 py-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: s.color }} />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 truncate">{s.label}</p>
                  <p className="text-sm font-extrabold tabular-nums text-[#1f1f1f] truncate">₹{fmt(s.value)}</p>
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2.5 rounded-xl bg-stone-50 ring-1 ring-stone-200/60 px-3 py-2 min-w-0">
              {netFlow >= 0 ? <TrendingUp className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> : <TrendingDown className="h-3.5 w-3.5 text-rose-600 shrink-0" />}
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 truncate">Net Flow</p>
                <p className={"text-sm font-extrabold tabular-nums truncate " + (netFlow >= 0 ? "text-emerald-700" : "text-rose-700")}>
                  {netFlow >= 0 ? "+" : "−"}₹{fmt(Math.abs(netFlow))}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tax Panel */}
        <div className="rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-4 sm:p-5 flex flex-col min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <SectionTitle icon={Percent} tint="bg-violet-50 text-violet-600" title="Tax on Wallet Payments" subtitle="GST on pass payments" />
            <select
              value={period}
              onChange={(e) => selectPeriod(e.target.value)}
              aria-label="Tax period"
              className="text-[11px] font-semibold text-stone-600 border border-stone-200 rounded-xl px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 cursor-pointer"
            >
              {WALLET_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div className="mb-3 flex items-center justify-between rounded-xl bg-stone-50 ring-1 ring-stone-200/60 px-3 py-2 text-[11px]">
            <span className="font-semibold text-stone-500">Taxable base</span>
            <span className="font-extrabold tabular-nums text-[#1f1f1f]">₹{fmt(paymentsTotal)}</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 flex-1">
            {[
              { name: "CGST", tone: "violet", box: "ring-violet-100 bg-violet-50/60", icon: "bg-violet-100 text-violet-600", label: "text-violet-700", chip: "bg-violet-200/70 text-violet-800", val: "text-violet-900" },
              { name: "SGST", tone: "blue", box: "ring-blue-100 bg-blue-50/60", icon: "bg-blue-100 text-blue-600", label: "text-blue-700", chip: "bg-blue-200/70 text-blue-800", val: "text-blue-900" },
            ].map((t) => (
              <div key={t.name} className={"rounded-2xl p-3.5 sm:p-4 ring-1 min-w-0 " + t.box}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={"flex h-6 w-6 items-center justify-center rounded-lg shrink-0 " + t.icon}><Calculator className="w-3.5 h-3.5" /></span>
                  <span className={"text-[10px] font-bold uppercase tracking-wider " + t.label}>{t.name}</span>
                  <span className={"ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-extrabold " + t.chip}>9%</span>
                </div>
                <p className={"text-lg sm:text-2xl font-black tracking-tight tabular-nums leading-none truncate " + t.val} title={"₹" + fmt(taxHalf)}>₹{fmt(taxHalf)}</p>
              </div>
            ))}
            <div className="col-span-2 lg:col-span-1 rounded-2xl p-3.5 sm:p-4 bg-[#1f1f1f] ring-1 ring-black/10">
              <div className="flex items-center gap-2 mb-1.5">
                <ReceiptText className="w-4 h-4 text-stone-300 shrink-0" />
                <span className="text-[10px] font-bold text-stone-300 uppercase tracking-wider">Total Tax (CGST + SGST)</span>
                <span className="ml-auto text-[10px] bg-white/10 text-stone-200 px-1.5 py-0.5 rounded-full font-extrabold">18%</span>
              </div>
              <p className="text-xl sm:text-2xl font-black tracking-tight text-white tabular-nums leading-none">₹{fmt(taxTotal)}</p>
              <div className={"flex flex-wrap items-center gap-1.5 mt-2 text-xs " + (taxDelta ? (taxDelta.up ? "text-emerald-400" : "text-rose-400") : "text-stone-400")}>
                {taxDelta ? (taxDelta.up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />) : null}
                <span className="font-bold">{taxDelta ? taxDelta.txt : "—"}</span>
                <span className="text-stone-400">{taxDelta ? "vs previous period" : "year to date"}</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => exportPDF({
              filename: "tax_report",
              title: "Tax on Wallet-Funded Pass Payments",
              subtitle: "CGST 9% + SGST 9% · " + period,
              headers: ["Component", "Rate", "Amount"],
              rows: [
                ["Taxable base (wallet payments)", "—", "₹" + fmt(paymentsTotal)],
                ["CGST", "9%", "₹" + fmt(taxHalf)],
                ["SGST", "9%", "₹" + fmt(taxHalf)],
                ["Total Tax Collected (CGST + SGST)", "18%", "₹" + fmt(taxTotal)],
              ],
            })}
            className={"mt-4 flex items-center justify-center gap-2 py-2.5 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded-xl text-xs font-bold transition-colors ring-1 ring-violet-100 active:scale-[0.98] " + focusRing}
          >
            <ReceiptText className="w-3.5 h-3.5" /> Generate Tax Report <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom: Refund Requests + Company Wallet Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
        {/* Refund Requests */}
        <div className="@container rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm overflow-hidden flex flex-col min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 @lg:px-5 py-4 border-b border-stone-100">
            <SectionTitle icon={ReceiptText} tint="bg-amber-50 text-amber-600" title="Wallet Refund Requests"
              subtitle={refundRequests.length + " recent · " + pendingRefunds.length + " awaiting action"} />
            <button
              onClick={() => toast.info("Refund queue", { description: `${pendingRefunds.length} requests · ₹${fmt(pendingRefundAmt)} outstanding` })}
              className={"inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-amber-700 hover:text-amber-800 hover:bg-amber-50 transition-colors " + focusRing}>
              Review requests <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Narrow card (phone, or half-width on a laptop): stacked rows */}
          <ul className="@3xl:hidden divide-y divide-stone-100">
            {refundRequests.map((r) => (
              <li key={r.id} className="px-4 @lg:px-5 py-3 hover:bg-stone-50/70 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-[13px] text-[#1f1f1f] truncate min-w-0" title={r.company}>{r.company}</p>
                  <p className="text-sm font-extrabold tabular-nums text-[#1f1f1f] shrink-0">₹{fmt(r.amount)}</p>
                </div>
                <div className="flex items-center justify-between gap-2 mt-1.5">
                  <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-medium text-stone-500 min-w-0">
                    <span className="font-mono text-[10px] font-semibold text-blue-700">{r.id}</span>
                    <span className="text-stone-300">·</span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap"><Clock className="h-3 w-3" />{r.date}</span>
                    <span className="text-stone-400 whitespace-nowrap">({r.age} ago)</span>
                  </p>
                  <StatusPill status={r.status} />
                </div>
              </li>
            ))}
          </ul>

          {/* Wide card: full table */}
          <div className="hidden @3xl:block flex-1">
            <table className="w-full text-xs">
              <thead className="bg-stone-50/70">
                <tr className="text-left text-[10px] uppercase tracking-widest text-[#57534e]">
                  <th scope="col" className="px-5 py-2.5 font-bold">Request</th>
                  <th scope="col" className="px-3 py-2.5 font-bold">Company</th>
                  <th scope="col" className="px-3 py-2.5 font-bold text-right">Amount</th>
                  <th scope="col" className="px-3 py-2.5 font-bold">Raised</th>
                  <th scope="col" className="px-3 py-2.5 font-bold">Status</th>
                  <th scope="col" className="px-3 py-2.5"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {refundRequests.map((r) => (
                  <tr key={r.id} className="hover:bg-stone-50/80 transition-colors">
                    <td className="px-5 py-3 font-mono text-[11px] font-semibold text-blue-700 whitespace-nowrap">{r.id}</td>
                    <td className="px-3 py-3 font-bold text-[#1f1f1f] max-w-[180px] truncate" title={r.company}>{r.company}</td>
                    <td className="px-3 py-3 text-right tabular-nums font-extrabold text-[#1f1f1f] whitespace-nowrap">₹{fmt(r.amount)}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <p className="font-semibold text-stone-700">{r.date}</p>
                      <p className="text-[10px] font-medium text-stone-400">{r.age} ago</p>
                    </td>
                    <td className="px-3 py-3"><StatusPill status={r.status} /></td>
                    <td className="px-3 py-3 text-right">
                      <button
                        aria-label={"Actions for " + r.id}
                        onClick={() => toast.info(r.id, { description: `${r.company} · ₹${fmt(r.amount)} · ${r.status}` })}
                        className={"p-1.5 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-600 transition-colors " + focusRing}>
                        <MoreVertical className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-auto flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-stone-100 bg-stone-50/60 text-[11px]">
            <span className="font-semibold text-stone-500">Total requested</span>
            <span className="font-extrabold tabular-nums text-[#1f1f1f]">₹{fmt(totalRefundAmt)}</span>
          </div>
        </div>

        {/* Company Wallet Controls */}
        <div className="@container rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm overflow-hidden flex flex-col min-w-0">
          <div className="flex flex-col @lg:flex-row @lg:items-center justify-between gap-3 px-4 @lg:px-5 py-4 border-b border-stone-100">
            <SectionTitle icon={Building2} tint="bg-blue-50 text-blue-600" title="Company Wallet Controls"
              subtitle={`${filteredWallets.length} of ${companyWallets.length} wallets · ${activeWalletCount} active`} />
            <div className="relative w-full @lg:w-56 shrink-0">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
              <input type="search" placeholder="Search company or ID…" value={search} onChange={(e) => setSearch(e.target.value)}
                aria-label="Search wallets"
                className="w-full pl-9 pr-8 py-2 text-xs sm:text-[11px] font-semibold border border-stone-200 rounded-xl bg-stone-50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 focus:bg-white transition-all [&::-webkit-search-cancel-button]:hidden" />
              {search && (
                <button onClick={() => setSearch("")} aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-stone-400 hover:text-stone-600 hover:bg-stone-200/60">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {filteredWallets.length === 0 ? (
            <EmptyState text={`No wallets match “${search}”`} />
          ) : (
            <>
              {/* Narrow card: stacked rows */}
              <ul className="@2xl:hidden divide-y divide-stone-100">
                {filteredWallets.map((w) => {
                  const frozen = isFrozen(w);
                  return (
                    <li key={w.id} className={"px-4 @lg:px-5 py-3 flex items-center gap-3 transition-colors " + (frozen ? "bg-sky-50/40" : "hover:bg-stone-50/70")}>
                      <span className={"h-9 w-9 rounded-xl flex items-center justify-center text-white text-xs font-extrabold shrink-0 shadow-sm " + (frozen ? "bg-gradient-to-br from-sky-400 to-blue-500" : "bg-gradient-to-br from-amber-400 to-orange-500")}>{w.company[0]}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-[13px] text-[#1f1f1f] truncate" title={w.company}>{w.company}</p>
                        <p className="flex items-center gap-1.5 mt-0.5 text-[10.5px] font-semibold">
                          <span className="font-mono text-stone-400">{w.id}</span>
                          <span className={"inline-flex items-center gap-1 " + (frozen ? "text-sky-700" : "text-emerald-700")}>
                            <span className={"h-1.5 w-1.5 rounded-full " + (frozen ? "bg-sky-500" : "bg-emerald-500")} />{frozen ? "Frozen" : "Active"}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <p className={"text-sm font-extrabold tabular-nums " + (w.balance ? "text-[#1f1f1f]" : "text-stone-400")}>₹{fmt(w.balance)}</p>
                        <button onClick={() => toggleFreeze(w)} aria-label={(frozen ? "Unfreeze " : "Freeze ") + w.company}
                          className={"inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10.5px] font-bold ring-1 transition-all active:scale-95 " + focusRing + " " + (frozen ? "bg-blue-50 text-blue-700 ring-blue-200 hover:bg-blue-100" : "bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100")}>
                          {frozen ? <><Unlock className="w-3 h-3" /> Unfreeze</> : <><Lock className="w-3 h-3" /> Freeze</>}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Wide card: full table */}
              <div className="hidden @2xl:block flex-1">
                <table className="w-full text-xs">
                  <thead className="bg-stone-50/70">
                    <tr className="text-left text-[10px] uppercase tracking-widest text-[#57534e]">
                      <th scope="col" className="px-5 py-2.5 font-bold">Company</th>
                      <th scope="col" className="px-3 py-2.5 font-bold text-right">Balance</th>
                      <th scope="col" className="px-3 py-2.5 font-bold">Status</th>
                      <th scope="col" className="px-5 py-2.5 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredWallets.map((w) => {
                      const frozen = isFrozen(w);
                      const share = Math.round(((w.balance || 0) / maxBalance) * 100);
                      return (
                        <tr key={w.id} className={"transition-colors " + (frozen ? "bg-sky-50/30 hover:bg-sky-50/60" : "hover:bg-stone-50/80")}>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={"h-8 w-8 rounded-lg flex items-center justify-center text-white text-[11px] font-extrabold shrink-0 shadow-sm " + (frozen ? "bg-gradient-to-br from-sky-400 to-blue-500" : "bg-gradient-to-br from-amber-400 to-orange-500")}>{w.company[0]}</span>
                              <div className="min-w-0">
                                <p className="font-bold text-[#1f1f1f] truncate max-w-[200px]" title={w.company}>{w.company}</p>
                                <p className="font-mono text-[10px] text-stone-400">{w.id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <p className={"tabular-nums font-extrabold whitespace-nowrap " + (w.balance ? "text-[#1f1f1f]" : "text-stone-400")}>₹{fmt(w.balance)}</p>
                            <div className="ml-auto mt-1 h-1 w-20 rounded-full bg-stone-100 overflow-hidden" title={share + "% of largest wallet"}>
                              <div className={"h-full rounded-full " + (frozen ? "bg-sky-400" : "bg-amber-400")} style={{ width: share + "%" }} />
                            </div>
                          </td>
                          <td className="px-3 py-3"><StatusPill status={frozen ? "Frozen" : "Active"} /></td>
                          <td className="px-5 py-3 text-right">
                            <button onClick={() => toggleFreeze(w)}
                              aria-label={(frozen ? "Unfreeze " : "Freeze ") + w.company}
                              className={"inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[10px] font-bold ring-1 whitespace-nowrap transition-all active:scale-95 " + focusRing + " " + (frozen ? "bg-blue-50 text-blue-700 ring-blue-200 hover:bg-blue-100" : "bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100")}
                            >
                              {frozen ? <><Unlock className="w-3 h-3" /> Unfreeze</> : <><Lock className="w-3 h-3" /> Freeze</>}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="mt-auto flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-stone-100 bg-stone-50/60 text-[11px]">
            <span className="font-semibold text-stone-500">{q ? "Filtered balance" : "Combined balance"}</span>
            <span className="font-extrabold tabular-nums text-[#1f1f1f]">₹{fmt(filteredBalance)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
