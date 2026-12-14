"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { toast } from "sonner";
import AnimatedNumber from "./_components/AnimatedNumber";
import {
  ComposedChart, Bar, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, ReferenceLine,
  AreaChart, Area,
} from "recharts";
import {
  TrendingUp, TrendingDown, FileText, RefreshCw, ChevronRight,
  Wallet, ShieldAlert, Timer, IndianRupee, ArrowUpRight,
  BarChart3, Users, Building2, Receipt, Activity,
} from "lucide-react";

const AGENT_API = process.env.NEXT_PUBLIC_AGENT_API || "http://localhost:5001/api";
const ADMIN_API = process.env.NEXT_PUBLIC_ADMIN_API || "http://localhost:5005/api";
const getH = () => {
  let t = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  if (!t) return {};
  return { Authorization: "Bearer " + t.replace(/^["']|["']$/g, "") };
};
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const fmtMoney = (v) => "₹" + num(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const fmtNum = (v) => num(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const fmtMoneyK = (v) => {
  const n = num(v);
  if (n >= 1e7) return "₹" + (n/1e7).toFixed(1) + "Cr";
  if (n >= 1e5) return "₹" + (n/1e5).toFixed(1) + "L";
  if (n >= 1e3) return "₹" + (n/1e3).toFixed(1) + "K";
  return fmtMoney(n);
};
const MS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const PIE_COLORS = ["#f59e0b","#3b82f6","#10b981","#8b5cf6","#ef4444","#f97316"];

/* Static sample data for the demo trend charts (last 6 months, Jun–Nov) */
const STATIC_REVENUE_TARGET = [
  { label: "Jun", revenue: 4250000, target: 5000000 },
  { label: "Jul", revenue: 3900000, target: 5000000 },
  { label: "Aug", revenue: 6100000, target: 6000000 },
  { label: "Sep", revenue: 5300000, target: 6500000 },
  { label: "Oct", revenue: 7450000, target: 7000000 },
  { label: "Nov", revenue: 8100000, target: 8000000 },
];
const STATIC_YOY = [
  { label: "Jun", prev: 4250000, curr: 4800000 },
  { label: "Jul", prev: 3900000, curr: 4550000 },
  { label: "Aug", prev: 6100000, curr: 6700000 },
  { label: "Sep", prev: 5300000, curr: 5900000 },
  { label: "Oct", prev: 5800000, curr: 6350000 },
  { label: "Nov", prev: 6500000, curr: 7050000 },
];

/* Fallback sample data so "Monthly Revenue Trend" is never empty when the API returns nothing */
const STATIC_REVENUE_FALLBACK = (() => {
  const values = [4820000, 5150000, 4620000, 5900000, 6480000, 7120000];
  const arr = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    arr.push({ label: MS[d.getMonth()], revenue: values[5 - i] });
  }
  return arr;
})();

function Skel({ cls="" }) {
  return React.createElement("div", { className: "animate-pulse rounded-xl bg-stone-200/70 " + cls });
}

function StatCard({ label, value, icon: Icon, color, loading, money, sub, href }) {
  const Wrap = href ? Link : "div";
  const wp = href ? { href } : {};
  return React.createElement(Wrap, { ...wp, className: "relative isolate overflow-hidden rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-3.5 sm:p-5 flex flex-col gap-1 min-w-0 group/kpi " + (href ? "hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer" : "") },
    React.createElement("div", { className: "absolute inset-x-0 top-0 h-[3px] " + color.bar }),
    React.createElement("div", { className: "flex items-start justify-between gap-2" },
      React.createElement("p", { className: "text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-stone-500 leading-tight break-words min-w-0" }, label),
      React.createElement("span", { className: "flex h-8 w-8 items-center justify-center rounded-xl ring-1 " + color.chip + " shrink-0" },
        React.createElement(Icon, { className: "h-4 w-4", strokeWidth: 2.2 })
      )
    ),
    loading ? React.createElement(Skel, { cls: "h-9 w-24 sm:w-32 mt-1" }) :
      React.createElement("p", { className: "mt-1.5 text-lg min-[400px]:text-xl sm:text-2xl 2xl:text-3xl font-black tabular-nums text-[#1f1f1f] leading-none break-all" },
        React.createElement(AnimatedNumber, { value: num(value), format: money ? fmtMoney : fmtNum })
      ),
    !loading && sub && React.createElement("p", { className: "mt-0.5 pr-4 text-[10.5px] sm:text-[11px] text-stone-500 font-medium leading-tight break-words" }, sub),
    href && React.createElement(ArrowUpRight, { className: "absolute right-3 bottom-3 sm:right-4 sm:bottom-4 h-4 w-4 text-stone-300 group-hover/kpi:text-amber-500 transition-colors", "aria-hidden": true })
  );
}

/* Light tooltip for the revenue trend card */
function RevTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const v = payload.find((p) => p.dataKey === "revenue")?.value ?? 0;
  return (
    <div className="rounded-2xl bg-white/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl shadow-violet-900/10 ring-1 ring-violet-100 text-xs">
      <p className="text-[10px] font-bold uppercase tracking-wider text-violet-500">{label}</p>
      <p className="mt-0.5 text-sm font-black tabular-nums text-[#1f1f1f]">{fmtMoney(v)}</p>
    </div>
  );
}

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white rounded-2xl shadow-xl border border-stone-100 px-4 py-3 text-xs">
      <p className="font-bold text-stone-700 mb-2">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 mb-1">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />
          <span className="text-stone-500">{p.name}:</span>
          <span className="font-extrabold text-stone-800">{fmtMoney(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

function SampleTag({ tone = "amber" }) {
  return (
  <span className={"text-[10px] font-bold uppercase tracking-wider rounded-full px-2 py-1 border " +
    (tone === "blue" ? "text-blue-700 bg-blue-50 border-blue-100" : tone === "emerald" ? "text-emerald-700 bg-emerald-50 border-emerald-100" : "text-amber-700 bg-amber-50 border-amber-100")}>Sample</span>
  );
}
function MiniStat({ label, value, tone }) {
  return (
  <div className="rounded-xl bg-stone-50 ring-1 ring-stone-200/60 px-3 py-2 min-w-0">
    <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-stone-500 truncate">{label}</p>
    <p className={"text-xs sm:text-sm font-extrabold tabular-nums truncate " + (tone || "text-[#1f1f1f]")}>{value}</p>
  </div>
  );
}

export default function FinanceDashboard() {
  const [stats, setStats] = useState(null);
  const [revenueData, setRevenueData] = useState(STATIC_REVENUE_FALLBACK);
  const [revenueIsSample, setRevenueIsSample] = useState(true);
  const [passTypeData, setPassTypeData] = useState([]);
  const [ovStats, setOvStats] = useState(null);
  const [blStats, setBlStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setRefreshing(true);
    const h = getH();
    try {
      const kpi = await axios.get(AGENT_API + "/pass-request/dashboard-stats", { headers: h }).catch(() => null);
      if (kpi?.data?.success) setStats(kpi.data);

      setChartLoading(true);
      // Last six calendar months of approved revenue, grouped by month on the server.
      const today = new Date();
      const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
      const sixMonthsAgo = ymd(new Date(today.getFullYear(), today.getMonth() - 5, 1));
      const range = { fromDate: sixMonthsAgo, toDate: ymd(today) };
      const rev = await axios.get(AGENT_API + "/reports/revenue-report", { headers: h, params: { ...range, groupBy: "month", limit: 12 } }).catch(() => null);
      if (rev?.data?.success) {
        const map = {};
        (rev.data.data || []).forEach((r) => {
          if (r.groupLabel) map[r.groupLabel] = num(r.approvedAmount ?? 0);
        });
        const result = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(); d.setMonth(d.getMonth()-i);
          const k = d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
          result.push({ label: MS[d.getMonth()], revenue: map[k] || 0 });
        }
        if (result.some((r) => r.revenue > 0)) {
          setRevenueData(result);
          setRevenueIsSample(false);
        }
      }

      const pt = await axios.get(AGENT_API + "/reports/type-of-pass-issued", { headers: h, params: { ...range, limit: 10 } }).catch(() => null);
      if (pt?.data?.success) {
        // KPIs carry the full-range totals per holder type (Person / Driver / Vehicle).
        setPassTypeData((pt.data.kpis || []).filter((k) => k.key !== "total" && num(k.value) > 0).map((k) => ({ name: k.label, value: num(k.value) })));
      }
      setChartLoading(false);

      const ov = await axios.get(ADMIN_API + "/overstay/stats", { headers: h }).catch(() => null);
      if (ov?.data) setOvStats(ov.data);
      const bl = await axios.get(ADMIN_API + "/blacklist/stats", { headers: h }).catch(() => null);
      if (bl?.data) setBlStats(bl.data);

      setLastRefresh(new Date());
    } catch { if (!silent) toast.error("Failed to load dashboard data"); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { fetchAll(); const id=setInterval(()=>fetchAll(true),5*60*1000); return()=>clearInterval(id); }, [fetchAll]);

  const totalRev  = num(stats?.revenue?.total ?? 0);
  const totalPass = num(stats?.pass?.total    ?? 0);
  const pendingP  = num(stats?.pass?.pending  ?? 0);
  const monthRev  = num(stats?.revenue?.month ?? 0);
  const todayRev  = num(stats?.revenue?.today ?? 0);
  const ovCh      = ovStats?.data?.charges ?? {};
  const ovOut     = num(ovCh.total_pending_amount ?? 0);
  const blD       = blStats?.data ?? blStats ?? {};
  const penAmt    = num(blD.pending_penalties_sum ?? 0);
  const totalBl   = num(blD.active_blacklisted ?? 0);

  const COLORS = {
    amber:   { bar:"bg-amber-500",   chip:"bg-amber-50 text-amber-600 ring-amber-100" },
    blue:    { bar:"bg-blue-500",    chip:"bg-blue-50 text-blue-600 ring-blue-100" },
    emerald: { bar:"bg-emerald-500", chip:"bg-emerald-50 text-emerald-600 ring-emerald-100" },
    rose:    { bar:"bg-rose-500",    chip:"bg-rose-50 text-rose-600 ring-rose-100" },
    violet:  { bar:"bg-violet-500",  chip:"bg-violet-50 text-violet-600 ring-violet-100" },
    teal:    { bar:"bg-teal-500",    chip:"bg-teal-50 text-teal-600 ring-teal-100" },
  };

  /* ── Derived figures for chart summaries ── */
  const sumBy = (arr, k) => arr.reduce((a, r) => a + num(r[k]), 0);
  const rev6Total = sumBy(revenueData, "revenue");
  const rev6Avg = revenueData.length ? rev6Total / revenueData.length : 0;
  const revBest = revenueData.reduce((b, r) => (num(r.revenue) > num(b?.revenue) ? r : b), revenueData[0]);
  const revLast = revenueData[revenueData.length - 1], revPrev = revenueData[revenueData.length - 2];
  const revMoM = revPrev && num(revPrev.revenue) ? ((num(revLast.revenue) - num(revPrev.revenue)) / num(revPrev.revenue)) * 100 : null;

  const tgtHits = STATIC_REVENUE_TARGET.filter((r) => r.revenue >= r.target).length;
  const tgtAttain = (sumBy(STATIC_REVENUE_TARGET, "revenue") / (sumBy(STATIC_REVENUE_TARGET, "target") || 1)) * 100;
  const yoyGrowth = ((sumBy(STATIC_YOY, "curr") - sumBy(STATIC_YOY, "prev")) / (sumBy(STATIC_YOY, "prev") || 1)) * 100;
  const passTotal = passTypeData.reduce((a, d) => a + d.value, 0);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const pct = (v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1) + "%";

  const cardCls = "bg-white rounded-2xl sm:rounded-3xl shadow-sm ring-1 ring-stone-200/70 p-4 sm:p-5 min-w-0";
  return (
    <div className="pt-1 sm:pt-2 space-y-4 sm:space-y-5">

      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-4 sm:p-5 shadow-xl ring-1 ring-black/10">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-amber-500 shadow-lg shadow-amber-500/30 shrink-0">
              <IndianRupee className="h-5 w-5 sm:h-6 sm:w-6 text-white" strokeWidth={2.4} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs text-slate-300 uppercase tracking-wider font-medium leading-tight">{greeting} · Finance Department</p>
              <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-tight">Finance Overview</h1>
              <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-tight">
                Today <span className="font-bold text-amber-300 tabular-nums">{loading ? "…" : fmtMoney(todayRev)}</span>
                <span className="mx-1.5 text-slate-600">·</span>
                This month <span className="font-bold text-white tabular-nums">{loading ? "…" : fmtMoney(monthRev)}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-stretch md:self-auto">
            <div className="flex-1 md:flex-none rounded-xl bg-white/5 ring-1 ring-white/10 px-3 py-2">
              <p className="text-[10px] text-slate-400 uppercase tracking-wider font-medium leading-tight">Last refreshed</p>
              <p className="text-xs font-semibold text-white tabular-nums">
                {lastRefresh ? lastRefresh.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }) : "—"}
                <span className="text-slate-400 font-medium"> · auto every 5 min</span>
              </p>
            </div>
            <button
              onClick={() => { fetchAll(true); toast.success("Refreshing dashboard"); }}
              disabled={refreshing}
              aria-label="Refresh dashboard"
              className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 text-white px-3.5 py-2.5 text-xs font-bold ring-1 ring-white/10 transition-all active:scale-95 disabled:opacity-60 shrink-0">
              <RefreshCw className={"h-3.5 w-3.5 " + (refreshing ? "animate-spin" : "")} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick nav cards */}
      <nav aria-label="Finance sections" className="grid grid-cols-3 md:grid-cols-6 gap-2 sm:gap-3">
        {[
          { href:"/finance_dashboard/wallets",        icon:Wallet,      label:"Wallets",   color:"bg-amber-500" },
          { href:"/finance_dashboard/revenue",        icon:TrendingUp,  label:"Revenue",   color:"bg-blue-500" },
          { href:"/finance_dashboard/customers",      icon:Users,       label:"Customers", color:"bg-emerald-500" },
          { href:"/finance_dashboard/reconciliation", icon:Activity,    label:"Reconcile", color:"bg-violet-500" },
          { href:"/finance_dashboard/invoice",        icon:Receipt,     label:"Invoices",  color:"bg-rose-500" },
          { href:"/finance_dashboard/reports",        icon:BarChart3,   label:"Reports",   color:"bg-indigo-500" },
        ].map(({ href, icon: Icon, label, color }) => (
          <Link key={href} href={href}
            className="flex flex-col items-center gap-2 bg-white rounded-2xl ring-1 ring-stone-200/70 shadow-sm px-2 py-3 sm:p-4 hover:-translate-y-0.5 hover:shadow-md hover:ring-amber-200 transition-all group min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60">
            <span className={"flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl " + color + " shadow-sm group-hover:scale-110 transition-transform"}>
              <Icon className="h-5 w-5 text-white" strokeWidth={2.2} />
            </span>
            <span className="text-[11px] sm:text-xs font-bold text-stone-700 truncate max-w-full">{label}</span>
          </Link>
        ))}
      </nav>

      {/* KPI Row */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4">
        <StatCard label="Total Revenue Collected" value={totalRev}  icon={IndianRupee} color={COLORS.amber}   loading={loading} money sub="All time · tap for breakdown" href="/finance_dashboard/revenue" />
        <StatCard label="Passes Issued"           value={totalPass} icon={FileText}    color={COLORS.blue}    loading={loading}       sub={fmtNum(pendingP) + " pending approval"} href="/finance_dashboard/wallets" />
        <StatCard label="Overstay Outstanding"    value={ovOut}     icon={Timer}       color={COLORS.rose}    loading={loading} money sub="Pending collection" href="/finance_dashboard/reconciliation" />
        <StatCard label="Penalty Dues"            value={penAmt}    icon={ShieldAlert} color={COLORS.violet}  loading={loading} money sub={totalBl + " entities blacklisted"} href="/finance_dashboard/penalties" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">

        {/* Revenue Chart — white card: violet bars, cyan latest month + trend line */}
        <div className="fi-rev-card lg:col-span-2 relative isolate overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-5 min-w-0 text-[#1f1f1f] bg-white ring-1 ring-stone-200/70 shadow-sm">
          {/* ambient light */}
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 -z-10 h-64 w-64 rounded-full bg-violet-200/40 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-20 -z-10 h-64 w-64 rounded-full bg-cyan-100/50 blur-3xl" />

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-md shadow-violet-500/30 shrink-0">
                <TrendingUp className="h-5 w-5 text-white" strokeWidth={2.4} />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-[15px] font-extrabold text-[#1f1f1f] leading-tight">Monthly Revenue Trend</h3>
                <p className="text-[11px] text-stone-500 font-medium leading-tight">Last 6 months · pass fee collections</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {revenueIsSample && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700 bg-violet-50 ring-1 ring-violet-200 rounded-full px-2 py-1">Sample</span>
              )}
              <Link href="/finance_dashboard/revenue"
                className="inline-flex items-center gap-0.5 text-[11px] font-bold text-violet-700 bg-violet-50 ring-1 ring-violet-200 rounded-full pl-2.5 pr-1.5 py-1 hover:bg-violet-100 transition-colors">
                View all <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* headline: latest month + change */}
          {!chartLoading && revenueData.length > 0 && revLast && (
            <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-1">
              <p className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums leading-none">
                <AnimatedNumber value={num(revLast.revenue)} format={fmtMoney} />
              </p>
              <span className="text-[11px] font-semibold text-stone-500 pb-0.5">{revLast.label} collections</span>
              {revMoM != null && (
                <span className={"inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ring-1 mb-0.5 " +
                  (revMoM >= 0 ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-rose-50 text-rose-700 ring-rose-200")}>
                  {revMoM >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {pct(revMoM)} <span className="font-semibold opacity-75">vs {revPrev?.label}</span>
                </span>
              )}
            </div>
          )}

          {chartLoading ? <div className="mt-4 h-[220px] w-full rounded-2xl bg-stone-100 animate-pulse" /> : revenueData.length === 0 ? (
            <div className="mt-4 h-[220px] flex flex-col items-center justify-center gap-2 text-stone-400">
              <BarChart3 className="h-10 w-10 opacity-40" /><p className="text-xs font-semibold">No revenue data</p>
            </div>
          ) : (
            <div className="mt-3 h-[200px] sm:h-[230px] -ml-2 sm:ml-0">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={revenueData} margin={{ top:14, right:8, left:0, bottom:0 }}>
                  <defs>
                    <linearGradient id="revBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#c4b5fd" stopOpacity={0.35} />
                    </linearGradient>
                    <linearGradient id="revBarHot" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity={1} />
                      <stop offset="100%" stopColor="#67e8f9" stopOpacity={0.4} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 6" stroke="#eef0f4" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize:10, fill:"#57534e", fontWeight: 600 }} axisLine={false} tickLine={false} tickMargin={8} />
                  <YAxis tick={{ fontSize:10, fill:"#a8a29e" }} axisLine={false} tickLine={false} tickFormatter={fmtMoneyK} width={48} />
                  <Tooltip content={<RevTip />} cursor={{ fill:"rgba(139,92,246,0.06)", radius: 8 }} />
                  <ReferenceLine y={rev6Avg} stroke="#a78bfa" strokeDasharray="4 4"
                    label={{ value: "avg " + fmtMoneyK(rev6Avg), position: "insideBottomLeft", fill: "#7c3aed", fontSize: 10, fontWeight: 700 }} />
                  <Bar dataKey="revenue" name="Revenue" radius={[8,8,2,2]} maxBarSize={38}>
                    {revenueData.map((_, i) => (
                      <Cell key={i} fill={i === revenueData.length - 1 ? "url(#revBarHot)" : "url(#revBar)"} />
                    ))}
                  </Bar>
                  <Line className="fi-rev-line" type="monotone" dataKey="revenue" name="Trend" stroke="#0891b2" strokeWidth={2.5}
                    dot={{ r: 3.5, fill: "#ffffff", stroke: "#0891b2", strokeWidth: 2 }}
                    activeDot={{ r: 5.5, fill: "#0891b2", stroke: "#ffffff", strokeWidth: 2 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}

          {!chartLoading && revenueData.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
              {[
                { label: "6-month total", value: fmtMoneyK(rev6Total), dot: "bg-violet-500" },
                { label: "Monthly avg", value: fmtMoneyK(rev6Avg), dot: "bg-violet-300" },
                { label: "Best month", value: revBest ? revBest.label + " · " + fmtMoneyK(revBest.revenue) : "—", dot: "bg-cyan-500" },
                { label: "vs last month", value: revMoM == null ? "—" : pct(revMoM), dot: revMoM != null && revMoM < 0 ? "bg-rose-400" : "bg-emerald-400",
                  tone: revMoM == null ? "text-[#1f1f1f]" : revMoM >= 0 ? "text-emerald-600" : "text-rose-600" },
              ].map((m) => (
                <div key={m.label} className="rounded-xl bg-stone-50/80 ring-1 ring-stone-200/70 px-3 py-2 min-w-0">
                  <p className="flex items-center gap-1.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-stone-500 truncate">
                    <span className={"h-1.5 w-1.5 rounded-full shrink-0 " + m.dot} />{m.label}
                  </p>
                  <p className={"text-xs sm:text-sm font-extrabold tabular-nums truncate mt-0.5 " + (m.tone || "text-[#1f1f1f]")}>{m.value}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pass Type Pie */}
        <div className={cardCls + " flex flex-col"}>
          <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
            <div className="min-w-0">
              <h3 className="text-[13px] sm:text-sm font-extrabold text-[#1f1f1f] leading-tight">Pass Type Distribution</h3>
              <p className="text-[11px] text-stone-500 font-medium leading-tight">Issued passes by category</p>
            </div>
          </div>
          {chartLoading ? <Skel cls="h-44 w-44 rounded-full mx-auto my-4" /> : passTypeData.length === 0 ? (
            <div className="flex-1 min-h-[120px] lg:min-h-[180px] flex flex-col items-center justify-center gap-1.5 text-center rounded-2xl border border-dashed border-stone-200 bg-stone-50/60 px-4 py-6 mt-2">
              <BarChart3 className="h-7 w-7 text-stone-300" />
              <p className="text-xs font-bold text-stone-500">No passes issued yet</p>
              <p className="text-[11px] text-stone-400 font-medium">The category split appears once passes are issued.</p>
            </div>
          ) : (
            <div className="flex flex-col min-[480px]:max-lg:flex-row min-[480px]:max-lg:items-center gap-3">
              <div className="relative h-[180px] w-full min-[480px]:max-lg:w-1/2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={passTypeData} cx="50%" cy="50%" innerRadius={52} outerRadius={78} paddingAngle={2} dataKey="value" stroke="none">
                      {passTypeData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v,n) => [fmtNum(v), n]} contentStyle={{ borderRadius:"12px", border:"1px solid #e2e8f0", fontSize:"11px" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-black tabular-nums text-[#1f1f1f] leading-none">{fmtNum(passTotal)}</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mt-1">Passes</span>
                </div>
              </div>
              <ul className="space-y-1.5 flex-1 min-w-0">
                {passTypeData.map((d,i) => (
                  <li key={i} className="flex items-center gap-2 min-w-0">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background:PIE_COLORS[i%PIE_COLORS.length] }} />
                    <span className="flex-1 text-[11px] text-stone-600 font-medium truncate" title={d.name}>{d.name}</span>
                    <span className="text-[10px] font-semibold text-stone-400 tabular-nums">{passTotal ? Math.round((d.value / passTotal) * 100) : 0}%</span>
                    <span className="text-[11px] font-extrabold text-[#1f1f1f] tabular-nums w-10 text-right">{fmtNum(d.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Trend Charts Row (static sample data) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">

        {/* Revenue vs Target */}
        <div className={cardCls}>
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div className="min-w-0">
              <h3 className="text-[13px] sm:text-sm font-extrabold text-[#1f1f1f] leading-tight">Revenue vs Target</h3>
              <p className="text-[11px] text-stone-500 font-medium leading-tight">Last 6 months · monthly target</p>
            </div>
            <SampleTag tone="emerald" />
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-stone-500 mb-2">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Actual</span>
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-stone-400" /> Target</span>
          </div>
          <div className="h-[190px] sm:h-[210px] -ml-2 sm:ml-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={STATIC_REVENUE_TARGET} margin={{ top:4, right:6, left:0, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false} tickMargin={6} />
                <YAxis tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={fmtMoneyK} width={48} />
                <Tooltip content={<ChartTip />} cursor={{ fill:"rgba(245,158,11,0.06)", radius: 6 }} />
                <Bar dataKey="revenue" name="Actual" radius={[6,6,0,0]} maxBarSize={28}>
                  {STATIC_REVENUE_TARGET.map((r, i) => <Cell key={i} fill={r.revenue >= r.target ? "#f59e0b" : "#fcd34d"} />)}
                </Bar>
                <Line type="monotone" dataKey="target" name="Target" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 4" dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <MiniStat label="Target attainment" value={tgtAttain.toFixed(1) + "%"} tone={tgtAttain >= 100 ? "text-emerald-700" : "text-amber-700"} />
            <MiniStat label="Months on target" value={tgtHits + " of " + STATIC_REVENUE_TARGET.length} />
          </div>
        </div>

        {/* Previous Year vs Current Year */}
        <div className={cardCls}>
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div className="min-w-0">
              <h3 className="text-[13px] sm:text-sm font-extrabold text-[#1f1f1f] leading-tight">Previous Year vs Current Year</h3>
              <p className="text-[11px] text-stone-500 font-medium leading-tight">Year-on-year revenue comparison</p>
            </div>
            <SampleTag tone="blue" />
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-stone-500 mb-2">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-stone-400" /> {String(new Date().getFullYear()-1)}</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> {String(new Date().getFullYear())}</span>
          </div>
          <div className="h-[190px] sm:h-[210px] -ml-2 sm:ml-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={STATIC_YOY} margin={{ top:4, right:6, left:0, bottom:0 }}>
                <defs>
                  <linearGradient id="yoyPrev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#94a3b8" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#94a3b8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="yoyCurr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false} tickMargin={6} />
                <YAxis tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={fmtMoneyK} width={48} />
                <Tooltip content={<ChartTip />} />
                <Area type="monotone" dataKey="prev" name="Previous Year" stroke="#94a3b8" strokeWidth={2} fill="url(#yoyPrev)" />
                <Area type="monotone" dataKey="curr" name="Current Year" stroke="#2563eb" strokeWidth={2.5} fill="url(#yoyCurr)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <MiniStat label="YoY growth" value={pct(yoyGrowth)} tone={yoyGrowth >= 0 ? "text-emerald-700" : "text-rose-700"} />
            <MiniStat label={"Total " + new Date().getFullYear()} value={fmtMoneyK(sumBy(STATIC_YOY, "curr"))} />
          </div>
        </div>
      </div>

      {/* Quick Stats Bottom */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4">
        {[
          { label:"Today Revenue",        val:todayRev,  icon:IndianRupee, color:COLORS.amber,  money:true, href:"/finance_dashboard/revenue" },
          { label:"Month Revenue",        val:monthRev,  icon:TrendingUp,  color:COLORS.blue,   money:true, href:"/finance_dashboard/revenue" },
          { label:"Pending Approvals",    val:pendingP,  icon:FileText,    color:COLORS.violet, href:"/finance_dashboard/wallets" },
          { label:"Companies Registered", val:stats?.entities?.totalCompanies??0, icon:Building2, color:COLORS.teal, href:"/finance_dashboard/customers" },
        ].map(({ label, val, icon:Icon, color, money, href }) => (
          <Link key={label} href={href} className="group bg-white rounded-2xl sm:rounded-3xl ring-1 ring-stone-200/70 shadow-sm p-3 sm:p-4 flex items-center gap-2.5 sm:gap-3 min-w-0 hover:shadow-md hover:-translate-y-0.5 transition-all">
            <span className={"flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-2xl ring-1 " + color.chip + " shrink-0"}>
              <Icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest text-stone-500 leading-tight truncate">{label}</p>
              {loading ? <Skel cls="h-6 w-20 mt-1" /> :
                <p className="text-base sm:text-xl font-black tabular-nums text-[#1f1f1f] leading-tight truncate"><AnimatedNumber value={num(val)} format={money ? fmtMoney : fmtNum} /></p>}
            </div>
            <ArrowUpRight className="hidden sm:block h-4 w-4 text-stone-300 group-hover:text-amber-500 transition-colors shrink-0" />
          </Link>
        ))}
      </div>

      <p className="text-center text-[10px] text-stone-400 font-medium pb-2">
        APACS · Finance Department · Chennai Port Authority · KPIs are live from backend services; cards marked “Sample” use demo data.
      </p>
    </div>
  );
}
