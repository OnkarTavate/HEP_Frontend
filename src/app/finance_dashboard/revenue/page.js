"use client";

import { useState, useEffect } from "react";
import {
  TrendingUp, TrendingDown, IndianRupee, ArrowUpRight,
  Calendar, CreditCard, Banknote, AlertCircle
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";
import { exportCSV, exportExcel, exportPDF, ExportMenu } from "@/lib/exporters";
import { toast } from "sonner";

const AGENT_API = process.env.NEXT_PUBLIC_AGENT_API || "http://localhost:5001/api";

const fmt = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n || 0);

const monthlyData = [
  { month: "May", passRevenue: 420000, overstay: 38000, penalties: 15000 },
  { month: "Jun", passRevenue: 510000, overstay: 42000, penalties: 22000 },
  { month: "Jul", passRevenue: 480000, overstay: 35000, penalties: 18000 },
  { month: "Aug", passRevenue: 620000, overstay: 55000, penalties: 28000 },
  { month: "Sep", passRevenue: 540000, overstay: 48000, penalties: 24000 },
  { month: "Oct", passRevenue: 710000, overstay: 62000, penalties: 31000 },
];

const transactions = [
  { id: "TXN-2026-0891", company: "Oceanic Shipping Ltd", type: "Pass Fee", amount: 24500, mode: "Account", date: "17 Oct 2026", status: "Completed" },
  { id: "TXN-2026-0890", company: "Kaveri Logistics", type: "Top-up", amount: 50000, mode: "E-Cash", date: "17 Oct 2026", status: "Completed" },
  { id: "TXN-2026-0889", company: "Southern Marine Co.", type: "Overstay", amount: 8200, mode: "Account", date: "16 Oct 2026", status: "Completed" },
  { id: "TXN-2026-0888", company: "Chola Stevedores", type: "Penalty", amount: 5000, mode: "E-Cash", date: "16 Oct 2026", status: "Pending" },
  { id: "TXN-2026-0887", company: "Gulf Lines", type: "Pass Fee", amount: 18750, mode: "Account", date: "15 Oct 2026", status: "Completed" },
  { id: "TXN-2026-0886", company: "Marine Express", type: "Refund", amount: 12000, mode: "E-Cash", date: "15 Oct 2026", status: "Processed" },
  { id: "TXN-2026-0885", company: "Port Freight Co.", type: "Pass Fee", amount: 32000, mode: "Account", date: "14 Oct 2026", status: "Completed" },
  { id: "TXN-2026-0884", company: "Oceanic Shipping Ltd", type: "Overstay", amount: 4600, mode: "Account", date: "14 Oct 2026", status: "Completed" },
];

const FILTER_TABS = ["All", "Pass Fees", "Overstay", "Penalties", "Refunds"];

const statusStyles = {
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200/70",
  Processed: "bg-blue-50 text-blue-700 ring-blue-200/70",
  Failed: "bg-rose-50 text-rose-700 ring-rose-200/70",
};

const typeStyles = {
  "Pass Fee": "bg-amber-50 text-amber-700 ring-amber-200/70",
  "Top-up": "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  Overstay: "bg-blue-50 text-blue-700 ring-blue-200/70",
  Penalty: "bg-rose-50 text-rose-700 ring-rose-200/70",
  Refund: "bg-violet-50 text-violet-700 ring-violet-200/70",
};

/* Series colors: brand amber (story series) + validated blue + red, one axis, recessive gray grid */
const SERIES = { pass: "#f59e0b", overstay: "#2a78d6", penalty: "#e34948" };

const ChartTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const by = Object.fromEntries(payload.map((p) => [p.dataKey, p.value]));
  return (
    <div className="w-[168px] rounded-2xl bg-white px-3.5 py-3 shadow-xl ring-1 ring-stone-200/70 text-xs">
      <p className="font-extrabold text-[#1f1f1f] mb-2">{label}</p>
      <div className="space-y-1.5">
        {[
          { k: "passRevenue", n: "Pass Revenue", c: SERIES.pass },
          { k: "overstay", n: "Overstay", c: SERIES.overstay },
          { k: "penalties", n: "Penalties", c: SERIES.penalty },
        ].map(({ k, n, c }) => (
          <div key={k} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5 font-medium text-[#52514e]">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: c }} />{n}
            </span>
            <span className="font-extrabold tabular-nums text-[#1f1f1f]">₹{fmt(by[k] ?? 0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function RevenuePage() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [revenueStats, setRevenueStats] = useState(null);
  const [thisMonthOnly, setThisMonthOnly] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(AGENT_API + "/pass-request/dashboard-stats");
        if (res.ok) {
          const d = await res.json();
          setRevenueStats(d.revenue || null);
        }
      } catch (e) {
        console.error("Revenue fetch error:", e);
      }
    };
    fetchStats();
  }, []);

  const kpiCards = [
    {
      label: "Total Revenue",
      value: "₹" + fmt(revenueStats?.total || 7108400),
      sub: "₹" + fmt(revenueStats?.month || 710840) + " this month",
      up: true,
      change: "+18.3%",
      icon: IndianRupee,
      gradient: "from-amber-500 to-orange-400",
    },
    {
      label: "Account Payments",
      value: "₹" + fmt(revenueStats?.account || 4865200),
      sub: "68.4% of total",
      up: true,
      change: "+12.1%",
      icon: CreditCard,
      gradient: "from-blue-600 to-blue-400",
    },
    {
      label: "E-Cash Payments",
      value: "₹" + fmt(revenueStats?.ecash || 2243200),
      sub: "31.6% of total",
      up: false,
      change: "-2.4%",
      icon: Banknote,
      gradient: "from-emerald-600 to-green-400",
    },
  ];

  /* "This Month" filters to the latest month present in the records */
  const tMonthKey = (d) => {
    const dt = new Date(d + " 00:00");
    return isNaN(dt.getTime()) ? -1 : dt.getFullYear() * 12 + dt.getMonth();
  };
  const latestMonth = transactions.reduce((acc, t) => {
    const k = tMonthKey(t.date);
    const label = k > -1 ? new Date(t.date + " 00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "";
    return k > acc.k ? { k, label } : acc;
  }, { k: -1, label: "" });

  const filteredTxns = transactions.filter(t => {
    if (activeFilter !== "All") {
      if (activeFilter === "Pass Fees" && t.type !== "Pass Fee") return false;
      if (activeFilter === "Overstay" && t.type !== "Overstay") return false;
      if (activeFilter === "Penalties" && t.type !== "Penalty") return false;
      if (activeFilter === "Refunds" && t.type !== "Refund") return false;
    }
    if (thisMonthOnly && tMonthKey(t.date) !== latestMonth.k) return false;
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Dark hero banner */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl ring-1 ring-black/10">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10 shrink-0">
            <TrendingUp className="h-6 w-6 text-white" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-slate-300 uppercase tracking-wider font-medium leading-tight">Financial Analytics</p>
            <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-tight">Revenue &amp; Transactions</h1>
            <p className="text-xs text-slate-300 mt-0.5 leading-tight">All revenue streams and payment records</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              const next = !thisMonthOnly;
              setThisMonthOnly(next);
              if (next) toast.success("Showing " + latestMonth.label + " only", { description: "Transactions filtered to the latest month" });
            }}
            className={"flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ring-1 " +
              (thisMonthOnly
                ? "bg-amber-500 text-white ring-amber-400 shadow-sm shadow-amber-500/30"
                : "bg-white/10 text-slate-200 ring-white/10 hover:bg-white/15")}
          >
            <Calendar className="h-3.5 w-3.5" /> This Month
          </button>
          <ExportMenu
            label="Export"
            onExport={(kind) => {
              const base = {
                filename: "revenue",
                title: "Revenue & Transactions",
                subtitle: "Recent transactions",
                headers: ["Txn ID", "Company", "Type", "Amount", "Mode", "Date", "Status"],
                rows: filteredTxns.map((t) => [t.id, t.company, t.type, "₹" + fmt(t.amount), t.mode, t.date, t.status]),
              };
              if (kind === "pdf") return exportPDF(base);
              if (kind === "excel") return exportExcel(base);
              return exportCSV(base);
            }}
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 min-[560px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {kpiCards.map((k) => (
          <div key={k.label} className={"relative isolate overflow-hidden rounded-2xl bg-gradient-to-br " + k.gradient + " p-4 sm:p-5 text-white shadow-lg last:min-[560px]:max-lg:col-span-2"}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 leading-tight break-words">{k.label}</p>
                <p className="mt-1.5 text-[22px] sm:text-2xl 2xl:text-3xl font-black tracking-tight tabular-nums leading-none break-words">{k.value}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] leading-tight">
                  {k.up ? <TrendingUp className="h-3.5 w-3.5 shrink-0" /> : <TrendingDown className="h-3.5 w-3.5 shrink-0" />}
                  <span className="font-extrabold">{k.change}</span>
                  <span className="opacity-70 font-medium">{k.sub}</span>
                </div>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 shrink-0">
                <k.icon className="h-5 w-5" strokeWidth={2.2} />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm p-4 sm:p-5 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 mb-4">
          <div>
            <h2 className="text-[13px] font-extrabold text-[#1f1f1f]">Monthly Revenue Breakdown</h2>
            <p className="text-[11px] font-medium text-[#57534e]">Pass fees, overstay charges and penalties · last 6 months</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {[{ n: "Pass Revenue", c: SERIES.pass }, { n: "Overstay", c: SERIES.overstay }, { n: "Penalties", c: SERIES.penalty }].map((l) => (
              <span key={l.n} className="flex items-center gap-1.5 text-[11px] font-semibold text-[#52514e]">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: l.c }} />{l.n}
              </span>
            ))}
          </div>
        </div>
        <div className="h-[220px] sm:h-[260px] -ml-2 sm:ml-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthlyData} barGap={3} barCategoryGap="22%" margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#e1e0d9" strokeWidth={1} vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#898781" }} axisLine={false} tickLine={false} tickMargin={8} />
            <YAxis tick={{ fontSize: 10, fill: "#898781" }} axisLine={false} tickLine={false}
              tickFormatter={(v) => "₹" + (v >= 100000 ? (v / 100000).toFixed(1) + "L" : (v / 1000) + "K")} width={48} />
            <Tooltip content={<ChartTip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
            <Bar dataKey="passRevenue" name="Pass Revenue" fill={SERIES.pass} maxBarSize={22} radius={[4, 4, 0, 0]} />
            <Bar dataKey="overstay" name="Overstay" fill={SERIES.overstay} maxBarSize={22} radius={[4, 4, 0, 0]} />
            <Bar dataKey="penalties" name="Penalties" fill={SERIES.penalty} maxBarSize={22} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm overflow-hidden min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
            <div>
              <h2 className="text-[13px] font-extrabold text-[#1f1f1f] leading-tight">Recent Transactions</h2>
              <p className="text-[11px] font-medium text-[#57534e]">{filteredTxns.length} records</p>
            </div>
          </div>
          <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex items-center gap-1 rounded-2xl bg-stone-200/60 p-1 ring-1 ring-stone-200/70 w-max" role="tablist" aria-label="Transaction type">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveFilter(tab)}
                className={
                  "px-3 sm:px-3.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all duration-200 " +
                  (activeFilter === tab
                    ? "bg-white text-[#1f1f1f] shadow-sm ring-1 ring-stone-200/80"
                    : "text-stone-500 hover:text-stone-700 hover:bg-white/50")
                }
              >
                {tab}
              </button>
            ))}
          </div>
          </div>
        </div>
        <div className="fi-rwrap overflow-x-auto">
          <table className="fi-rtable w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-widest text-[#57534e]">
                <th className="px-5 py-3 font-bold">Txn ID</th>
                <th className="px-5 py-3 font-bold">Company</th>
                <th className="px-5 py-3 font-bold">Type</th>
                <th className="px-5 py-3 font-bold text-right">Amount</th>
                <th className="px-5 py-3 font-bold">Mode</th>
                <th className="px-5 py-3 font-bold">Date</th>
                <th className="px-5 py-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredTxns.map((t, idx) => (
                <tr key={t.id} className="transition-colors hover:bg-stone-50/80"
                  style={{ borderTop: idx ? "1px solid #f5f5f4" : undefined }}>
                  <td data-label="Txn ID" className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-700 bg-blue-50/40 whitespace-nowrap">{t.id}</td>
                  <td data-primary className="px-5 py-3.5 font-bold text-[#1f1f1f] order-first">{t.company}</td>
                  <td data-label="Type" className="px-5 py-3.5">
                    <span className={"rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 whitespace-nowrap " + (typeStyles[t.type] || "bg-stone-100 text-stone-600 ring-stone-200")}>
                      {t.type}
                    </span>
                  </td>
                  <td data-label="Amount" className="px-5 py-3.5 text-right tabular-nums font-extrabold text-[#1f1f1f] whitespace-nowrap">₹{fmt(t.amount)}</td>
                  <td data-label="Mode" className="px-5 py-3.5 font-medium text-stone-500">{t.mode}</td>
                  <td data-label="Date" className="px-5 py-3.5 font-medium text-stone-500 whitespace-nowrap">{t.date}</td>
                  <td data-label="Status" className="px-5 py-3.5">
                    <span className={"rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 whitespace-nowrap " + (statusStyles[t.status] || "bg-stone-100 text-stone-600 ring-stone-200")}>
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredTxns.length === 0 && (
          <div className="text-center py-10 text-stone-400">
            <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No transactions found for selected filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
