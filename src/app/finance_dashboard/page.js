"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { toast } from "sonner";
import {
  ComposedChart, Bar, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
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
const fmtNum = (v) => num(v).toLocaleString("en-IN");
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
  return React.createElement(Wrap, { ...wp, className: "relative isolate overflow-hidden rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-5 flex flex-col gap-1 group/kpi " + (href ? "hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer" : "") },
    React.createElement("div", { className: "absolute inset-x-0 top-0 h-[3px] " + color.bar }),
    React.createElement("div", { className: "flex items-start justify-between gap-2" },
      React.createElement("p", { className: "text-[10px] font-bold uppercase tracking-wider text-stone-500 leading-tight break-words min-w-0" }, label),
      React.createElement("span", { className: "flex h-8 w-8 items-center justify-center rounded-xl ring-1 " + color.chip + " shrink-0" },
        React.createElement(Icon, { className: "h-4 w-4", strokeWidth: 2.2 })
      )
    ),
    loading ? React.createElement(Skel, { cls: "h-9 w-32 mt-1" }) :
      React.createElement("p", { className: "mt-1.5 text-2xl sm:text-3xl font-black tabular-nums text-[#1f1f1f] leading-none break-words" },
        money ? fmtMoney(value) : fmtNum(value)
      ),
    !loading && sub && React.createElement("p", { className: "mt-0.5 text-[11px] text-stone-500 font-medium leading-tight break-words" }, sub)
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

  return (
    <div className="pt-2 space-y-5">

      {/* Quick nav cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { href:"/finance_dashboard/wallets",        icon:Wallet,      label:"Wallets",      color:"bg-amber-500" },
          { href:"/finance_dashboard/revenue",         icon:TrendingUp,  label:"Revenue",      color:"bg-blue-500" },
          { href:"/finance_dashboard/customers",       icon:Users,       label:"Customers",    color:"bg-emerald-500" },
          { href:"/finance_dashboard/reconciliation",  icon:Activity,    label:"Reconcile",    color:"bg-violet-500" },
          { href:"/finance_dashboard/penalties",       icon:ShieldAlert, label:"Penalties",    color:"bg-rose-500" },
          { href:"/finance_dashboard/reports",         icon:BarChart3,   label:"Reports",      color:"bg-indigo-500" },
        ].map(({ href, icon: Icon, label, color }) => (
          <Link key={href} href={href}
            className="flex flex-col items-center gap-2 bg-white rounded-2xl ring-1 ring-stone-200/70 shadow-sm p-4 hover:-translate-y-0.5 hover:shadow-md transition-all group">
            <span className={"flex h-10 w-10 items-center justify-center rounded-2xl " + color + " shadow-sm group-hover:scale-110 transition-transform"}>
              <Icon className="h-5 w-5 text-white" strokeWidth={2.2} />
            </span>
            <span className="text-xs font-bold text-stone-700">{label}</span>
          </Link>
        ))}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Revenue Collected" value={totalRev}  icon={IndianRupee} color={COLORS.amber}   loading={loading} money sub="All time" href="/finance_dashboard/revenue" />
        <StatCard label="Passes Issued"           value={totalPass} icon={FileText}    color={COLORS.blue}    loading={loading}       sub="All pass types" href="/finance_dashboard/wallets" />
        <StatCard label="Overstay Outstanding"    value={ovOut}     icon={Timer}       color={COLORS.rose}    loading={loading} money sub="Pending collection" href="/finance_dashboard/reconciliation" />
        <StatCard label="Penalty Dues"            value={penAmt}    icon={ShieldAlert} color={COLORS.violet}  loading={loading} money sub={totalBl + " blacklisted"} href="/finance_dashboard/penalties" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm ring-1 ring-stone-200/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="min-w-0">
              <h3 className="text-[13px] font-extrabold text-[#1f1f1f] leading-tight">Monthly Revenue Trend</h3>
              <p className="text-[11px] text-stone-500 font-medium leading-tight">Last 6 months pass fee collections</p>
            </div>
            <div className="flex items-center gap-2">
              {revenueIsSample && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-100 rounded-full px-2 py-1">Sample</span>
              )}
              <Link href="/finance_dashboard/revenue"
              className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded-full px-2.5 py-1 hover:bg-amber-100 transition-colors">
              View All
            </Link>
            </div>
          </div>
          {chartLoading ? <Skel cls="h-56 w-full" /> : revenueData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center gap-2 text-stone-400">
              <BarChart3 className="h-10 w-10 opacity-30" /><p className="text-xs font-semibold">No revenue data</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <ComposedChart data={revenueData} margin={{ top:4, right:8, left:0, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={fmtMoneyK} width={52} />
                <Tooltip content={<ChartTip />} cursor={{ fill:"rgba(245,158,11,0.04)" }} />
                <Bar dataKey="revenue" name="Revenue" fill="#f59e0b" radius={[6,6,0,0]} barSize={36} />
                <Line type="monotone" dataKey="revenue" stroke="#b45309" strokeWidth={2} dot={{ fill:"#b45309", r:3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pass Type Pie */}
        <div className="bg-white rounded-3xl shadow-sm ring-1 ring-stone-200/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="min-w-0">
              <h3 className="text-[13px] font-extrabold text-[#1f1f1f] leading-tight">Pass Type Distribution</h3>
              <p className="text-[11px] text-stone-500 font-medium leading-tight">Issued passes by category</p>
            </div>
          </div>
          {chartLoading ? <Skel cls="h-44 w-44 rounded-full mx-auto" /> : passTypeData.length === 0 ? (
            <div className="h-44 flex flex-col items-center justify-center gap-2 text-stone-400">
              <BarChart3 className="h-8 w-8 opacity-30" /><p className="text-xs font-semibold">No data</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={passTypeData} cx="50%" cy="50%" innerRadius={48} outerRadius={76} paddingAngle={2} dataKey="value">
                  {passTypeData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i%PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v,n) => [fmtNum(v), n]} contentStyle={{ borderRadius:"12px", border:"1px solid #e2e8f0", fontSize:"11px" }} />
              </PieChart>
            </ResponsiveContainer>
          )}
          {!chartLoading && passTypeData.length > 0 && (
            <div className="mt-2 space-y-1">
              {passTypeData.slice(0,4).map((d,i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background:PIE_COLORS[i%PIE_COLORS.length] }} />
                  <span className="flex-1 text-[11px] text-stone-600 font-medium truncate">{d.name}</span>
                  <span className="text-[11px] font-extrabold text-[#1f1f1f] tabular-nums">{fmtNum(d.value)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Trend Charts Row (static sample data) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Revenue vs Target */}
        <div className="bg-white rounded-3xl shadow-sm ring-1 ring-stone-200/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="min-w-0">
              <h3 className="text-[13px] font-extrabold text-[#1f1f1f] leading-tight">Revenue vs Target</h3>
              <p className="text-[11px] text-stone-500 font-medium leading-tight">Static sample · Last 6 months</p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-1">Sample</span>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-bold text-stone-500 mb-2">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Actual</span>
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-stone-400" /> Target</span>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <ComposedChart data={STATIC_REVENUE_TARGET} margin={{ top:4, right:8, left:0, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={fmtMoneyK} width={52} />
              <Tooltip content={<ChartTip />} cursor={{ fill:"rgba(245,158,11,0.04)" }} />
              <Bar dataKey="revenue" name="Actual" fill="#f59e0b" radius={[6,6,0,0]} barSize={28} />
              <Line type="monotone" dataKey="target" name="Target" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 4" dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Previous Year vs Current Year */}
        <div className="bg-white rounded-3xl shadow-sm ring-1 ring-stone-200/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="min-w-0">
              <h3 className="text-[13px] font-extrabold text-[#1f1f1f] leading-tight">Previous Year vs Current Year</h3>
              <p className="text-[11px] text-stone-500 font-medium leading-tight">Static sample · YoY revenue comparison</p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-100 rounded-full px-2 py-1">Sample</span>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-bold text-stone-500 mb-2">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-stone-400" /> {String(new Date().getFullYear()-1)}</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> {String(new Date().getFullYear())}</span>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={STATIC_YOY} margin={{ top:4, right:8, left:0, bottom:0 }}>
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
              <XAxis dataKey="label" tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:10, fill:"#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={fmtMoneyK} width={52} />
              <Tooltip content={<ChartTip />} />
              <Area type="monotone" dataKey="prev" name="Previous Year" stroke="#94a3b8" strokeWidth={2} fill="url(#yoyPrev)" />
              <Area type="monotone" dataKey="curr" name="Current Year" stroke="#2563eb" strokeWidth={2.5} fill="url(#yoyCurr)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Stats Bottom */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label:"Today Revenue",        val:todayRev,              icon:IndianRupee, color:COLORS.amber,   money:true },
          { label:"Month Revenue",        val:monthRev,              icon:TrendingUp,  color:COLORS.blue,    money:true },
          { label:"Pending Approvals",    val:pendingP,              icon:FileText,    color:COLORS.violet },
          { label:"Companies Registered", val:stats?.entities?.totalCompanies??0, icon:Building2, color:COLORS.teal },
        ].map(({ label, val, icon:Icon, color, money }) => (
          <div key={label} className="bg-white rounded-3xl ring-1 ring-stone-200/70 shadow-sm p-4 flex items-center gap-3">
            <span className={"flex h-10 w-10 items-center justify-center rounded-2xl ring-1 " + color.chip + " shrink-0"}>
              <Icon className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500 leading-tight">{label}</p>
              {loading ? <Skel cls="h-6 w-20 mt-1" /> :
                <p className="text-lg sm:text-xl font-black tabular-nums text-[#1f1f1f] leading-tight">{money ? fmtMoney(val) : fmtNum(val)}</p>}
            </div>
          </div>
        ))}
      </div>

      <p className="text-center text-[10px] text-stone-400 font-medium pb-2">
        APACS · Finance Department · Chennai Port Authority · Data is real-time from backend services.
      </p>
    </div>
  );
}
