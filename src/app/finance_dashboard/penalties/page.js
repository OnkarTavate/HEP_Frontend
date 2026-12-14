"use client";
import { useState, useEffect } from "react";
import { ShieldAlert, Clock, CheckCircle2, Search, Eye, XCircle, RefreshCw, TrendingUp } from "lucide-react";
import { exportCSV, exportExcel, exportPDF, ExportMenu } from "@/lib/exporters";

const ADMIN_API = process.env.NEXT_PUBLIC_ADMIN_API || "http://localhost:5005/api";
const fmt = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n || 0);

const sampleData = [
  { id: 1, entityName: "Ravi Kumar",          type: "Person",  reason: "Fraudulent pass usage",          amount: 5000,  status: "Pending" },
  { id: 2, entityName: "MH-04-AB-1234",       type: "Vehicle", reason: "Overstay violation (3x)",         amount: 12500, status: "Paid"    },
  { id: 3, entityName: "Suresh Babu",          type: "Person",  reason: "Security breach attempt",         amount: 8000,  status: "Pending" },
  { id: 4, entityName: "KA-09-EF-5678",       type: "Vehicle", reason: "Unauthorized zone entry",         amount: 3500,  status: "Waived"  },
  { id: 5, entityName: "Logistics Express Co", type: "Person",  reason: "Multiple document forgery",       amount: 25000, status: "Pending" },
  { id: 6, entityName: "TN-22-CD-9012",       type: "Vehicle", reason: "Hit and run — dock area",         amount: 18000, status: "Paid"    },
];

const filters = ["All", "Pending", "Paid", "Waived"];

const statusConfig = {
  Pending: { chip: "bg-amber-50 text-amber-700 ring-amber-200/70",     icon: Clock },
  Paid:    { chip: "bg-emerald-50 text-emerald-700 ring-emerald-200/70", icon: CheckCircle2 },
  Waived:  { chip: "bg-stone-100 text-stone-500 ring-stone-200/70",    icon: XCircle },
};

export default function PenaltiesPage() {
  const [data, setData]       = useState(sampleData);
  const [filter, setFilter]   = useState("All");
  const [search, setSearch]   = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(ADMIN_API + "/blacklist/stats")
      .then(r => r.json())
      .then(d => { if (Array.isArray(d) && d.length) setData(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = data.filter(item => {
    const matchFilter = filter === "All" || item.status === filter;
    const matchSearch = item.entityName.toLowerCase().includes(search.toLowerCase()) ||
                        item.reason.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const totalBlacklisted = data.length;
  const pendingCount     = data.filter(d => d.status === "Pending").length;
  const pendingAmt       = data.filter(d => d.status === "Pending").reduce((s, d) => s + d.amount, 0);
  const collectedAmt     = data.filter(d => d.status === "Paid").reduce((s, d) => s + d.amount, 0);

  const kpiCards = [
    { label: "Total Blacklisted", value: String(totalBlacklisted), sub: "Entities on record",          icon: ShieldAlert,  gradient: "from-rose-600 via-rose-500 to-red-400" },
    { label: "Pending Penalties", value: "₹" + fmt(pendingAmt),   sub: pendingCount + " cases pending", icon: Clock,        gradient: "from-amber-500 via-amber-400 to-orange-400" },
    { label: "Collected",         value: "₹" + fmt(collectedAmt), sub: "Total collected to date",       icon: CheckCircle2, gradient: "from-emerald-600 via-green-500 to-teal-400" },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Dark hero banner */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl ring-1 ring-black/10">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10 shrink-0">
            <ShieldAlert className="h-6 w-6 text-white" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-slate-300 uppercase tracking-wider font-medium leading-tight">Compliance &amp; Enforcement</p>
            <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-tight">Penalties &amp; Blacklist</h1>
            <p className="text-xs text-slate-300 mt-0.5 leading-tight">Blacklisted entities &amp; outstanding penalties</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => { setLoading(true); setTimeout(() => setLoading(false), 800); }}
            className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 text-white px-3.5 py-2 text-xs font-bold ring-1 ring-white/10 transition-all active:scale-95 whitespace-nowrap"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <ExportMenu
            label="Export"
            onExport={(kind) => {
              const base = {
                filename: "penalties",
                title: "Penalties & Blacklist",
                subtitle: "Blacklisted entities & outstanding penalties",
                headers: ["Entity", "Type", "Reason", "Amount", "Status"],
                rows: filtered.map((d) => [d.entityName, d.type, d.reason, "₹" + fmt(d.amount), d.status]),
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
                <p className="text-[22px] sm:text-2xl 2xl:text-3xl font-black tracking-tight text-white mt-1 leading-none tabular-nums break-words">{k.value}</p>
                <p className="text-[11px] font-medium opacity-70 mt-1 leading-tight break-words">{k.sub}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 shrink-0">
                <k.icon className="h-5 w-5" strokeWidth={2.2} />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm overflow-hidden min-w-0">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 border-b border-stone-100">
          <div className="flex items-center gap-1 rounded-2xl bg-stone-200/60 p-1 ring-1 ring-stone-200/70 w-full sm:w-fit" role="tablist" aria-label="Penalty status">
            {filters.map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={"flex-1 sm:flex-none px-3.5 py-1.5 rounded-xl text-[11px] font-bold transition-all duration-200 " +
                  (filter === f ? "bg-white text-[#1f1f1f] shadow-sm ring-1 ring-stone-200/80" : "text-stone-500 hover:text-stone-700 hover:bg-white/50")}
              >{f}</button>
            ))}
          </div>
          <div className="relative w-full sm:w-64 sm:max-w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input type="text" placeholder="Search entity or reason..." value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold text-stone-800 placeholder-stone-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-500/20 focus:bg-white w-full transition-all"
            />
          </div>
        </div>

        <div className="fi-rwrap overflow-x-auto">
          <table className="fi-rtable w-full text-xs">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-widest text-[#57534e] border-b border-stone-100">
                <th className="px-5 py-3 font-bold">Entity</th>
                <th className="px-5 py-3 font-bold">Type</th>
                <th className="px-5 py-3 font-bold">Reason</th>
                <th className="px-5 py-3 font-bold text-right">Penalty Amount</th>
                <th className="px-5 py-3 font-bold">Status</th>
                <th className="px-5 py-3 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, idx) => {
                const sc = statusConfig[item.status] || statusConfig.Pending;
                const isVehicle = item.type === "Vehicle";
                return (
                  <tr key={item.id} className="hover:bg-stone-50/80 transition-colors"
                    style={{ borderTop: idx ? "1px solid #f5f5f4" : undefined }}>
                    <td data-primary className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={"h-8 w-8 rounded-xl flex items-center justify-center text-[10px] font-extrabold text-white shrink-0 shadow-sm " + (isVehicle ? "bg-gradient-to-br from-blue-500 to-indigo-600" : "bg-gradient-to-br from-violet-500 to-purple-600")}>
                          {isVehicle ? "V" : "P"}
                        </span>
                        <span className="font-bold text-[#1f1f1f]">{item.entityName}</span>
                      </div>
                    </td>
                    <td data-label="Type" className="px-5 py-3.5">
                      <span className={"inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 " + (isVehicle ? "bg-blue-50 text-blue-700 ring-blue-200/70" : "bg-violet-50 text-violet-700 ring-violet-200/70")}>
                        {item.type}
                      </span>
                    </td>
                    <td data-label="Reason" data-wide className="px-5 py-3.5 text-xs font-medium text-stone-500 max-w-[240px] truncate" title={item.reason}>{item.reason}</td>
                    <td data-label="Penalty" className="px-5 py-3.5 text-right tabular-nums font-extrabold text-[#1f1f1f] whitespace-nowrap">₹{fmt(item.amount)}</td>
                    <td data-label="Status" className="px-5 py-3.5">
                      <span className={"inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 " + sc.chip}>
                        <sc.icon size={11} strokeWidth={2.5} />
                        {item.status}
                      </span>
                    </td>
                    <td data-actions className="px-5 py-3.5 text-right">
                      <button aria-label={"View " + item.entityName} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 ring-1 ring-blue-100 transition-all">
                        <Eye size={11} strokeWidth={2.5} /> View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-14 text-stone-400">
              <ShieldAlert size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-xs font-semibold">No records found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
