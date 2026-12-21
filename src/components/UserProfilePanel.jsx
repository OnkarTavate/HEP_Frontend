"use client";

import { useState, useEffect, useRef } from "react";
import {
  LogOut,
  KeyRound,
  ChevronDown,
  Copy,
  CheckCheck,
  BadgeCheck,
  X,
  User,
  Briefcase,
  Building2,
  Mail,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";

function DetailRow({ icon: Icon, label, value, copyKey, copiedField, onCopy }) {
  const hasValue = value && value !== "\u2014";
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-stone-100 dark:border-white/5 last:border-0">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 dark:bg-white/5 text-stone-500 dark:text-stone-400 shrink-0 mt-0.5">
        <Icon className="h-4 w-4" />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold text-stone-400 dark:text-stone-500 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-semibold text-stone-800 dark:text-stone-100 truncate">{value || "\u2014"}</p>
      </div>
      {hasValue && (
        <button
          type="button"
          onClick={() => onCopy(value, copyKey)}
          className="shrink-0 p-1 rounded text-stone-400 hover:text-amber-600 transition-colors"
          title="Copy"
        >
          {copiedField === copyKey ? <CheckCheck className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}

/**
 * Header profile card used by every staff portal: black pill with an amber
 * gradient avatar, name and orange uppercase role; opens an account panel with
 * Change Password / Sign Out.
 *
 * Props:
 *   user              logged-in user object (username, name, role, departmentName, email, mobile)
 *   departmentName    fallback department label when the user object has none
 *   roleLabel         optional override for the role text under the name
 *   onChangePassword  optional — the button is hidden when not provided
 *   onLogout          required
 */
export default function UserProfilePanel({ user, departmentName, roleLabel, onChangePassword, onLogout }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const [copiedField, setCopiedField] = useState(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const copyField = (val, key) => {
    navigator.clipboard?.writeText(String(val || "")).then(() => {
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 2000);
    });
  };

  const username = user?.username || user?.userName || user?.loginId || "user";
  const displayName = user?.name || String(username).split("@")[0] || "User";
  const role = roleLabel || user?.role || "Officer";
  const department = user?.departmentName || departmentName || "\u2014";
  const email = user?.email || "\u2014";
  const mobile = user?.mobile || user?.mobileNo || user?.phoneNumber || "\u2014";
  const initials = String(displayName).substring(0, 2).toUpperCase();

  const rowProps = { copiedField, onCopy: copyField };

  return (
    <div className="relative shrink-0" ref={panelRef}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={`${displayName} — ${role}`}
        className="flex items-center gap-2.5 rounded-2xl p-1.5 sm:px-3 sm:py-2 bg-black/90 hover:bg-black text-white dark:bg-white/5 dark:hover:bg-white/10 dark:border dark:border-white/10 shadow-md transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-orange-500/40 active:scale-95 cursor-pointer"
      >
        <span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#1f1f1f] text-sm sm:text-base font-extrabold shrink-0 shadow-md ring-2 ring-amber-300/30">
          {initials}
        </span>
        <span className="hidden sm:flex flex-col text-left leading-tight min-w-0 pr-1">
          <span className="text-sm font-extrabold truncate max-w-[140px] text-white">{displayName}</span>
          <span className="text-[10px] uppercase tracking-wider text-orange-400 font-bold truncate max-w-[160px]">{role}</span>
        </span>
        <ChevronDown
          className={cn("h-4 w-4 text-stone-400 transition-transform duration-200 hidden sm:block", open && "rotate-180")}
        />
      </button>

      {/* Panel */}
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+10px)] z-[9999] w-[calc(100vw-2rem)] max-w-80 rounded-3xl bg-white dark:bg-[#1f232d] shadow-[0_8px_40px_rgba(0,0,0,0.18)] ring-1 ring-stone-200/70 dark:ring-white/10 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="bg-gradient-to-r from-[#1f1f1f] via-[#2a2520] to-[#3a2f1f] px-5 py-4 relative overflow-hidden">
            <svg aria-hidden viewBox="0 0 320 80" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-10 w-full text-amber-400/10">
              <path fill="currentColor" d="M0,40 C80,80 160,0 240,40 C280,60 300,30 320,40 L320,80 L0,80 Z" />
            </svg>
            <div className="relative flex items-center gap-3">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#1f1f1f] text-xl font-extrabold shrink-0 shadow-lg ring-2 ring-amber-300/30">
                {initials}
              </span>
              <div className="min-w-0 flex-1 text-left">
                <p className="text-base font-extrabold text-white leading-tight truncate">{displayName}</p>
                <p className="text-xs text-stone-400 font-mono mt-0.5 truncate">{username}</p>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold mt-1.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                  <BadgeCheck className="h-3 w-3" />
                  Active
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="text-white/50 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="px-4 pt-2 pb-1 max-h-[340px] overflow-y-auto [scrollbar-width:thin] text-left">
            <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500 mb-2 mt-2">Account Profile</p>
            <DetailRow icon={User} label="Login ID" value={username} copyKey="lid" {...rowProps} />
            <DetailRow icon={Briefcase} label="Role" value={user?.role || role} copyKey="role" {...rowProps} />
            <DetailRow icon={Building2} label="Department" value={department} copyKey="dept" {...rowProps} />
            <DetailRow icon={Mail} label="Email" value={email} copyKey="email" {...rowProps} />
            <DetailRow icon={Phone} label="Mobile" value={mobile} copyKey="mob" {...rowProps} />
          </div>

          <div className="p-3 border-t border-stone-100 dark:border-white/5 space-y-1.5">
            {onChangePassword && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onChangePassword();
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-700 dark:text-stone-200 hover:bg-orange-50 dark:hover:bg-orange-400/10 hover:text-orange-700 dark:hover:text-orange-300 transition-colors cursor-pointer text-left"
              >
                <KeyRound className="h-4 w-4 shrink-0" />
                Change Password
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onLogout?.();
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-400/10 transition-colors cursor-pointer text-left"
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
