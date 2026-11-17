"use client";

import { useState } from "react";
import {
  TrendingUp, TrendingDown, Wallet, ArrowUpRight,
  RefreshCw, Search, MoreVertical, Lock, Unlock,
  Building2, Calculator, ReceiptText, ChevronRight,
  BarChart3, Percent
} from "lucide-react";
import {
  ComposedChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";
import { exportCSV, exportExcel, exportPDF, ExportMenu } from "@/lib/exporters";
import { toast } from "sonner";

const fmt = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n || 0);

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

const statusStyles = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-200/70",
  "In Review": "bg-blue-50 text-blue-700 ring-blue-200/70",
  Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-200/70",
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  Frozen: "bg-sky-50 text-sky-700 ring-sky-200/70",
};

/* Series colors: brand amber (story series) + validated blue */
const SERIES = { payments: "#f59e0b", topups: "#2a78d6" };

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const by = Object.fromEntries(payload.map((p) => [p.dataKey, p.value]));
  return (
    <div className="w-[168px] rounded-2xl bg-white px-3.5 py-3 shadow-xl ring-1 ring-stone-200/70 text-xs">
      <p className="font-extrabold text-[#1f1f1f] mb-2">{label}</p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 font-medium text-[#52514e]">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES.payments }} />Wallet Payments
          </span>
          <span className="font-extrabold tabular-nums text-[#1f1f1f]">₹{fmt(by.payments ?? 0)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 font-medium text-[#52514e]">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES.topups }} />Wallet Top-ups
          </span>
          <span className="font-extrabold tabular-nums text-[#1f1f1f]">₹{fmt(by.topups ?? 0)}</span>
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
  const toggleFreeze = (id) => setFrozenMap((p) => ({ ...p, [id]: !p[id] }));

  /* Period pills drive both the chart dataset and the KPI figures */
  const WALLET_PERIODS = ["Today", "This Week", "This Month", "This Year"];
  const selectPeriod = (p) => {
    setPeriod(p);
    setChartTab(p === "Today" ? "Daily" : p === "This Week" ? "Weekly" : p === "This Month" ? "Monthly" : "Yearly");
  };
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
  const deltaSub = period === "Today" ? "vs yesterday" : "vs previous period";

  /* Tax panel: 9% + 9% = 18% on wallet-funded payments; delta vs previous period */
  const taxTotal = Math.round(paymentsTotal * 0.18);
  const taxHalf = Math.round(taxTotal / 2);
  const taxDelta = pctDelta(taxTotal, prevPay ? Math.round(prevPay * 0.18) : 0);

  /* Live KPIs derived from the same data the tables below use */
  const isFrozen = (w) => frozenMap[w.id] || w.status === "Frozen";
  const activeWalletCount = companyWallets.filter((w) => !isFrozen(w)).length;
  const totalActiveBalance = companyWallets.filter((w) => !isFrozen(w)).reduce((s, w) => s + (w.balance || 0), 0);
  const pendingRefunds = refundRequests.filter((r) => r.status === "Pending" || r.status === "In Review");
  const pendingRefundAmt = pendingRefunds.reduce((s, r) => s + (r.amount || 0), 0);

  const kpiCards = [
    { label: "Total Wallet Balance", value: "₹" + fmt(totalActiveBalance), change: activeWalletCount + " active · " + (companyWallets.length - activeWalletCount) + " frozen", sub: "Live from wallet controls", neutral: true, icon: Wallet, gradient: "from-blue-600 via-blue-500 to-indigo-500", glow: "shadow-blue-500/30" },
    { label: "Wallet Payments (" + period + ")", value: "₹" + fmt(paymentsTotal), change: payDelta ? payDelta.txt : "—", up: payDelta?.up, neutral: !payDelta, sub: deltaSub, icon: ArrowUpRight, gradient: "from-emerald-600 via-green-500 to-teal-400", glow: "shadow-green-500/30" },
    { label: "Wallet Top-ups (" + period + ")", value: "₹" + fmt(topupsTotal), change: topDelta ? topDelta.txt : "—", up: topDelta?.up, neutral: !topDelta, sub: deltaSub, icon: TrendingUp, gradient: "from-orange-600 via-amber-500 to-amber-400", glow: "shadow-amber-500/30" },
    { label: "Refund Requests", value: pendingRefunds.length + " Pending", change: "₹" + fmt(pendingRefundAmt) + " outstanding", sub: "of " + refundRequests.length + " total requests", neutral: true, icon: RefreshCw, gradient: "from-violet-600 via-purple-500 to-fuchsia-500", glow: "shadow-purple-500/30" },
  ];

  const filteredWallets = companyWallets.filter((w) => w.company.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5">
      {/* Dark hero banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-5 flex flex-wrap items-center justify-between gap-4 shadow-xl ring-1 ring-black/10">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10">
            <Wallet className="h-6 w-6 text-white" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-slate-300 uppercase tracking-wider font-medium leading-tight">Wallet Control &amp; Reporting</p>
            <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-tight">Wallets Overview</h1>
          </div>
        </div>
        <div className="flex items-center gap-3 text-right">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/30 shrink-0">
            <RefreshCw className="w-3.5 h-3.5" />
          </span>
          <div>
            <p className="text-[10px] text-slate-300 uppercase tracking-wider font-medium">Last Updated</p>
            <p className="text-sm font-semibold text-white">17 Oct 2026, 10:28 am</p>
          </div>
        </div>
      </div>

      {/* Report period bar */}
      <div className="rounded-2xl bg-[#0f172a] ring-1 ring-black/10 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300 mr-1">Report Period</span>
          <div className="flex items-center gap-1">
            {WALLET_PERIODS.map((tab) => (
              <button key={tab} onClick={() => selectPeriod(tab)}
                className={"px-3.5 py-2 rounded-xl text-[11px] font-bold transition-all duration-200 ring-1 " + (period === tab ? "bg-white text-[#0f172a] ring-white shadow-sm" : "bg-white/5 text-slate-300 ring-white/10 hover:bg-white/10")}>{tab}</button>
            ))}
            <button onClick={() => toast.info("Custom range", { description: "Pick a start and end date to filter wallet activity" })}
              className="px-3.5 py-2 rounded-xl text-[11px] font-bold text-slate-300 ring-1 ring-white/10 bg-white/5 hover:bg-white/10 hover:text-slate-200 transition-all">Custom Range</button>
          </div>
        </div>
        <ExportMenu
          label="Export Report"
          onExport={(kind) => {
            const base = {
              filename: "wallets_report",
              title: "Wallets Report",
              subtitle: "Company wallets & refund requests",
              headers: ["Company", "Wallet Balance", "Status"],
              rows: companyWallets.map((w) => [w.company, "₹" + fmt(w.balance), frozenMap[w.id] || w.status === "Frozen" ? "Frozen" : "Active"]),
            };
            if (kind === "pdf") return exportPDF(base);
            if (kind === "excel") return exportExcel(base);
            return exportCSV(base);
          }}
        />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((k) => (
          <div key={k.label} className={"relative isolate overflow-hidden rounded-2xl bg-gradient-to-br " + k.gradient + " p-5 text-white shadow-lg " + (k.glow || "")}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 leading-tight break-words">{k.label}</p>
                <p className="text-2xl sm:text-3xl font-black tracking-tight mt-1.5 leading-none tabular-nums break-words">{k.value}</p>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] mt-1.5 leading-tight">
                  {k.neutral
                    ? <span className="font-bold bg-white/15 rounded-full px-2 py-0.5">{k.change}</span>
                    : <>{k.up ? <TrendingUp className="h-3.5 w-3.5 shrink-0" /> : <TrendingDown className="h-3.5 w-3.5 shrink-0" />}
                      <span className="font-extrabold">{k.change}</span></>}
                  <span className="opacity-70 font-medium">{k.sub}</span>
                </div>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 shrink-0">
                <k.icon className="h-4 w-4" strokeWidth={2.2} />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Chart + Tax Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Wallet Activity Chart */}
        <div className="xl:col-span-2 rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[13px] font-extrabold text-[#1f1f1f] flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <BarChart3 className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
                Wallet Activity
              </h2>
              <p className="text-[11px] font-medium text-[#57534e]">Wallet payments and top-ups · selected period</p>
            </div>
            <div className="flex items-center gap-1 rounded-2xl bg-stone-200/60 p-1 ring-1 ring-stone-200/70">
              {PERIOD_TABS.map((tab) => (
                <button key={tab}
                  onClick={() => { setChartTab(tab); setPeriod(tab === "Daily" ? "Today" : tab === "Weekly" ? "This Week" : tab === "Monthly" ? "This Month" : "This Year"); }}
                  className={"px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all duration-200 " + (chartTab === tab ? "bg-white text-[#1f1f1f] shadow-sm ring-1 ring-stone-200/80" : "text-stone-500 hover:text-stone-700 hover:bg-white/50")}
                >{tab}</button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={activeChart} barGap={4} barCategoryGap="28%" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
              <CartesianGrid stroke="#e1e0d9" strokeWidth={1} vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#898781" }} axisLine={false} tickLine={false} tickMargin={8} />
              <YAxis tick={{ fontSize: 10, fill: "#898781" }} axisLine={false} tickLine={false}
                tickFormatter={(v) => v >= 1000000 ? (v/100000).toFixed(0) + "L" : (v/1000).toFixed(0) + "K"} width={52} />
              <Tooltip content={<ChartTip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
              <Bar dataKey="payments" name="Wallet Payments" fill={SERIES.payments} barSize={24} radius={[4, 4, 0, 0]} />
              <Bar dataKey="topups" name="Wallet Top-ups" fill={SERIES.topups} barSize={24} radius={[4, 4, 0, 0]} />
            </ComposedChart>
          </ResponsiveContainer>
          <div className="flex items-center gap-6 mt-3 pl-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#52514e]">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES.payments }} />
              Wallet Payments <span className="font-extrabold tabular-nums text-[#1f1f1f]">₹{fmt(paymentsTotal)}</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#52514e]">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES.topups }} />
              Wallet Top-ups <span className="font-extrabold tabular-nums text-[#1f1f1f]">₹{fmt(topupsTotal)}</span>
            </div>
          </div>
        </div>

        {/* Tax Panel */}
        <div className="rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-5 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-[13px] font-extrabold text-[#1f1f1f] flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <Percent className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
                Tax on Wallet-Funded Payments
              </h2>
              <p className="text-[11px] font-medium text-[#57534e]">Pass-payment tax · selected period</p>
            </div>
            <select
              value={period}
              onChange={(e) => selectPeriod(e.target.value)}
              className="text-[11px] font-semibold text-stone-600 border border-stone-200 rounded-xl px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              {WALLET_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="space-y-3 flex-1">
            <div className="rounded-2xl p-4 ring-1 ring-violet-100 bg-violet-50/60">
              <div className="flex items-center gap-2 mb-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100"><Calculator className="w-3.5 h-3.5 text-violet-600" /></span>
                <span className="text-[10px] font-bold text-violet-700 uppercase tracking-wider">CGST</span>
                <span className="ml-auto text-[10px] bg-violet-200/70 text-violet-800 px-1.5 py-0.5 rounded-full font-extrabold">9%</span>
              </div>
              <p className="text-xl sm:text-2xl font-black tracking-tight text-violet-900 tabular-nums leading-none">₹{fmt(taxHalf)}</p>
            </div>
            <div className="rounded-2xl p-4 ring-1 ring-blue-100 bg-blue-50/60">
              <div className="flex items-center gap-2 mb-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-100"><Calculator className="w-3.5 h-3.5 text-blue-600" /></span>
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">SGST</span>
                <span className="ml-auto text-[10px] bg-blue-200/70 text-blue-800 px-1.5 py-0.5 rounded-full font-extrabold">9%</span>
              </div>
              <p className="text-xl sm:text-2xl font-black tracking-tight text-blue-900 tabular-nums leading-none">₹{fmt(taxHalf)}</p>
            </div>
            <div className="rounded-2xl p-4 bg-[#1f1f1f] ring-1 ring-black/10">
              <div className="flex items-center gap-2 mb-1">
                <ReceiptText className="w-4 h-4 text-stone-300" />
                <span className="text-[10px] font-bold text-stone-300 uppercase tracking-wider">Total Tax (CGST + SGST)</span>
              </div>
              <p className="text-xl sm:text-2xl font-black tracking-tight text-white tabular-nums leading-none">₹{fmt(taxTotal)}</p>
              <div className={"flex items-center gap-1.5 mt-1.5 text-xs " + (taxDelta ? (taxDelta.up ? "text-emerald-400" : "text-rose-400") : "text-stone-400")}>
                {taxDelta ? (taxDelta.up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />) : null}
                <span className="font-bold">{taxDelta ? taxDelta.txt : "—"}</span>
                <span className="text-stone-300">vs previous period</span>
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
                ["CGST", "9%", "₹" + fmt(taxHalf)],
                ["SGST", "9%", "₹" + fmt(taxHalf)],
                ["Total Tax Collected (CGST + SGST)", "18%", "₹" + fmt(taxTotal)],
              ],
            })}
            className="mt-4 flex items-center justify-center gap-2 py-2.5 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded-xl text-xs font-bold transition-colors ring-1 ring-violet-100 active:scale-[0.98]"
          >
            <ReceiptText className="w-3.5 h-3.5" /> Generate Tax Report <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom: Refund Requests + Company Wallet Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Refund Requests */}
        <div className="rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <ReceiptText className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="text-[13px] font-extrabold text-[#1f1f1f] leading-tight">Wallet Refund Requests</h2>
                <p className="text-[11px] font-medium text-[#57534e]">{refundRequests.length} recent requests</p>
              </div>
            </div>
            <button className="flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-800">Review requests <ChevronRight className="w-3.5 h-3.5" /></button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[520px]">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-widest text-[#57534e]">
                  <th className="px-5 py-3 font-bold">#</th>
                  <th className="px-3 py-3 font-bold">Company</th>
                  <th className="px-3 py-3 font-bold text-right">Amount</th>
                  <th className="px-3 py-3 font-bold">Age</th>
                  <th className="px-3 py-3 font-bold">Status</th>
                  <th className="px-3 py-3 font-bold" />
                </tr>
              </thead>
              <tbody>
                {refundRequests.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-stone-50/80 transition-colors"
                    style={{ borderTop: idx ? "1px solid #f5f5f4" : undefined }}>
                    <td className="px-5 py-3.5 font-mono text-[11px] font-semibold text-blue-700 bg-blue-50/40 whitespace-nowrap">{r.id}</td>
                    <td className="px-3 py-3.5 font-bold text-[#1f1f1f]">{r.company}</td>
                    <td className="px-3 py-3.5 text-right tabular-nums font-extrabold text-[#1f1f1f]">₹{fmt(r.amount)}</td>
                    <td className="px-3 py-3.5 font-medium text-stone-500">{r.age}</td>
                    <td className="px-3 py-3.5">
                      <span className={"rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 " + (statusStyles[r.status] || "bg-stone-100 text-stone-600 ring-stone-200")}>{r.status}</span>
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      <button className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-600 transition-colors"><MoreVertical className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Company Wallet Controls */}
        <div className="rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Building2 className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="text-[13px] font-extrabold text-[#1f1f1f] leading-tight">Company Wallet Controls</h2>
                <p className="text-[11px] font-medium text-[#57534e]">Status &amp; balances · {filteredWallets.length} wallets</p>
              </div>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input type="text" placeholder="Search company or ID..." value={search} onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-3 py-2 text-[11px] font-semibold border border-stone-200 rounded-xl bg-stone-50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 focus:bg-white w-48 transition-all" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-widest text-[#57534e]">
                  <th className="px-5 py-3 font-bold">Company</th>
                  <th className="px-3 py-3 font-bold text-right">Balance</th>
                  <th className="px-3 py-3 font-bold">Status</th>
                  <th className="px-3 py-3 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredWallets.map((w, idx) => {
                  const isFrozen = frozenMap[w.id] || w.status === "Frozen";
                  return (
                    <tr key={w.id} className="hover:bg-stone-50/80 transition-colors"
                      style={{ borderTop: idx ? "1px solid #f5f5f4" : undefined }}>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white text-[10px] font-extrabold shrink-0 shadow-sm">{w.company[0]}</span>
                          <span className="font-bold text-[#1f1f1f]">{w.company}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right tabular-nums font-extrabold text-[#1f1f1f]">₹{fmt(w.balance)}</td>
                      <td className="px-3 py-3.5">
                        <span className={"flex items-center gap-1.5 w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 " + (isFrozen ? statusStyles.Frozen : statusStyles.Active)}>
                          <span className={"w-1.5 h-1.5 rounded-full " + (isFrozen ? "bg-sky-500" : "bg-emerald-500")} />
                          {isFrozen ? "Frozen" : "Active"}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <button onClick={() => toggleFreeze(w.id)}
                          className={"inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[10px] font-bold ring-1 transition-all active:scale-95 " + (isFrozen ? "bg-blue-50 text-blue-700 ring-blue-200 hover:bg-blue-100" : "bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100")}
                        >
                          {isFrozen ? <><Unlock className="w-3 h-3" /> Unfreeze</> : <><Lock className="w-3 h-3" /> Freeze</>}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
