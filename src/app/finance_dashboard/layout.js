"use client";

/**
 * Finance Dashboard Layout
 *
 * Mirrors the Traffic Manager layout pattern exactly:
 *  - Dark collapsible sidebar (desktop) + Sheet drawer (mobile)
 *  - Live clock in header via GlowingBorderButton
 *  - User profile dropdown with change-password
 *  - Session heartbeat + route guard (finance role only)
 *  - Amber accent colour (#f59e0b) instead of teal
 */

import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import axios from "axios";
import { useSessionHeartbeat } from "@/lib/useSessionHeartbeat";
import NotificationPanel from "@/components/NotificationPanel";
import NavUnreadBadge from "@/components/NavUnreadBadge";
import { useNotificationCounts, unreadForHref } from "@/lib/notificationCounts";
import GlowingBorderButton from "@/components/ui/GlowingBorderButton";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  KeyRound,
  Copy,
  CheckCheck,
  BadgeCheck,
  User,
  Briefcase,
  Mail,
  Phone,
  Eye,
  EyeOff,
  RefreshCw,
  Building2,
  IndianRupee,
  Receipt,
  ShieldAlert,
  HelpCircle,
  TrendingUp,
  Wallet,
  Users,
  ArrowLeftRight,
  FileBarChart2,
  Settings,
} from "lucide-react";
import { jwtDecode } from "jwt-decode";

/* ─── API ────────────────────────────────────────────────────────────────── */
const AUTH_API = process.env.NEXT_PUBLIC_AUTH_API || "http://localhost:5006/api";
const ADMIN_API = process.env.NEXT_PUBLIC_ADMIN_API || "http://localhost:5005/api";

/* ─── Sidebar navigation items ───────────────────────────────────────────── */
const NAV_ITEMS = [
  { name: "Dashboard", href: "/finance_dashboard", icon: LayoutDashboard },
  { name: "Wallets", href: "/finance_dashboard/wallets", icon: Wallet },
  { name: "Revenue & Transactions", href: "/finance_dashboard/revenue", icon: TrendingUp },
  { name: "Customers", href: "/finance_dashboard/customers", icon: Users },
  { name: "Reconciliation", href: "/finance_dashboard/reconciliation", icon: ArrowLeftRight },
  { name: "Penalties", href: "/finance_dashboard/penalties", icon: ShieldAlert },
  { name: "Invoice", href: "/finance_dashboard/invoice", icon: Receipt },
  { name: "Reports", href: "/finance_dashboard/reports", icon: FileBarChart2 },
  { name: "Settings", href: "/finance_dashboard/settings", icon: Settings },
];

/* ─── Page header titles per route ───────────────────────────────────────── */
function getHeaderInfo(pathname) {
  if (pathname === "/finance_dashboard")
    return { eyebrow: "Finance Department · Chennai Port", title: "Finance Dashboard" };
  if (pathname?.startsWith("/finance_dashboard/wallets"))
    return { eyebrow: "Wallet Control & Reporting", title: "Wallets Overview" };
  if (pathname?.startsWith("/finance_dashboard/revenue"))
    return { eyebrow: "Financial Analytics", title: "Revenue & Transactions" };
  if (pathname?.startsWith("/finance_dashboard/customers"))
    return { eyebrow: "Client Management", title: "Customers" };
  if (pathname?.startsWith("/finance_dashboard/reconciliation"))
    return { eyebrow: "Account Reconciliation", title: "Reconciliation" };
  if (pathname?.startsWith("/finance_dashboard/penalties"))
    return { eyebrow: "Security Enforcement", title: "Penalties" };
  if (pathname?.startsWith("/finance_dashboard/invoice"))
    return { eyebrow: "Billing", title: "Invoice" };
  if (pathname?.startsWith("/finance_dashboard/reports"))
    return { eyebrow: "Financial Reporting", title: "Reports" };
  if (pathname?.startsWith("/finance_dashboard/settings"))
    return { eyebrow: "Configuration", title: "Settings" };
  return { eyebrow: "Finance Department", title: "Finance Portal" };
}

/* ─── User Profile Panel ─────────────────────────────────────────────────── */
function UserProfilePanel({ user, onChangePassword, onLogout }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  const copy = (val, key) => {
    navigator.clipboard.writeText(String(val || "")).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  const displayName = user?.name || user?.username?.split("@")[0] || "Finance Officer";
  const role = user?.role || "Finance";
  const department = user?.departmentName || "Finance Department";
  const email = user?.email || "—";
  const mobile = user?.mobile || user?.mobileNo || user?.phoneNumber || "—";
  const initials = displayName.substring(0, 2).toUpperCase();

  const row = ({ icon: Icon, label, value, copyKey }) => (
    <div key={copyKey}>
    <div className="flex items-start gap-3 py-2.5 border-b border-stone-100 last:border-0">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-500 shrink-0 mt-0.5">
        <Icon className="h-4 w-4" />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-semibold text-stone-800 truncate">{value || "—"}</p>
      </div>
      {value && value !== "—" && (
        <button onClick={() => copy(value, copyKey)} className="shrink-0 p-1 rounded text-stone-400 hover:text-amber-600 transition-colors" title="Copy">
          {copied === copyKey ? <CheckCheck className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
    </div>
  );

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen((p) => !p)}
        aria-label="User Profile Menu"
        className="flex items-center gap-2.5 rounded-2xl p-1.5 sm:px-3 sm:py-2 bg-black/90 hover:bg-black text-white shadow-md transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-amber-400/40 active:scale-95"
      >
        {/* Avatar */}
        <span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white text-sm sm:text-base font-extrabold shrink-0 shadow-md ring-2 ring-amber-300/30">
          {initials}
        </span>
        {/* Name + role */}
        <span className="hidden sm:flex flex-col text-left leading-tight min-w-0 pr-1">
          <span className="text-sm font-extrabold truncate max-w-[140px]">{displayName}</span>
          <span className="text-[10px] uppercase tracking-wider text-amber-400 font-bold truncate">Finance Dept</span>
        </span>
        <ChevronDown className={cn("h-4 w-4 text-stone-400 transition-transform duration-200 hidden sm:block", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+10px)] z-[9999] w-[min(20rem,calc(100vw-1.5rem))] rounded-3xl bg-white shadow-[0_8px_40px_rgba(0,0,0,0.18)] ring-1 ring-stone-200/70 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Panel header */}
          <div className="bg-gradient-to-r from-[#1a0e00] via-[#2a1800] to-[#1a1000] px-5 py-4 relative overflow-hidden">
            <svg aria-hidden viewBox="0 0 320 80" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-10 w-full text-amber-400/10">
              <path fill="currentColor" d="M0,40 C80,80 160,0 240,40 C280,60 300,30 320,40 L320,80 L0,80 Z" />
            </svg>
            <div className="relative flex items-center gap-3">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white text-xl font-extrabold shrink-0 shadow-lg ring-2 ring-amber-300/30">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-base font-extrabold text-white leading-tight truncate">{displayName}</p>
                <p className="text-xs text-stone-300 font-mono mt-0.5 truncate">{user?.username || "—"}</p>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold mt-1.5 bg-amber-100 text-amber-700">
                  <BadgeCheck className="h-3 w-3" />Active Session
                </span>
              </div>
              <button onClick={() => setOpen(false)} className="text-white/50 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Detail rows */}
          <div className="px-4 pt-2 pb-1 max-h-[300px] overflow-y-auto [scrollbar-width:thin]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-2 mt-2">Account Profile</p>
            {row({ icon: User, label: "Login ID", value: user?.username, copyKey: "lid" })}
            {row({ icon: Briefcase, label: "Role", value: role, copyKey: "role" })}
            {row({ icon: Building2, label: "Department", value: department, copyKey: "dept" })}
            {row({ icon: Mail, label: "Email", value: email, copyKey: "email" })}
            {row({ icon: Phone, label: "Mobile", value: mobile, copyKey: "mob" })}
          </div>

          {/* Actions */}
          <div className="p-3 border-t border-stone-100 space-y-1.5">
            <button
              onClick={() => { setOpen(false); onChangePassword(); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors"
            >
              <KeyRound className="h-4 w-4 shrink-0 text-amber-600" />
              Change Password
            </button>
            <button
              onClick={() => { setOpen(false); onLogout(); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   LAYOUT COMPONENT
   ═══════════════════════════════════════════════════════════════════════════ */
export default function FinanceDashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const unreadCounts = useNotificationCounts();

  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const mainRef = useRef(null);

  /* Each page opens at the top — <main> persists across routes, so without this a
     new page would inherit the previous page's scroll position. */
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  const handleMainScroll = (e) => {
    const next = e.currentTarget.scrollTop > 8;
    setScrolled((prev) => (prev === next ? prev : next));
  };

  const [sidebarExpanded, setSidebarExpanded] = useState(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("fi-sidebar") !== "collapsed";
  });

  const toggleSidebar = () =>
    setSidebarExpanded((prev) => {
      const next = !prev;
      try { localStorage.setItem("fi-sidebar", next ? "expanded" : "collapsed"); } catch { }
      return next;
    });

  useSessionHeartbeat();

  /* ── Auth gate ── */
  useEffect(() => {
    const raw = localStorage.getItem("user");
    const token = localStorage.getItem("accessToken");

    if (!raw || !token) {
      router.replace("/");
      return;
    }

    let parsed;
    try { parsed = JSON.parse(raw); } catch { router.replace("/"); return; }

    // Decode role from JWT as source of truth
    let role = parsed?.role || "";
    try {
      const decoded = jwtDecode(token);
      role = decoded?.role || role;
    } catch { }

    const roleLower = String(role).toLowerCase().trim();

    // Allow: finance role, or admin/administrator (for testing)
    const allowed = ["finance", "admin", "administrator"];
    if (!allowed.includes(roleLower)) {
      toast.error("Access denied — Finance role required");
      router.replace("/");
      return;
    }

    setUser({ ...parsed, role });
    setAuthChecked(true);

    // Force password change on first login
    if (parsed?.isPasswordChanged === false) {
      setShowPwdModal(true);
    }
  }, [router]);

  /* ── Live clock ── */
  useEffect(() => {
    const tick = () =>
      setCurrentTime(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
        })
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  /* ── Password change handler ── */
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!newPwd || !confirmPwd) { toast.warning("Please fill in all fields."); return; }
    if (newPwd !== confirmPwd) { toast.warning("Passwords do not match."); return; }
    setPwdLoading(true);
    try {
      const token = localStorage.getItem("accessToken");
      const res = await axios.post(
        `${ADMIN_API}/user/change-password`,
        { loginId: user?.username, newPassword: newPwd, confirmPassword: confirmPwd },
        { headers: { Authorization: `Bearer ${token}` }, validateStatus: (s) => s < 500 }
      );
      if (res.status >= 200 && res.status < 300 && res.data?.success) {
        toast.success("Password updated successfully");
        const updated = { ...user, isPasswordChanged: true };
        localStorage.setItem("user", JSON.stringify(updated));
        setUser(updated);
        setShowPwdModal(false);
        setNewPwd(""); setConfirmPwd("");
      } else {
        toast.error(res.data?.message || "Failed to update password.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Server not reachable");
    } finally {
      setPwdLoading(false);
    }
  };

  /* ── Logout ── */
  const handleLogout = async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (token) await axios.post(`${AUTH_API}/auth/logout`, {}, { headers: { Authorization: `Bearer ${token}` } });
    } catch { }
    finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
      router.push("/");
    }
  };

  const headerInfo = getHeaderInfo(pathname);

  /* ── Loading / auth-pending state ── */
  if (!authChecked) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-slate-900 shadow-2xl border border-slate-800">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-white shrink-0">
            <IndianRupee className="h-4 w-4" />
            <span className="absolute inset-0 rounded-xl ring-2 ring-amber-400/60 animate-ping" />
          </span>
          <span className="text-sm font-bold text-slate-200">Loading Finance Portal</span>
          <span className="flex items-center gap-1">
            {["-0.3s", "-0.15s", "0s"].map((d) => (
              <span key={d} className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-bounce" style={{ animationDelay: d }} />
            ))}
          </span>
        </div>
      </div>
    );
  }

  /* ─── Sidebar inner content ───────────────────────────────────────────────
     A render function, not a component: defining a component inside the layout
     gives it a new identity on every render (the live clock re-renders each
     second), which would unmount/remount the whole sidebar every tick. */
  const renderSidebar = ({ onNavigate, expanded = sidebarExpanded, showCollapseToggle = true } = {}) => (
    <div className="fi-sidebar h-full flex flex-col gap-4 py-6 border-r border-white/[0.04] text-white overflow-hidden">
      <div className="flex flex-col gap-5 min-h-0 flex-1">

        {/* Brand */}
        <div className="flex flex-col gap-2 px-4">
          <div className={cn("flex items-center", expanded ? "justify-between" : "justify-center")}>
            <Link href="/finance_dashboard" className="flex items-center gap-3 group min-w-0" onClick={onNavigate}>
              <span className="flex items-center justify-center w-12 h-12 rounded-2xl overflow-hidden bg-amber-600 shadow-lg shadow-amber-600/20 shrink-0 group-hover:scale-105 transition-transform duration-200">
                <Image src="/logo1.png" alt="APACS Logo" width={48} height={48} className="w-full h-full object-contain" />
              </span>
              <span className={cn(
                "flex flex-col leading-tight overflow-hidden transition-[opacity,max-width] duration-300 ease-in-out",
                expanded ? "opacity-100 max-w-[160px]" : "opacity-0 max-w-0"
              )}>
                <span className="font-extrabold text-white text-2xl tracking-tight whitespace-nowrap">APACS</span>
                <span className="text-[10px] uppercase tracking-wider text-amber-400 font-bold whitespace-nowrap">Finance Dept</span>
              </span>
            </Link>

            {showCollapseToggle && expanded && (
              <button onClick={toggleSidebar} title="Collapse sidebar"
                className="hidden lg:flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 shadow-sm text-white hover:bg-amber-400 hover:text-black active:scale-95 transition-all duration-150 font-bold shrink-0">
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
          </div>

          {showCollapseToggle && !expanded && (
            <div className="flex justify-center">
              <button onClick={toggleSidebar} title="Expand sidebar"
                className="hidden lg:flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 shadow-sm text-white hover:bg-amber-400 hover:text-black active:scale-95 transition-all duration-150 font-bold">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>

        {/* Menu label */}
        <div className={cn("px-4 overflow-hidden transition-[opacity,max-height] duration-300 ease-in-out", expanded ? "opacity-100 max-h-8" : "opacity-0 max-h-0")}>
          <p className="text-xs font-bold text-stone-300 uppercase tracking-widest">Menu</p>
        </div>

        {/* Nav items */}
        <nav aria-label="Finance navigation" className={cn("flex flex-col gap-1 px-3 min-h-0 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", expanded ? "items-stretch" : "items-center")}>
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/finance_dashboard"
                ? pathname === "/finance_dashboard"
                : pathname === item.href || pathname?.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.name}
                href={item.href}
                title={!expanded ? item.name : undefined}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "group/nav relative flex items-center rounded-2xl shrink-0 transition-all duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70",
                  expanded ? "gap-3 px-4 py-3 text-[15px] font-bold" : "justify-center w-12 h-12 mx-auto",
                  isActive
                    ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/30 ring-1 ring-white/10"
                    : cn("text-stone-400 hover:text-white hover:bg-white/[0.07]", expanded && "hover:translate-x-1")
                )}
              >
                {isActive && expanded && (
                  <span aria-hidden className="absolute -left-3 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.8)]" />
                )}
                <item.icon className={cn("shrink-0 transition-transform duration-200 group-hover/nav:scale-110", expanded ? "h-[22px] w-[22px]" : "h-5 w-5")} strokeWidth={2.3} />
                <span className={cn(
                  "truncate transition-[opacity,max-width] duration-300 ease-in-out",
                  expanded ? "opacity-100 max-w-[180px]" : "opacity-0 max-w-0 overflow-hidden"
                )}>
                  {item.name}
                </span>
                <NavUnreadBadge count={unreadForHref(unreadCounts, item.href)} expanded={expanded} />
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom help */}
      <div className={cn("flex flex-col gap-2 px-3 shrink-0", expanded ? "items-stretch" : "items-center")}>
        <button
          onClick={() => toast.info("Help & Support", { description: "Contact IT Admin · finance portal support" })}
          title={!expanded ? "Help / Support" : undefined}
          className={cn(
            "flex items-center rounded-2xl bg-white/10 text-white hover:bg-amber-400 hover:text-black transition-colors duration-150 font-bold",
            expanded ? "gap-3 px-4 py-3 text-base" : "justify-center w-12 h-12 mx-auto"
          )}
        >
          <HelpCircle className={cn("shrink-0", expanded ? "h-6 w-6" : "h-5 w-5")} strokeWidth={2.5} />
          <span className={cn(
            "truncate transition-[opacity,max-width] duration-300 ease-in-out",
            expanded ? "opacity-100 max-w-[180px]" : "opacity-0 max-w-0 overflow-hidden"
          )}>
            Help / Support
          </span>
        </button>
      </div>
    </div>
  );

  /* ─── Main render ────────────────────────────────────────────────────────── */
  return (
    <div
      className="fi-shell h-screen w-screen overflow-hidden flex transition-colors duration-300 bg-[#d8d0c8]"
      style={{ fontFamily: "'Inter', 'Plus Jakarta Sans', 'Montserrat', system-ui, Arial, sans-serif" }}
    >
      <div className="fi-canvas w-full h-full flex overflow-hidden transition-colors duration-300">

        {/* ── Desktop Sidebar ── */}
        <aside
          className={cn("hidden lg:flex flex-shrink-0 relative", "transition-[width] duration-300 ease-in-out will-change-[width] overflow-hidden")}
          style={{ width: sidebarExpanded ? "16rem" : "6rem" }}
        >
          <div className="absolute inset-0">
            {renderSidebar()}
          </div>
        </aside>

        {/* ── Mobile Sidebar Sheet ── */}
        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetContent side="left" className="w-[min(18rem,85vw)] p-0 bg-[#0a0a0a] border-black/20" aria-describedby={undefined}>
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <SheetDescription className="sr-only">Finance portal navigation sidebar</SheetDescription>
            {renderSidebar({ onNavigate: () => setIsMobileMenuOpen(false), expanded: true, showCollapseToggle: false })}
          </SheetContent>
        </Sheet>

        {/* ── Main content column ── */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">

          {/* ── Header ── */}
          <header className={cn(
            "px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-3 flex items-center justify-between gap-2 sm:gap-3 shrink-0 relative z-40 transition-[box-shadow,background-color,border-color] duration-300 border-b",
            scrolled ? "bg-[#f7f3ee]/80 backdrop-blur-xl border-stone-200/70 shadow-[0_8px_24px_-16px_rgba(28,25,23,0.35)]" : "border-transparent"
          )}>
            {/* thin amber bar that sweeps across once per route change */}
            <span key={pathname} aria-hidden className="fi-route-bar" />
            {/* Left: mobile menu + page title */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Open Navigation Menu"
                className="lg:hidden p-2 rounded-xl hover:bg-white text-[#1f1f1f] active:scale-95 transition-all shrink-0"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="text-xs font-bold text-stone-600 uppercase tracking-widest hidden sm:block">
                  {headerInfo.eyebrow}
                </p>
                <p className="text-base sm:text-lg font-extrabold text-[#1f1f1f] truncate leading-tight">
                  {headerInfo.title}
                </p>
              </div>
            </div>

            {/* Right: live status + notifications + profile */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* wrapper: GlowingBorderButton's own className doesn't reliably hide it on phones */}
              <div className="hidden sm:block">
              <GlowingBorderButton
                onClick={() =>
                  toast.success("Finance Portal Active", {
                    description: `Finance node online · ${currentTime || new Date().toLocaleTimeString("en-IN")}`,
                  })
                }
                title="Finance System Active"
                color="amber"
                borderWidth="p-[3px]"
                className="hidden sm:inline-flex"
                innerClassName="px-3 sm:px-3.5 py-1.5 gap-2.5"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
                </span>
                <span className="text-xs font-extrabold tracking-widest uppercase text-amber-400">LIVE</span>
                {currentTime && (
                  <>
                    <span className="w-px h-3.5 bg-white/20" />
                    <span className="hidden xl:inline text-xs font-medium text-stone-300 whitespace-nowrap">
                      {new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </span>
                    <span className="w-px h-3.5 bg-white/20 hidden xl:inline" />
                    <span className="text-xs sm:text-sm font-mono font-bold tracking-wider text-amber-100/95 px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.07]">
                      {currentTime}
                    </span>
                  </>
                )}
              </GlowingBorderButton>
              </div>

              <NotificationPanel role="approver" />

              <UserProfilePanel
                user={user}
                onChangePassword={() => setShowPwdModal(true)}
                onLogout={handleLogout}
              />
            </div>
          </header>

          {/* ── Page content ── */}
          {/* pb-24 keeps the last card clear of the floating chat button */}
          <main ref={mainRef} onScroll={handleMainScroll} className="fi-main flex-1 px-3 sm:px-6 lg:px-8 pt-1 pb-24 min-h-0 overflow-auto">
            {/* keyed by route → the entrance animation replays on every navigation */}
            <div key={pathname} className="fi-page">
              {children}
            </div>
          </main>
        </div>
      </div>

      {/* ── Password Change Modal ── */}
      {showPwdModal && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl p-5 sm:p-6 shadow-2xl border border-stone-200/50 animate-in zoom-in-95 duration-200">
            {user?.isPasswordChanged !== false && (
              <button
                onClick={() => setShowPwdModal(false)}
                className="absolute right-5 top-5 p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            )}

            <div className="flex items-center gap-3 mb-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 shadow-sm shrink-0">
                <KeyRound className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-base sm:text-lg font-black text-[#1f1f1f] truncate">
                  {user?.isPasswordChanged === false ? "Mandatory Password Change" : "Change Account Password"}
                </h3>
                <p className="text-xs text-stone-500">
                  {user?.isPasswordChanged === false
                    ? "First-time login: update default password to continue."
                    : "Enter your new credentials below."}
                </p>
              </div>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              {[
                { label: "New Password", val: newPwd, set: setNewPwd, show: showNew, setShow: setShowNew },
                { label: "Confirm Password", val: confirmPwd, set: setConfirmPwd, show: showConfirm, setShow: setShowConfirm },
              ].map(({ label, val, set, show, setShow }) => (
                <div key={label}>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">{label}</label>
                  <div className="relative">
                    <input
                      type={show ? "text" : "password"}
                      value={val}
                      onChange={(e) => set(e.target.value)}
                      placeholder={`Enter ${label.toLowerCase()}`}
                      required
                      className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm font-semibold text-stone-800 placeholder-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-amber-500/10 transition-all duration-200"
                    />
                    <button type="button" onClick={() => setShow((p) => !p)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              ))}

              <div className="pt-2 flex gap-3">
                {user?.isPasswordChanged !== false && (
                  <button type="button" onClick={() => setShowPwdModal(false)}
                    className="flex-1 py-3 rounded-2xl border border-stone-200 font-bold text-stone-600 hover:bg-stone-50 transition-colors text-sm">
                    Cancel
                  </button>
                )}
                <button type="submit" disabled={pwdLoading}
                  className="flex-1 py-3 rounded-2xl bg-amber-500 font-bold text-white shadow-lg shadow-amber-500/30 hover:bg-amber-600 active:scale-95 transition-all text-sm flex items-center justify-center gap-2">
                  {pwdLoading && <RefreshCw className="h-4 w-4 animate-spin" />}
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}