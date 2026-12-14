"use client";

import { useState } from "react";
import {
  FileText, Plus, Download, Search, Eye, Printer,
  CheckCircle, Clock, AlertTriangle, IndianRupee, Building2
} from "lucide-react";
import { exportCSV, exportExcel, exportPDF, ExportMenu, printHtml } from "@/lib/exporters";
import { toast } from "sonner";

const fmt = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n || 0);

const SEED_INVOICES = [
  { id: "INV-2026-008", company: "Oceanic Shipping Ltd", issued: "17 Oct 2026", due: "17 Nov 2026", amount: 84500, status: "Pending" },
  { id: "INV-2026-007", company: "Kaveri Logistics", issued: "15 Oct 2026", due: "15 Nov 2026", amount: 52300, status: "Paid" },
  { id: "INV-2026-006", company: "Southern Marine Co.", issued: "10 Oct 2026", due: "10 Nov 2026", amount: 118000, status: "Paid" },
  { id: "INV-2026-005", company: "Chola Stevedores", issued: "01 Oct 2026", due: "01 Nov 2026", amount: 36750, status: "Overdue" },
  { id: "INV-2026-004", company: "Gulf Lines", issued: "25 Sep 2026", due: "25 Oct 2026", amount: 72000, status: "Paid" },
  { id: "INV-2026-003", company: "Marine Express", issued: "20 Sep 2026", due: "20 Oct 2026", amount: 29400, status: "Overdue" },
  { id: "INV-2026-002", company: "Port Freight Co.", issued: "15 Sep 2026", due: "15 Oct 2026", amount: 95600, status: "Paid" },
  { id: "INV-2026-001", company: "IndoPort Ltd", issued: "01 Sep 2026", due: "01 Oct 2026", amount: 44800, status: "Paid" },
];

const statusStyles = {
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200/70",
  Overdue: "bg-rose-50 text-rose-700 ring-rose-200/70",
};
const statusIcons = {
  Paid: CheckCircle,
  Pending: Clock,
  Overdue: AlertTriangle,
};

const FILTER_TABS = ["All", "Paid", "Pending", "Overdue"];

export default function InvoicePage() {
  const [invoiceList, setInvoiceList] = useState(SEED_INVOICES);
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [newInvoice, setNewInvoice] = useState({ company: "", amount: "", due: "" });
  const invoices = invoiceList;

  const totalInvoices = invoices.length;
  const paidCount = invoices.filter(i => i.status === "Paid").length;
  const paidAmount = invoices.filter(i => i.status === "Paid").reduce((a, b) => a + b.amount, 0);
  const overdueCount = invoices.filter(i => i.status === "Overdue").length;
  const overdueAmount = invoices.filter(i => i.status === "Overdue").reduce((a, b) => a + b.amount, 0);
  const pendingAmount = invoices.filter(i => i.status === "Pending").reduce((a, b) => a + b.amount, 0);

  const kpiCards = [
    {
      label: "Total Invoices",
      value: totalInvoices,
      sub: "₹" + fmt(paidAmount + overdueAmount + pendingAmount) + " total value",
      icon: FileText,
      gradient: "from-blue-600 via-blue-500 to-indigo-500",
    },
    {
      label: "Paid",
      value: paidCount + " invoices",
      sub: "₹" + fmt(paidAmount) + " collected",
      icon: CheckCircle,
      gradient: "from-emerald-600 via-green-500 to-teal-400",
    },
    {
      label: "Overdue",
      value: overdueCount + " invoices",
      sub: "₹" + fmt(overdueAmount) + " outstanding",
      icon: AlertTriangle,
      gradient: "from-rose-600 via-rose-500 to-red-400",
    },
  ];

  const filtered = invoices.filter(inv => {
    const matchFilter = activeFilter === "All" || inv.status === activeFilter;
    const matchSearch = inv.company.toLowerCase().includes(search.toLowerCase()) || inv.id.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  /* Print a single invoice as a styled document */
  const printInvoice = (inv) => {
    printHtml(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${inv.id}</title>
      <style>
        *{box-sizing:border-box}body{font-family:'Segoe UI',system-ui,sans-serif;color:#1f1f1f;margin:40px}
        .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #f59e0b;padding-bottom:16px}
        .brand{display:flex;gap:12px;align-items:center}.brand .badge{width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,#fbbf24,#f97316);color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:20px}
        h1{margin:0;font-size:16px}.meta{color:#6b7280;font-size:11px;margin-top:2px}
        .no{font-size:22px;font-weight:800;letter-spacing:.5px}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:28px}
        .box h3{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#a8a29e;margin:0 0 6px}.box p{margin:0;font-size:13px;font-weight:600}
        .amt{margin-top:28px;border:2px solid #f59e0b;border-radius:14px;max-width:340px;justify-self:end;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;gap:24px}
        .amt .l{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#78716c}.amt .v{font-size:26px;font-weight:800}
        .st{margin-top:18px;font-size:12px;font-weight:700;padding:6px 12px;border-radius:999px;display:inline-block}
        .foot{margin-top:40px;padding-top:12px;border-top:1px solid #e7e5e4;font-size:10px;color:#a8a29e;display:flex;justify-content:space-between}
        @media print{body{margin:14mm}}
      </style></head><body>
      <div class="top">
        <div class="brand"><div class="badge">₹</div><div><h1>APACS · Chennai Port Authority</h1><div class="meta">Finance Department · Invoice</div></div></div>
        <div class="no">${inv.id}</div>
      </div>
      <div class="grid">
        <div class="box"><h3>Billed To</h3><p>${inv.company}</p></div>
        <div class="box"><h3>Dates</h3><p>Issued ${inv.issued} &nbsp;·&nbsp; Due ${inv.due}</p></div>
      </div>
      <div class="amt"><div class="l">Amount Due</div><div class="v">₹${fmt(inv.amount)}</div></div>
      <div class="st" style="background:${inv.status === "Paid" ? "#d1fae5" : inv.status === "Overdue" ? "#ffe4e6" : "#fef3c7"};color:${inv.status === "Paid" ? "#065f46" : inv.status === "Overdue" ? "#9f1239" : "#92400e"}">Status · ${inv.status}</div>
      <div class="foot"><span>APACS · Finance Department · Chennai Port Authority</span><span>Generated ${new Date().toLocaleString("en-IN")}</span></div>
      </body></html>`);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Dark hero banner */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl ring-1 ring-black/10">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10 shrink-0">
            <FileText className="h-6 w-6 text-white" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-slate-300 uppercase tracking-wider font-medium leading-tight">Billing</p>
            <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-tight">Invoice Management</h1>
            <p className="text-xs text-slate-300 mt-0.5 leading-tight">Generate, track &amp; manage company invoices</p>
          </div>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-amber-500/30 hover:bg-amber-600 active:scale-95 transition-all w-full md:w-auto whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" /> Generate Invoice
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 min-[560px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {kpiCards.map((k) => (
          <div key={k.label} className={"relative isolate overflow-hidden rounded-2xl bg-gradient-to-br " + k.gradient + " p-4 sm:p-5 text-white shadow-lg last:min-[560px]:max-lg:col-span-2"}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 leading-tight break-words">{k.label}</p>
                <p className="text-xl sm:text-2xl font-black tracking-tight text-white mt-1 leading-none tabular-nums break-words">{k.value}</p>
                <p className="text-[11px] font-medium opacity-70 mt-1 leading-tight break-words">{k.sub}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 shrink-0">
                <k.icon className="h-5 w-5" strokeWidth={2.2} />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Invoice Table — no overflow-hidden: the Export dropdown in the header must escape the card */}
      <div className="rounded-2xl sm:rounded-3xl bg-white ring-1 ring-stone-200/70 shadow-sm min-w-0">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 p-4 sm:p-5 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <FileText className="w-3.5 h-3.5" strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="text-[13px] font-extrabold text-[#1f1f1f] leading-tight">All Invoices</h2>
              <p className="text-[11px] font-medium text-[#57534e]">{filtered.length} records</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="relative w-full sm:w-56 sm:flex-none">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Search invoice or company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 text-xs font-semibold border border-stone-200 rounded-xl bg-stone-50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400 focus:bg-white w-full transition-all"
              />
            </div>
            <div className="flex flex-1 sm:flex-none items-center gap-1 rounded-2xl bg-stone-200/60 p-1 ring-1 ring-stone-200/70" role="tablist" aria-label="Invoice status">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveFilter(tab)}
                  className={
                    "flex-1 sm:flex-none px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all duration-200 " +
                    (activeFilter === tab
                      ? "bg-white text-[#1f1f1f] shadow-sm ring-1 ring-stone-200/80"
                      : "text-stone-500 hover:text-stone-700 hover:bg-white/50")
                  }
                >
                  {tab}
                </button>
              ))}
            </div>
            <ExportMenu
              label="Export"
              onExport={(kind) => {
                const base = {
                  filename: "invoices",
                  title: "Invoice Register",
                  subtitle: `${filtered.length} invoices · ${activeFilter}`,
                  headers: ["Invoice No", "Company", "Issued", "Due", "Amount", "Status"],
                  rows: filtered.map((i) => [i.id, i.company, i.issued, i.due, "₹" + fmt(i.amount), i.status]),
                };
                if (kind === "pdf") return exportPDF(base);
                if (kind === "excel") return exportExcel(base);
                return exportCSV(base);
              }}
            />
          </div>
        </div>
        <div className="fi-rwrap overflow-x-auto">
          <table className="fi-rtable w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-widest text-[#57534e] border-b border-stone-100">
                <th className="px-5 py-3 font-bold">Invoice No</th>
                <th className="px-5 py-3 font-bold">Company</th>
                <th className="px-5 py-3 font-bold">Issue Date</th>
                <th className="px-5 py-3 font-bold">Due Date</th>
                <th className="px-5 py-3 font-bold text-right">Amount</th>
                <th className="px-5 py-3 font-bold">Status</th>
                <th className="px-5 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv, idx) => {
                const StIcon = statusIcons[inv.status] || CheckCircle;
                return (
                  <tr key={inv.id} className="hover:bg-stone-50/80 transition-colors"
                    style={{ borderTop: idx ? "1px solid #f5f5f4" : undefined }}>
                    <td data-label="Invoice No" className="px-5 py-3.5 font-mono text-[11px] font-semibold text-blue-700 bg-blue-50/40 whitespace-nowrap">{inv.id}</td>
                    <td data-primary className="px-5 py-3.5 order-first">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white text-[10px] font-extrabold shadow-sm shrink-0">
                          {inv.company[0]}
                        </span>
                        <span className="font-bold text-[#1f1f1f]">{inv.company}</span>
                      </div>
                    </td>
                    <td data-label="Issued" className="px-5 py-3.5 font-medium text-stone-500 whitespace-nowrap">{inv.issued}</td>
                    <td data-label="Due" className={"px-5 py-3.5 whitespace-nowrap " + (inv.status === "Overdue" ? "text-rose-600 font-bold" : "font-medium text-stone-500")}>{inv.due}</td>
                    <td data-label="Amount" className="px-5 py-3.5 text-right tabular-nums font-extrabold text-[#1f1f1f] whitespace-nowrap">₹{fmt(inv.amount)}</td>
                    <td data-label="Status" className="px-5 py-3.5">
                      <span className={"inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 " + (statusStyles[inv.status] || "bg-stone-100 text-stone-600 ring-stone-200")}>
                        <StIcon className="w-3 h-3" />
                        {inv.status}
                      </span>
                    </td>
                    <td data-actions className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => toast.info(inv.id, { description: `${inv.company} · ₹${fmt(inv.amount)} · due ${inv.due} · ${inv.status}` })} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500 transition-colors" title="View" aria-label={"View " + inv.id}>
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => printInvoice(inv)} className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-600 transition-colors" title="Print / PDF" aria-label={"Print " + inv.id}>
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => exportPDF({ filename: inv.id, title: "Invoice " + inv.id, subtitle: inv.company + " · Due " + inv.due, headers: ["Invoice No", "Company", "Issued", "Due", "Amount", "Status"], rows: [[inv.id, inv.company, inv.issued, inv.due, "₹" + fmt(inv.amount), inv.status]] })} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-500 transition-colors" title="Download PDF" aria-label={"Download " + inv.id}>
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-stone-400">
            <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-xs font-semibold">No invoices found.</p>
          </div>
        )}
      </div>

      {/* Generate Invoice Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-3xl shadow-2xl ring-1 ring-stone-200/50 w-full max-w-md p-5 sm:p-6 max-h-[calc(100dvh-1.5rem)] overflow-y-auto animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 shadow-sm shrink-0">
                <FileText className="w-5 h-5" strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="text-base font-black text-[#1f1f1f] leading-tight">Generate Invoice</h2>
                <p className="text-xs text-stone-500 font-medium">Billing · new company invoice</p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 mb-1.5">Company Name</label>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    placeholder="Select or type company..."
                    value={newInvoice.company}
                    onChange={(e) => setNewInvoice({ ...newInvoice, company: e.target.value })}
                    className="w-full pl-9 pr-4 py-2.5 text-sm font-semibold text-stone-800 placeholder-stone-400 border border-stone-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 focus:bg-white transition-all"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 mb-1.5">Amount (₹)</label>
                <div className="relative">
                  <IndianRupee className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="number"
                    placeholder="0.00"
                    value={newInvoice.amount}
                    onChange={(e) => setNewInvoice({ ...newInvoice, amount: e.target.value })}
                    className="w-full pl-9 pr-4 py-2.5 text-sm font-semibold text-stone-800 placeholder-stone-400 border border-stone-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 focus:bg-white transition-all"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-600 mb-1.5">Due Date</label>
                <input
                  type="date"
                  value={newInvoice.due}
                  onChange={(e) => setNewInvoice({ ...newInvoice, due: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm font-semibold text-stone-800 border border-stone-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 focus:bg-white transition-all"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-2.5 border border-stone-200 rounded-2xl text-sm font-bold text-stone-600 hover:bg-stone-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!newInvoice.company || !newInvoice.amount || !newInvoice.due) {
                    toast.warning("Please fill in all fields.");
                    return;
                  }
                  const seq = String(invoiceList.length + 1).padStart(3, "0");
                  const next = {
                    id: "INV-2026-" + seq,
                    company: newInvoice.company.trim(),
                    issued: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
                    due: new Date(newInvoice.due + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
                    amount: Number(newInvoice.amount) || 0,
                    status: "Pending",
                  };
                  setInvoiceList((prev) => [next, ...prev]);
                  setNewInvoice({ company: "", amount: "", due: "" });
                  setShowModal(false);
                  toast.success("Invoice generated", { description: next.id + " · " + next.company + " · ₹" + fmt(next.amount) });
                }}
                className="flex-1 py-2.5 bg-amber-500 text-white rounded-2xl text-sm font-bold hover:bg-amber-600 shadow-lg shadow-amber-500/30 active:scale-95 transition-all"
              >
                Generate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
