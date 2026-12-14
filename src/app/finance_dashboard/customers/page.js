"use client";
import { useState } from "react";
import {
  Users, Building2, Search, Eye, Truck, Car,
  CirclePlus, CircleMinus, Wallet, TrendingUp, TrendingDown,
  ArrowRight, ChevronDown, Filter, CheckCircle2, FileText,
} from "lucide-react";
import { exportCSV, exportExcel, exportPDF, ExportMenu } from "@/lib/exporters";
import { toast } from "sonner";

const fmt = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n || 0);
const sign = (n) => (n >= 0 ? "+₹" : "−₹") + fmt(Math.abs(n));

/* ── Sample customer dataset ─────────────────────────────────────────────── */
const customers = [
  {
    id: 1, name: "Chennai Marine Logistics Pvt Ltd", sap: "1005874",
    gstin: "33AAABC****125", pan: "AACCQ***3D", type: "Company", b2c: "B2B",
    balance: 284650, status: "Active", lastActive: "2026-10-17",
    summary: { topups: { amt: 125000, n: 8 }, pass: { amt: 68400, n: 27 }, refunds: { amt: 0, n: 0 } },
    txns: [
      { when: "17 Oct 2026 · 09:12 am", type: "Top-up", desc: "UPI Payment", amount: 25000, bal: 284650 },
      { when: "16 Oct 2026 · 02:34 pm", type: "Pass", desc: "Gate Pass #GP10256", amount: -3400, bal: 259650 },
      { when: "15 Oct 2026 · 11:20 am", type: "Pass", desc: "Gate Pass #GP10217", amount: -5600, bal: 263050 },
      { when: "14 Oct 2026 · 04:18 pm", type: "Top-up", desc: "NEFT Transfer", amount: 50000, bal: 268650 },
      { when: "12 Oct 2026 · 10:05 am", type: "Pass", desc: "Gate Pass #GP10193", amount: -2200, bal: 218650 },
    ],
  },
  {
    id: 2, name: "Eastern Port Services", sap: "1002210",
    gstin: "33EFFF****6L2", pan: "AAOPR***7K", type: "Vendor", b2c: "B2B",
    balance: 0, status: "Active", lastActive: "2026-10-14",
    summary: { topups: { amt: 0, n: 0 }, pass: { amt: 4200, n: 4 }, refunds: { amt: 4200, n: 1 } },
    txns: [
      { when: "14 Oct 2026 · 01:12 pm", type: "Refund", desc: "Pass refund #RF2201", amount: -4200, bal: 0 },
      { when: "11 Oct 2026 · 09:40 am", type: "Pass", desc: "Gate Pass #GP10144", amount: -4200, bal: 4200 },
      { when: "05 Oct 2026 · 11:00 am", type: "Top-up", desc: "NEFT Transfer", amount: 4200, bal: 8400 },
    ],
  },
  {
    id: 3, name: "Arun Kumar (One-time)", sap: "—",
    gstin: "—", pan: "AQOPK***2M", type: "One-time", b2c: "B2C",
    balance: 5200, status: "Active", lastActive: "2026-10-10",
    summary: { topups: { amt: 5200, n: 1 }, pass: { amt: 3800, n: 2 }, refunds: { amt: 0, n: 0 } },
    txns: [
      { when: "10 Oct 2026 · 08:20 am", type: "Pass", desc: "Gate Pass #GP10098", amount: -3800, bal: 5200 },
      { when: "09 Oct 2026 · 12:05 pm", type: "Top-up", desc: "UPI Payment", amount: 5200, bal: 9000 },
    ],
  },
  {
    id: 4, name: "Southern Shipping Co.", sap: "1009021",
    gstin: "33GOGH****9P1", pan: "AAGGH***4Q", type: "Company", b2c: "B2B",
    balance: 112340, status: "Active", lastActive: "2026-10-16",
    summary: { topups: { amt: 160000, n: 6 }, pass: { amt: 47660, n: 19 }, refunds: { amt: 0, n: 0 } },
    txns: [
      { when: "16 Oct 2026 · 03:10 pm", type: "Top-up", desc: "NEFT Transfer", amount: 60000, bal: 112340 },
      { when: "15 Oct 2026 · 10:22 am", type: "Pass", desc: "Gate Pass #GP10241", amount: -4800, bal: 57140 },
      { when: "13 Oct 2026 · 09:00 am", type: "Pass", desc: "Gate Pass #GP10208", amount: -6200, bal: 61940 },
    ],
  },
  {
    id: 5, name: "Blue Ocean Traders", sap: "1007788",
    gstin: "33HHLJK***387", pan: "AAJJK***8T", type: "Company", b2c: "B2B",
    balance: 75000, status: "Active", lastActive: "2026-10-15",
    summary: { topups: { amt: 90000, n: 4 }, pass: { amt: 30000, n: 11 }, refunds: { amt: 15000, n: 1 } },
    txns: [
      { when: "15 Oct 2026 · 11:45 am", type: "Top-up", desc: "UPI Payment", amount: 20000, bal: 75000 },
      { when: "14 Oct 2026 · 04:00 pm", type: "Refund", desc: "Pass refund #RF2188", amount: -15000, bal: 55000 },
      { when: "12 Oct 2026 · 10:30 am", type: "Pass", desc: "Gate Pass #GP10180", amount: -4200, bal: 70000 },
    ],
  },
  {
    id: 6, name: "Karkith Transport (One-time)", sap: "—",
    gstin: "—", pan: "ABLPK***6N", type: "One-time", b2c: "B2C",
    balance: 1800, status: "Active", lastActive: "2026-10-12",
    summary: { topups: { amt: 1800, n: 1 }, pass: { amt: 0, n: 0 }, refunds: { amt: 0, n: 0 } },
    txns: [
      { when: "12 Oct 2026 · 09:00 am", type: "Top-up", desc: "Cash / UPI", amount: 1800, bal: 1800 },
    ],
  },
  {
    id: 7, name: "Harbour Crane Services", sap: "1003345",
    gstin: "33MMNKL****0A3", pan: "AAMMK***5Z", type: "Vendor", b2c: "B2B",
    balance: 0, status: "Active", lastActive: "2026-10-08",
    summary: { topups: { amt: 12000, n: 2 }, pass: { amt: 12000, n: 5 }, refunds: { amt: 0, n: 0 } },
    txns: [
      { when: "08 Oct 2026 · 02:00 pm", type: "Pass", desc: "Gate Pass #GP10061", amount: -2400, bal: 0 },
      { when: "06 Oct 2026 · 11:00 am", type: "Pass", desc: "Gate Pass #GP10044", amount: -9600, bal: 2400 },
    ],
  },
  {
    id: 8, name: "Ravi Logistics", sap: "1006601",
    gstin: "33NNSPL****7B9", pan: "AANNN***1C", type: "Company", b2c: "B2B",
    balance: 210500, status: "Active", lastActive: "2026-10-16",
    summary: { topups: { amt: 300000, n: 9 }, pass: { amt: 95000, n: 22 }, refunds: { amt: 0, n: 0 } },
    txns: [
      { when: "16 Oct 2026 · 05:00 pm", type: "Top-up", desc: "NEFT Transfer", amount: 75000, bal: 210500 },
      { when: "15 Oct 2026 · 12:45 pm", type: "Pass", desc: "Gate Pass #GP10239", amount: -4600, bal: 135500 },
      { when: "14 Oct 2026 · 09:15 am", type: "Top-up", desc: "UPI Payment", amount: 50000, bal: 140100 },
    ],
  },
];

const typeStyles = {
  Company: "bg-blue-50 text-blue-700 ring-blue-200/70",
  Vendor: "bg-violet-50 text-violet-700 ring-violet-200/70",
  "One-time": "bg-orange-50 text-orange-700 ring-orange-200/70",
};
const b2cStyles = { B2B: "bg-sky-100 text-sky-700", B2C: "bg-rose-100 text-rose-700" };
const RANGE_CUT = { today: "2026-10-17", "7d": "2026-10-11", month: "2026-10-01", year: "2020-01-01", all: "0000-01-01" };
const BANNER_PILLS = [
  { label: "Today", range: "today" },
  { label: "Last 7 Days", range: "7d" },
  { label: "This Month", range: "month" },
  { label: "This Year", range: "year" },
  { label: "Custom Range", range: "custom" },
];

/* ── small presentational bits ──────────────────────────────────────────── */
function MiniBars({ values, color }) {
  const max = Math.max(...values) || 1;
  return (
    <div className="flex items-end gap-[3px] h-10 shrink-0">
      {values.map((v, i) => (
        <span key={i} className="w-[5px] rounded-sm"
          style={{ height: Math.max(14, (v / max) * 100) + "%", background: color, opacity: 0.35 + 0.65 * (v / max) }} />
      ))}
    </div>
  );
}

function GradKpi({ label, value, change, icon: Icon, gradient, split }) {
  return (
    <div className={"relative overflow-hidden rounded-2xl p-4 sm:p-5 text-white bg-gradient-to-br " + gradient + " shadow-lg"}>
      <div className="flex items-start justify-between gap-3">
        {split ? (
          <div className="grid grid-cols-2 gap-4 flex-1 min-w-0">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 leading-tight break-words">{split.aLabel}</p>
              <p className="text-xl sm:text-2xl font-extrabold tabular-nums mt-1 leading-none">{split.aVal}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 leading-tight break-words">{split.bLabel}</p>
              <p className="text-xl sm:text-2xl font-extrabold tabular-nums mt-1 leading-none">{split.bVal}</p>
            </div>
          </div>
        ) : (
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 leading-tight break-words">{label}</p>
            <p className="text-[22px] sm:text-2xl 2xl:text-3xl font-black tabular-nums mt-1.5 leading-none break-words">{value}</p>
          </div>
        )}
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 shrink-0">
          <Icon className="h-5 w-5" strokeWidth={2.2} />
        </span>
      </div>
      {change && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-tight">
          {change.up
            ? <TrendingUp className="h-3.5 w-3.5 shrink-0" />
            : <TrendingDown className="h-3.5 w-3.5 shrink-0" />}
          <span className="font-bold">{change.txt}</span>
          <span className="opacity-70">{change.sub}</span>
        </div>
      )}
    </div>
  );
}

const txnMeta = {
  "Top-up": { Icon: CirclePlus, wrap: "bg-emerald-50 text-emerald-600", cls: "text-emerald-600" },
  "Pass": { Icon: Car, wrap: "bg-blue-50 text-blue-600", cls: "text-[#1f1f1f]" },
  "Refund": { Icon: CircleMinus, wrap: "bg-rose-50 text-rose-600", cls: "text-rose-600" },
};

export default function CustomersPage() {
  const [range, setRange] = useState("month");
  const [search, setSearch] = useState("");
  const [custType, setCustType] = useState("All");
  const [b2cFilter, setB2cFilter] = useState("All");
  const [selected, setSelected] = useState(customers[0].id);

  const filtered = customers.filter((c) => {
    if (custType !== "All" && c.type !== custType) return false;
    if (b2cFilter !== "All" && c.b2c !== b2cFilter) return false;
    if (search && !(c.name + " " + c.gstin + " " + c.pan).toLowerCase().includes(search.toLowerCase())) return false;
    if (c.lastActive < RANGE_CUT[range]) return false;
    return true;
  });

  const sel = customers.find((c) => c.id === selected) || customers[0];

  const runExport = (kind) => {
    const base = {
      filename: "customers",
      title: "Customer Register",
      subtitle: filtered.length + " customers · " + (custType === "All" ? "All types" : custType),
      headers: ["#", "Customer", "SAP ID", "GSTIN / PAN", "Type", "B2B/B2C", "Wallet Balance", "Status"],
      rows: filtered.map((c, i) => [i + 1, c.name, c.sap, (c.gstin + " / " + c.pan).replace(/  /g, " "), c.type, c.b2c, "₹" + fmt(c.balance), c.status]),
    };
    if (kind === "pdf") return exportPDF(base);
    if (kind === "excel") return exportExcel(base);
    return exportCSV(base);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ── Dark hero banner with period filter ─────────────────────────── */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl ring-1 ring-black/10">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10 shrink-0">
            <Users className="h-6 w-6 text-white" strokeWidth={2.2} />
          </span>
          <div>
            <p className="text-xs text-slate-300 uppercase tracking-widest font-medium">Customer Accounts</p>
            <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-tight">Customers</h1>
            <p className="text-xs text-slate-300 mt-0.5">Explore customer profiles, wallet balances and transaction history.</p>
          </div>
        </div>
        <div className="-mx-1 px-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:overflow-visible">
        <div className="flex items-center gap-2 w-max md:w-auto md:flex-wrap md:justify-end">
          <button
            onClick={() => toast.info("Filter period", { description: "Set a custom date range to filter the register" })}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold whitespace-nowrap transition ring-1 ring-white/10">
            <Filter className="w-3.5 h-3.5" /> Filter Period
          </button>
          {BANNER_PILLS.map((p) => (
            <button
              key={p.label}
              onClick={() => p.range === "custom" ? toast.info("Custom range", { description: "Pick a start and end date" }) : (setRange(p.range), toast.success(p.label, { description: "Register filtered to " + p.label.toLowerCase() }))}
              className={"flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ring-1 " +
                (range === p.range && p.range !== "custom"
                  ? "bg-amber-500 text-white ring-amber-400 shadow-sm shadow-amber-500/30"
                  : "bg-white/10 text-slate-200 ring-white/10 hover:bg-white/15")}
            >
              <span className={"h-1.5 w-1.5 rounded-full " + (range === p.range && p.range !== "custom" ? "bg-white" : "bg-amber-400")} />
              {p.label}
            </button>
          ))}
        </div>
        </div>
      </div>

      {/* ── Gradient KPI cards ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <GradKpi label="Total Registered Customers" value="3,842" icon={Users} gradient="from-blue-600 via-blue-500 to-indigo-500"
          change={{ txt: "+12.4%", sub: "vs last quarter", up: true }} />
        <GradKpi label="Companies" value="2,416" icon={Building2} gradient="from-emerald-600 via-green-500 to-teal-400"
          change={{ txt: "+6.1%", sub: "vs last quarter", up: true }} />
        <GradKpi label="Departmental Vendors" value="186" icon={Truck} gradient="from-orange-600 via-orange-500 to-amber-400"
          change={{ txt: "+2.3%", sub: "vs last quarter", up: true }} />
        <GradKpi split={{ aLabel: "B2B", aVal: "2,106", bLabel: "B2C", bVal: "1,922" }} icon={Wallet} gradient="from-violet-600 via-purple-500 to-fuchsia-500" />
      </div>

      {/* ── Secondary stat tiles ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white ring-1 ring-stone-200/70 shadow-sm p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold text-stone-600 leading-tight">New registrations this month</p>
            <div className="flex flex-wrap items-end gap-2 mt-1.5">
              <p className="text-[22px] sm:text-2xl 2xl:text-3xl font-black leading-none text-[#1f1f1f] tabular-nums">64</p>
              <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 rounded-full px-2 py-0.5 whitespace-nowrap">
                <TrendingUp className="h-3 w-3 shrink-0" /> +12% <span className="text-stone-500 font-medium">vs last month</span>
              </span>
            </div>
          </div>
          <MiniBars values={[3, 5, 4, 6, 5, 8, 7, 9]} color="#22c55e" />
        </div>
        <div className="rounded-2xl bg-white ring-1 ring-stone-200/70 shadow-sm p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold text-stone-600 leading-tight">One-time customers this month</p>
            <div className="flex flex-wrap items-end gap-2 mt-1.5">
              <p className="text-[22px] sm:text-2xl 2xl:text-3xl font-black leading-none text-[#1f1f1f] tabular-nums">128</p>
              <span className="flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 rounded-full px-2 py-0.5 whitespace-nowrap">
                <TrendingUp className="h-3 w-3 shrink-0" /> +8% <span className="text-stone-500 font-medium">vs last month</span>
              </span>
            </div>
          </div>
          <MiniBars values={[5, 4, 6, 7, 6, 9, 8, 11]} color="#f97316" />
        </div>
      </div>

      {/* ── Register + detail ────────────────────────────────────────────
          Side-by-side only on wide screens (2xl+); stacked below so every
          column has room instead of the table scrolling horizontally. */}
      <div className="grid grid-cols-1 2xl:grid-cols-7 gap-4">
        {/* Customer Register — no overflow-hidden: the Export dropdown in the header must escape the card */}
        <div className="2xl:col-span-4 rounded-2xl bg-white ring-1 ring-stone-200/70 shadow-sm min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5 border-b border-stone-100">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
                <Building2 className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-extrabold text-[#1f1f1f] leading-tight">Customer Register</h2>
                <p className="text-[11px] text-stone-500 font-medium line-clamp-2 sm:truncate">Search and view customer profiles, wallet balances and transaction history.</p>
              </div>
            </div>
            <ExportMenu label="Export Customers" onExport={runExport} className="shrink-0" />
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, GSTIN, PAN or email..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm font-medium text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 focus:bg-white transition-all" />
            </div>
            {/* Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: "Customer Type", val: custType, set: setCustType, opts: ["All", "Company", "Vendor", "One-time"] },
                { label: "B2B / B2C", val: b2cFilter, set: setB2cFilter, opts: ["All", "B2B", "B2C"] },
                { label: "Date Range", val: range, set: setRange, opts: ["today", "7d", "month", "year", "all"], map: { today: "Today", "7d": "Last 7 Days", month: "This Month", year: "This Year", all: "All Time" } },
              ].map((f) => (
                <div key={f.label} className="relative">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">{f.label}</label>
                  <select value={f.val} onChange={(e) => f.set(e.target.value)}
                    className="w-full appearance-none pl-3 pr-9 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold text-stone-700 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 transition-all">
                    {(f.opts).map((o) => <option key={o} value={o}>{f.map ? f.map[o] : o}</option>)}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-[26px] text-stone-400 pointer-events-none" />
                </div>
              ))}
            </div>

            {/* Table — fixed layout with explicit column widths: 7 fixed columns ≈ 500px,
                so it fits the 4/7 card at 2xl (≈640px) with the name column breathing,
                and only scrolls on true mobile widths. */}
            <div className="fi-rwrap overflow-x-auto -mx-4 sm:mx-0">
              <table className="fi-rtable w-full text-xs min-w-[560px]" style={{ tableLayout: "fixed" }}>
                <colgroup>
                  <col className="w-[28px]" />
                  <col />
                  <col className="w-[110px]" />
                  <col className="w-[78px]" />
                  <col className="w-[56px]" />
                  <col className="w-[88px]" />
                  <col className="w-[64px]" />
                  <col className="w-[80px]" />
                </colgroup>
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wider text-[#57534e] border-b border-stone-100">
                    <th className="pl-3 pr-1.5 py-2.5 font-bold">#</th>
                    <th className="px-2 py-2.5 font-bold">Customer Name</th>
                    <th className="px-2 py-2.5 font-bold">GSTIN / PAN</th>
                    <th className="px-2 py-2.5 font-bold">Type</th>
                    <th className="px-2 py-2.5 font-bold">B2B/B2C</th>
                    <th className="px-2 py-2.5 font-bold text-right">Wallet Balance</th>
                    <th className="px-2 py-2.5 font-bold">Status</th>
                    <th className="pl-2 pr-3 py-2.5 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c, i) => (
                    <tr key={c.id} onClick={() => setSelected(c.id)}
                      className={"cursor-pointer transition-colors " + (selected === c.id ? "bg-amber-50/70" : "hover:bg-stone-50/80")}
                      style={{ borderTop: "1px solid #f5f5f4" }}>
                      <td data-hide-card className="pl-3 pr-1.5 py-2.5 font-mono text-stone-400">{i + 1}</td>
                      <td data-primary className="px-2 py-2.5 font-extrabold text-[#1f1f1f] leading-tight truncate" title={c.name}>{c.name}</td>
                      <td data-label="GSTIN / PAN" className="px-2 py-2.5 text-stone-500 font-medium leading-tight">
                        <div className="min-w-0">
                          <span className="block truncate" title={"GSTIN: " + c.gstin + "\nPAN: " + c.pan}>GSTIN: {c.gstin}</span>
                          <span className="block truncate" title={"PAN: " + c.pan}>PAN: {c.pan}</span>
                        </div>
                      </td>
                      <td data-label="Type" className="px-2 py-2.5 overflow-hidden">
                        <span className={"rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 whitespace-nowrap " + (typeStyles[c.type] || "bg-stone-100 text-stone-600 ring-stone-200")}>{c.type}</span>
                      </td>
                      <td data-label="B2B / B2C" className="px-2 py-2.5">
                        <span className={"rounded-full px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap " + b2cStyles[c.b2c]}>{c.b2c}</span>
                      </td>
                      <td data-label="Wallet Balance" className="px-2 py-2.5 text-right font-extrabold tabular-nums text-[#1f1f1f] whitespace-nowrap">₹{fmt(c.balance)}</td>
                      <td data-label="Status" className="px-2 py-2.5">
                        <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 whitespace-nowrap overflow-hidden">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" /> {c.status}
                        </span>
                      </td>
                      <td data-actions className="pl-2 pr-3 py-2.5 text-right">
                        <button onClick={(e) => { e.stopPropagation(); setSelected(c.id); if (window.innerWidth < 1536) document.getElementById("customer-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                          aria-label={"View " + c.name}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 ring-1 ring-blue-100 transition-all whitespace-nowrap">
                          <Eye className="w-3 h-3" strokeWidth={2.5} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="text-center py-12 text-stone-400">
                  <Users size={36} className="mx-auto mb-2 opacity-30" />
                  <p className="text-xs font-semibold">No customers match the current filters.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Customer detail */}
        <div id="customer-detail" className="2xl:col-span-3 rounded-2xl bg-white ring-1 ring-stone-200/70 shadow-sm min-w-0 scroll-mt-4">
          <div className="p-4 sm:p-5 border-b border-stone-100">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white text-sm font-extrabold shadow-sm shrink-0">
                  {sel.name[0]}
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-extrabold text-[#1f1f1f] leading-tight break-words">{sel.name}</h3>
                  <p className="text-[11px] text-stone-500 font-medium mt-0.5 break-words">
                    SAP Customer ID <span className="text-stone-700 font-bold">{sel.sap}</span> · GSTIN <span className="text-stone-700 font-bold">{sel.gstin}</span>
                  </p>
                </div>
              </div>
              <span className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 shrink-0 mt-1">
                <CheckCircle2 className="w-3 h-3" /> {sel.status}
              </span>
            </div>

            {/* wallet + period */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              <div className="rounded-xl bg-emerald-50 ring-1 ring-emerald-100 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5" /> Wallet balance
                </p>
                <p className="text-xl sm:text-2xl font-black text-emerald-800 tabular-nums mt-1 leading-none break-words">₹{fmt(sel.balance)}</p>
              </div>
              <div className="rounded-xl bg-stone-50 ring-1 ring-stone-200/70 p-3 flex flex-col">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5" /> Date range
                </p>
                <div className="relative mt-auto">
                  <select className="w-full appearance-none pl-2 pr-8 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 focus:outline-none focus:ring-2 focus:ring-amber-500/20">
                    <option>01–17 Oct 2026</option><option>October 2026</option><option>All Time</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <button onClick={() => toast.success("Opening wallet", { description: sel.name + " · live ledger" })}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 transition active:scale-95 whitespace-nowrap">
                <Wallet className="w-3.5 h-3.5 shrink-0" /> View wallet <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
              <button
                onClick={() => exportPDF({ filename: sel.id + "_customer", title: sel.name, subtitle: "Customer report · 01–17 Oct 2026",
                  headers: ["Date & Time", "Type", "Description", "Amount", "Balance"],
                  rows: sel.txns.map((t) => [t.when, t.type, t.desc, sign(t.amount), "₹" + fmt(t.bal)]) })}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold px-4 py-2.5 ring-1 ring-blue-100 transition active:scale-95 whitespace-nowrap">
                <FileText className="w-3.5 h-3.5 shrink-0" /> Export report
              </button>
            </div>
          </div>

          {/* Transaction summary */}
          <div className="p-4 sm:p-5">
            <h4 className="text-xs font-extrabold text-[#1f1f1f] mb-3">Transaction Summary <span className="text-stone-500 font-medium">(01–17 Oct 2026)</span></h4>
            <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2.5">
              {[
                { label: "Top-ups", data: sel.summary.topups, Icon: CirclePlus, cls: "text-emerald-600 bg-emerald-50" },
                { label: "Pass payments", data: sel.summary.pass, Icon: Car, cls: "text-blue-600 bg-blue-50" },
                { label: "Refunds", data: sel.summary.refunds, Icon: CircleMinus, cls: "text-rose-500 bg-rose-50" },
              ].map(({ label, data, Icon, cls }) => (
                <div key={label} className="rounded-xl ring-1 ring-stone-200/70 p-3">
                  <div className="flex items-center gap-2">
                    <span className={"flex h-6 w-6 items-center justify-center rounded-lg " + cls}><Icon className="w-3.5 h-3.5" /></span>
                    <span className="text-[10px] font-bold text-stone-500">{label}</span>
                  </div>
                  <p className="text-sm font-black text-[#1f1f1f] tabular-nums mt-2">₹{fmt(data.amt)}</p>
                  <p className="text-[10px] text-stone-500 font-medium">{data.n} Transactions</p>
                </div>
              ))}
            </div>

            {/* Recent transactions */}
            <div className="flex flex-wrap items-center justify-between gap-2 mt-5 mb-2">
              <h4 className="text-xs font-extrabold text-[#1f1f1f]">Recent Transactions <span className="text-stone-500 font-medium">(01–17 Oct 2026)</span></h4>
              <button onClick={() => toast.success("Full ledger", { description: sel.name + " · " + sel.txns.length + " records" })}
                className="text-[11px] font-bold text-blue-700 hover:text-blue-800">View All</button>
            </div>
            <div className="rounded-xl ring-1 ring-stone-200/70 overflow-hidden">
              <div className="fi-rwrap overflow-x-auto">
                <table className="fi-rtable w-full text-[11px]" style={{ tableLayout: "fixed" }}>
                  <colgroup>
                    <col className="w-[76px]" />
                    <col className="w-[104px]" />
                    <col />
                    <col className="w-[64px]" />
                    <col className="w-[76px]" />
                  </colgroup>
                  <thead>
                    <tr className="text-left text-[9px] uppercase tracking-wider text-[#57534e] bg-stone-50/70">
                      <th className="pl-3 pr-2 py-2 font-bold">Date</th>
                      <th className="px-2 py-2 font-bold">Type</th>
                      <th className="px-2 py-2 font-bold">Description</th>
                      <th className="px-2 py-2 font-bold text-right">Amount</th>
                      <th className="pl-2 pr-3 py-2 font-bold text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sel.txns.map((t, i) => {
                      const m = txnMeta[t.type] || txnMeta.Pass;
                      const TI = m.Icon;
                      const [d, time] = t.when.split(" · ");
                      return (
                        <tr key={i} className="hover:bg-stone-50/70 transition-colors align-middle" style={{ borderTop: "1px solid #f5f5f4" }}>
                          <td data-label="Date" className="px-3 py-2.5 text-stone-500 font-semibold whitespace-nowrap"><div>{d}<span className="block text-stone-500 text-[10px] font-medium">{time}</span></div></td>
                          <td data-primary className="px-2 py-2.5 order-first">
                            <div className="flex items-center gap-1.5">
                              <span className={"flex h-[22px] w-[22px] items-center justify-center rounded-md shrink-0 " + m.wrap}><TI className="w-3 h-3" /></span>
                              <span className="font-medium text-stone-700 leading-tight">{t.type === "Top-up" ? "Wallet Top-up" : t.type === "Refund" ? "Refund" : "Vehicle Pass"}</span>
                            </div>
                          </td>
                          <td data-label="Description" className="px-2 py-2.5 text-stone-500 font-medium truncate" title={t.desc}>{t.desc}</td>
                          <td data-label="Amount" className={"px-2 py-2.5 text-right font-extrabold tabular-nums whitespace-nowrap " + m.cls}>{sign(t.amount)}</td>
                          <td data-label="Balance" className="px-3 py-2.5 text-right font-extrabold tabular-nums text-[#1f1f1f] whitespace-nowrap">₹{fmt(t.bal)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-[10px] text-stone-400 font-medium">
        APACS / FINANCE &amp; CUSTOMER FLOWS · Chennai Port Authority
      </p>
    </div>
  );
}
