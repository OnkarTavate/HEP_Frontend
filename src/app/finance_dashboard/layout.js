"use client";

/**
 * Finance Dashboard Layout
 *
 * Mirrors the Traffic Manager layout pattern exactly:
 *  - Dark collapsible sidebar (desktop) + Sheet drawer (mobile)
 *  - Live clock in header via LiveStatusPill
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
import LiveStatusPill from "@/components/ui/LiveStatusPill";
import UserProfilePanel from "@/components/UserProfilePanel";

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
              <LiveStatusPill
                color="amber"
                toastTitle="Finance Portal Active"
                toastDescription="Finance node online"
                title="Finance System Active"
              />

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