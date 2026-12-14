"use client";

import { useState, useEffect } from "react";
import {
  Settings, Building2, User, Mail, Phone, Shield,
  Bell, BellOff, Percent, IndianRupee, Save, Eye,
  EyeOff, Lock, CheckCircle, AlertCircle, RefreshCw
} from "lucide-react";

const ADMIN_API = process.env.NEXT_PUBLIC_ADMIN_API || "http://localhost:5005/api";
const AUTH_API = process.env.NEXT_PUBLIC_AUTH_API || "http://localhost:5006/api";
const fmt = (n) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n || 0);

const TABS = [
  { id: "general", label: "General", icon: Building2 },
  { id: "tax", label: "Tax Config", icon: Percent },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
];

function Toggle({ value, onChange, label }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-700 min-w-0">{label}</span>
      <button
        type="button" role="switch" aria-checked={value} aria-label={label}
        onClick={() => onChange(!value)}
        className={
          "relative w-11 h-6 rounded-full shrink-0 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50 focus-visible:ring-offset-2 " +
          (value ? "bg-amber-500" : "bg-gray-200")
        }
      >
        <span
          className={
            "absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 " +
            (value ? "translate-x-5" : "translate-x-0")
          }
        />
      </button>
    </div>
  );
}

function GeneralTab() {
  const deptInfo = [
    { label: "Department Name", value: "Finance Department", icon: Building2 },
    { label: "HOD Name", value: "Mr. R. Krishnamurthy", icon: User },
    { label: "HOD Email", value: "hod.finance@chennaiport.gov.in", icon: Mail },
    { label: "Contact", value: "+91-44-2536-1200", icon: Phone },
    { label: "Organization", value: "Chennai Port Authority", icon: Building2 },
    { label: "System", value: "APACS — Access Pass & Control System", icon: Settings },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-100 p-4 sm:p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-amber-500 rounded-xl">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Department Information</h3>
            <p className="text-xs text-gray-500 mt-0.5">Read-only — contact IT Admin to update</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {deptInfo.map((f) => (
            <div key={f.label} className="bg-white rounded-xl p-3.5 sm:p-4 border border-amber-100/60 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <f.icon className="w-3.5 h-3.5 text-amber-500" />
                <label className="text-xs font-medium text-gray-500">{f.label}</label>
              </div>
              <p className="text-sm font-semibold text-gray-800 pl-5 break-words">{f.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5">
        <h3 className="font-semibold text-gray-800 mb-3">System Status</h3>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {[
            { label: "Agent API", status: "Online", ok: true },
            { label: "Admin API", status: "Online", ok: true },
            { label: "Auth API", status: "Online", ok: true },
            { label: "Database", status: "Healthy", ok: true },
            { label: "Cache", status: "Active", ok: true },
            { label: "Last Sync", status: "2 min ago", ok: true },
          ].map((s) => (
            <div key={s.label} className="flex items-center gap-2 p-3 bg-gray-50 rounded-xl">
              <div className={"w-2 h-2 rounded-full " + (s.ok ? "bg-green-500" : "bg-red-500")} />
              <div>
                <p className="text-xs font-medium text-gray-700">{s.label}</p>
                <p className="text-xs text-gray-400">{s.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TaxTab() {
  const [cgst, setCgst] = useState("9");
  const [sgst, setSgst] = useState("9");
  const [hepRates, setHepRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const fetch_ = async () => {
      try {
        const res = await fetch(ADMIN_API + "/hep-rate");
        if (res.ok) {
          const d = await res.json();
          setHepRates(d.data || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetch_();
  }, []);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const demoRates = [
    { category: "Light Commercial Vehicle", daily_rate: 150, monthly_rate: 3500, yearly_rate: 36000 },
    { category: "Heavy Commercial Vehicle", daily_rate: 300, monthly_rate: 7000, yearly_rate: 72000 },
    { category: "Special Vehicle", daily_rate: 500, monthly_rate: 11000, yearly_rate: 110000 },
    { category: "Two Wheeler", daily_rate: 50, monthly_rate: 1000, yearly_rate: 10000 },
  ];
  const rates = hepRates.length > 0 ? hepRates : demoRates;

  return (
    <div className="space-y-6">
      {/* Tax Rates */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5">
        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Percent className="w-4 h-4 text-amber-500" /> GST Configuration
        </h3>
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 sm:gap-4 mb-5">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">CGST Rate (%)</label>
            <div className="relative">
              <Percent className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="number"
                value={cgst}
                onChange={(e) => setCgst(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">SGST Rate (%)</label>
            <div className="relative">
              <Percent className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="number"
                value={sgst}
                onChange={(e) => setSgst(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400"
              />
            </div>
          </div>
        </div>
        <div className="bg-amber-50 rounded-xl p-3 text-sm text-amber-800 border border-amber-100 mb-4">
          Total effective GST: <strong>{parseFloat(cgst || 0) + parseFloat(sgst || 0)}%</strong> (CGST {cgst}% + SGST {sgst}%)
        </div>
        <button
          onClick={handleSave}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-medium hover:bg-amber-600 shadow-sm transition-colors w-full sm:w-auto"
        >
          {saved ? <CheckCircle className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? "Saved!" : "Save Tax Config"}
        </button>
      </div>

      {/* HEP Rate Table */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-800 flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-amber-500" /> HEP Rate Table
          </h3>
          {loading && <RefreshCw className="w-4 h-4 text-gray-400 animate-spin" />}
        </div>
        <div className="fi-rwrap overflow-x-auto">
          <table className="fi-rtable w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Daily (₹)</th>
                <th className="pb-3 font-medium">Monthly (₹)</th>
                <th className="pb-3 font-medium">Yearly (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rates.map((r, i) => (
                <tr key={i} className="hover:bg-gray-50 transition-colors">
                  <td data-primary className="py-3 pr-3 font-medium text-gray-800">{r.category}</td>
                  <td data-label="Daily" className="py-3 pr-3 text-gray-700 tabular-nums">₹{fmt(r.daily_rate)}</td>
                  <td data-label="Monthly" className="py-3 pr-3 text-gray-700 tabular-nums">₹{fmt(r.monthly_rate)}</td>
                  <td data-label="Yearly" className="py-3 text-gray-700 tabular-nums">₹{fmt(r.yearly_rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function NotificationsTab() {
  const [notifs, setNotifs] = useState({
    dailyReport: true,
    weeklyReport: true,
    overdueInvoice: true,
    refundRequests: true,
    largeTransaction: true,
    systemAlerts: false,
    emailDigest: true,
    smsAlerts: false,
  });

  const toggle = (key) => setNotifs((prev) => ({ ...prev, [key]: !prev[key] }));

  const groups = [
    {
      title: "Report Notifications",
      items: [
        { key: "dailyReport", label: "Daily Revenue Report" },
        { key: "weeklyReport", label: "Weekly Summary Report" },
      ],
    },
    {
      title: "Alert Notifications",
      items: [
        { key: "overdueInvoice", label: "Overdue Invoice Alerts" },
        { key: "refundRequests", label: "Refund Request Notifications" },
        { key: "largeTransaction", label: "Large Transaction Alerts (>₹1 Lakh)" },
        { key: "systemAlerts", label: "System Maintenance Alerts" },
      ],
    },
    {
      title: "Delivery Channels",
      items: [
        { key: "emailDigest", label: "Email Digest" },
        { key: "smsAlerts", label: "SMS Alerts" },
      ],
    },
  ];

  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.title} className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-500" /> {g.title}
          </h3>
          <div className="divide-y divide-gray-50">
            {g.items.map((item) => (
              <Toggle
                key={item.key}
                value={notifs[item.key]}
                onChange={() => toggle(item.key)}
                label={item.label}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function SecurityTab() {
  const [form, setForm] = useState({ current: "", newPw: "", confirm: "" });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [status, setStatus] = useState(null);

  const handleChange = (key, value) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPw !== form.confirm) {
      setStatus({ ok: false, msg: "New passwords do not match." });
      return;
    }
    if (form.newPw.length < 8) {
      setStatus({ ok: false, msg: "Password must be at least 8 characters." });
      return;
    }
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
      const res = await fetch(AUTH_API + "/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ currentPassword: form.current, newPassword: form.newPw }),
      });
      if (res.ok) {
        setStatus({ ok: true, msg: "Password changed successfully." });
        setForm({ current: "", newPw: "", confirm: "" });
      } else {
        const d = await res.json().catch(() => ({}));
        setStatus({ ok: false, msg: d.message || "Failed to change password." });
      }
    } catch (err) {
      setStatus({ ok: false, msg: "Network error. Please try again." });
    }
    setTimeout(() => setStatus(null), 4000);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5">
        <h3 className="font-semibold text-gray-800 mb-5 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-500" /> Change Password
        </h3>
        {status && (
          <div className={"mb-4 p-3 rounded-xl text-sm flex items-center gap-2 " + (status.ok ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200")}>
            {status.ok ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            {status.msg}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Current Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type={showCurrent ? "text" : "password"}
                value={form.current}
                onChange={(e) => handleChange("current", e.target.value)}
                placeholder="Enter current password"
                className="w-full pl-9 pr-10 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400"
                required
              />
              <button type="button" onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">New Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type={showNew ? "text" : "password"}
                value={form.newPw}
                onChange={(e) => handleChange("newPw", e.target.value)}
                placeholder="Enter new password (min 8 chars)"
                className="w-full pl-9 pr-10 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400"
                required
              />
              <button type="button" onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Confirm New Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                value={form.confirm}
                onChange={(e) => handleChange("confirm", e.target.value)}
                placeholder="Confirm new password"
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400"
                required
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-medium hover:bg-amber-600 shadow-sm transition-colors mt-2"
          >
            <Shield className="w-4 h-4" /> Update Password
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5">
        <h3 className="font-semibold text-gray-800 mb-3">Security Info</h3>
        <div className="space-y-3 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Session expires after 24 hours of inactivity</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Password must be changed every 90 days</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>All activity is logged and audited</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("general");

  const tabComponents = {
    general: <GeneralTab />,
    tax: <TaxTab />,
    notifications: <NotificationsTab />,
    security: <SecurityTab />,
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] p-4 sm:p-5 flex items-center gap-3 sm:gap-4 shadow-xl ring-1 ring-black/10">
        <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10 shrink-0">
          <Settings className="h-5 w-5 sm:h-6 sm:w-6 text-white" strokeWidth={2.2} />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] sm:text-xs text-slate-300 uppercase tracking-wider font-medium leading-tight">Finance Department · Configuration</p>
          <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5 leading-tight">Settings</h1>
          <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-tight">Department preferences, tax rates, alerts &amp; security</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:flex gap-2 sm:flex-wrap" role="tablist" aria-label="Settings sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={
              "flex items-center justify-center sm:justify-start gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-sm font-medium transition-all " +
              (activeTab === t.id
                ? "bg-amber-500 text-white shadow-sm"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50")
            }
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tabComponents[activeTab]}
    </div>
  );
}
