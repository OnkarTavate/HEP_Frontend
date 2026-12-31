"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import {
  AlertTriangle, ArrowUpRight, Building2, Car, CheckCircle2, ChevronRight, ClipboardList, Clock,
  FileText, IdCard, RefreshCw, RotateCcw, ScanFace, Shield, ShieldBan, Sparkles,
  Timer, TrendingUp, Tv, UserCircle, Users, Wallet,
} from "lucide-react";
import InteractiveDots from "@/components/dashboard/InteractiveDots";
import { ApplicationsTrendChart, BlacklistByTypeCard } from "@/components/dashboard/TrafficInsights";

const AGENT_API = process.env.NEXT_PUBLIC_AGENT_API || "http://localhost:5001/api";
const ADMIN_API = process.env.NEXT_PUBLIC_ADMIN_API || "http://localhost:5005/api";
const BLACKLIST_HREF = "/cisf_dashboard/blacklist";
const REFRESH_MS = 5 * 60 * 1000;

const authHeaders = () => {
  const token = localStorage.getItem("accessToken")?.replace(/^["']|["']$/g, "");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const fmtNum = (v) => num(v).toLocaleString("en-IN");
const fmtMoney = (v) => "₹" + num(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const fmtDate = (d) => {
  const dt = new Date(d);
  return !d || Number.isNaN(dt.getTime())
    ? "—"
    : dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

/* Same midnight-aurora themes as the Traffic Manager / Traffic Approval dashboards. */
const THEME = {
  blue: { a: "bg-blue-600/60", b: "bg-sky-400/30", card: "from-[#0c4a6e] via-[#1d4ed8] to-[#3730a3]", icon: "text-sky-200", label: "text-sky-200/80", sub: "text-sky-200/70", bar: "from-sky-300 via-blue-300 to-indigo-300" },
  amber: { a: "bg-orange-500/55", b: "bg-amber-400/30", card: "from-[#92400e] via-[#c2410c] to-[#b91c1c]", icon: "text-amber-200", label: "text-amber-200/80", sub: "text-orange-200/70", bar: "from-amber-300 via-orange-300 to-red-300" },
  red: { a: "bg-red-600/55", b: "bg-orange-500/30", card: "from-[#7f1d1d] via-[#b91c1c] to-[#9f1239]", icon: "text-red-200", label: "text-red-200/80", sub: "text-red-200/70", bar: "from-red-300 via-rose-300 to-pink-300" },
  violet: { a: "bg-violet-600/55", b: "bg-fuchsia-500/30", card: "from-[#3b0764] via-[#6d28d9] to-[#4338ca]", icon: "text-violet-200", label: "text-violet-200/80", sub: "text-violet-200/70", bar: "from-violet-300 via-fuchsia-300 to-indigo-300" },
};

const BL_STATUS_TONE = {
  BLACKLISTED: "bg-rose-50 text-rose-700 border-rose-200",
  PENDING_BLACKLIST: "bg-amber-50 text-amber-700 border-amber-200",
  UNBLACKLIST_REQUESTED: "bg-blue-50 text-blue-700 border-blue-200",
  UNBLACKLISTED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-slate-100 text-slate-600 border-slate-200",
};
const ENTITY = {
  VEHICLE: { icon: Car, chip: "from-amber-400 to-orange-500 shadow-orange-500/30" },
  COMPANY: { icon: Building2, chip: "from-[#1e3a8a] to-[#0a1e4d] shadow-[#0a1e4d]/30" },
  DRIVER: { icon: IdCard, chip: "from-rose-500 to-pink-600 shadow-rose-500/30" },
  PERSON: { icon: UserCircle, chip: "from-rose-500 to-pink-600 shadow-rose-500/30" },
};

function SectionDivider({ label, icon: Icon }) {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3 pt-3 sm:pt-4 pb-2">
      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0a1e4d] text-white shrink-0">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <h2 className="min-w-0 text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-[0.12em] sm:tracking-[0.16em] leading-snug text-slate-500">
        {label}
      </h2>
      <div className="flex-1 min-w-4 h-px bg-slate-200" />
    </div>
  );
}

/* `value` null = the source could not be read: show a dash, never a false zero. */
function KpiCard({ title, value, icon: Icon, tone, chips, loading, href }) {
  const t = THEME[tone];
  const display = value == null ? "—" : fmtNum(value);
  const Wrapper = href ? Link : "div";
  return (
    <Wrapper {...(href ? { href } : {})} className={`group relative isolate overflow-hidden rounded-2xl bg-[#070f2b] p-4 sm:p-5 text-white shadow-xl ring-1 ring-inset ring-white/15 min-h-[150px] sm:min-h-[160px] flex flex-col justify-between transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${href ? "hover:-translate-y-1.5 hover:shadow-2xl" : ""}`}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent" />
      <div className={`pointer-events-none absolute -left-12 -top-16 -z-10 h-48 w-48 rounded-full ${t.a} blur-3xl`} />
      <div className={`pointer-events-none absolute -right-10 -bottom-14 -z-10 h-40 w-40 rounded-full ${t.b} blur-3xl`} />
      <InteractiveDots spacing={16} influence={100} strength={30} />
      <div className="pointer-events-none absolute right-3 bottom-3 opacity-[0.08] group-hover:opacity-[0.13] transition-opacity duration-300">
        <Icon className="h-20 w-20 text-white" strokeWidth={1.2} />
      </div>
      <div className="relative flex items-center gap-2 min-w-0">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20 shadow-inner shrink-0">
          <Icon className={`h-4 w-4 ${t.icon}`} strokeWidth={2.2} />
        </span>
        <span className={`text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider sm:tracking-widest ${t.label} leading-tight line-clamp-2`}>{title}</span>
        {href && <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-white/60 group-hover:text-white" />}
      </div>
      <div className="relative mt-3">
        {loading ? (
          <div className="h-9 w-20 rounded-lg bg-white/20 animate-pulse" />
        ) : (
          <p className={`${display.length > 6 ? "text-[28px] sm:text-[32px]" : "text-[32px] sm:text-4xl"} font-black tracking-tight leading-none tabular-nums drop-shadow-md`}>{display}</p>
        )}
      </div>
      <div className="relative mt-3">
        {!loading && value != null ? (
          <div className="flex flex-wrap gap-1.5">
            {chips.map(({ icon: C, value: v, label }) => (
              <span key={label} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/90 ring-1 ring-inset ring-white/15 backdrop-blur">
                <C className={`h-3 w-3 ${t.icon}`} strokeWidth={2.4} />
                {fmtNum(v)} {label}
              </span>
            ))}
          </div>
        ) : (
          <div className="h-[18px]" />
        )}
        <div className="mt-2.5 h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <div className={`h-full w-full rounded-full bg-gradient-to-r ${t.bar}`} />
        </div>
      </div>
    </Wrapper>
  );
}

function Panel({ title, subtitle, icon: Icon, tone, children, action, actionHref }) {
  const t = THEME[tone];
  return (
    <section className={`relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-14px_rgba(15,23,42,0.14)] flex flex-col`}>
      <div className="relative isolate flex items-center gap-3 overflow-hidden bg-[#070f2b] px-4 py-3.5 sm:px-5 sm:py-4">
        <span aria-hidden className={`pointer-events-none absolute -left-10 -top-16 -z-10 h-40 w-56 rounded-full ${t.a} blur-3xl`} />
        <span aria-hidden className={`pointer-events-none absolute -right-10 -bottom-16 -z-10 h-36 w-48 rounded-full ${t.b} blur-3xl`} />
        <InteractiveDots spacing={16} influence={90} strength={26} />
        <span className={`absolute inset-x-0 bottom-0 h-px bg-gradient-to-r ${t.bar} opacity-60`} />
        <span className={`relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${t.card} text-white shadow-lg ring-1 ring-inset ring-white/20 shrink-0`}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
        </span>
        <div className="relative min-w-0">
          <h3 className="text-[13.5px] sm:text-sm font-extrabold text-white leading-tight">{title}</h3>
          <p className="text-[11px] text-white/60 font-medium leading-snug mt-0.5">{subtitle}</p>
        </div>
        {action && (
          <Link href={actionHref} className="relative ml-auto flex items-center gap-0.5 shrink-0 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-md shadow-orange-500/30 ring-1 ring-inset ring-white/25 transition-transform hover:-translate-y-0.5">
            {action}
            <ChevronRight className="h-3 w-3" />
          </Link>
        )}
      </div>
      <div className="px-3.5 pt-3.5 pb-4 sm:px-5 sm:pt-4 sm:pb-5 flex-1 min-w-0">{children}</div>
    </section>
  );
}

function MiniStat({ label, value, sub, tone, icon: Icon, loading }) {
  const t = THEME[tone];
  return (
    <div className="relative min-w-0 isolate overflow-hidden rounded-xl bg-[#070f2b] px-3 py-2.5 sm:px-3.5 sm:py-3 text-white shadow-lg ring-1 ring-inset ring-white/15">
      <div className={`pointer-events-none absolute -left-8 -top-10 -z-10 h-28 w-28 rounded-full ${t.a} blur-2xl`} />
      <div className={`pointer-events-none absolute -right-8 -bottom-10 -z-10 h-24 w-24 rounded-full ${t.b} blur-2xl`} />
      <InteractiveDots spacing={13} size={0.9} influence={70} strength={18} glow={false} />
      <div className="flex items-start justify-between gap-1.5">
        <p className={`min-w-0 text-[10px] font-bold uppercase tracking-wide sm:tracking-wider ${t.label} leading-tight`}>{label}</p>
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20 shadow-inner shrink-0">
          <Icon className={`h-3.5 w-3.5 ${t.icon}`} strokeWidth={2.2} />
        </span>
      </div>
      {loading ? (
        <div className="h-6 w-16 mt-2 rounded bg-white/20 animate-pulse" />
      ) : (
        <p className="text-lg sm:text-xl font-black mt-1.5 leading-none tracking-tight tabular-nums break-all">{value}</p>
      )}
      <p className={`text-[10px] ${t.sub} font-semibold mt-1 leading-tight`}>{sub}</p>
    </div>
  );
}

function WatchlistRow({ entry: e }) {
  const { icon: Icon, chip } = ENTITY[e.entity_type] || ENTITY.PERSON;
  return (
    <li className="flex items-center gap-2.5 sm:gap-3 rounded-xl sm:rounded-2xl bg-slate-50/80 px-2.5 py-2 sm:px-3 sm:py-2.5 ring-1 ring-slate-100">
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-white shadow-md shrink-0 bg-gradient-to-br ${chip}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-extrabold text-slate-700 font-mono uppercase truncate">{e.identifier}</p>
        {e.entity_name && e.entity_name !== e.identifier && (
          <p className="text-[10px] text-slate-500 truncate">{e.entity_name}</p>
        )}
      </div>
      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-500 ring-1 ring-slate-200 shrink-0 hidden @[380px]:block">
        {e.entity_type}
      </span>
      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border shrink-0 ${BL_STATUS_TONE[e.status] || BL_STATUS_TONE.REJECTED}`}>
        {String(e.status || "").replace(/_/g, " ")}
      </span>
      <span className="text-[10px] font-semibold text-slate-500 shrink-0 hidden @[460px]:block">{fmtDate(e.createdAt)}</span>
    </li>
  );
}

/* CISF is not on the /api/reports allow-list (authorizeReports.js), so this page uses only the
   stats endpoints that accept any signed-in user. */
const SOURCES = [
  { key: "passes", name: "Passes", url: `${AGENT_API}/pass-request/dashboard-stats`, pick: (d) => d },
  { key: "overstay", name: "Overstay", url: `${ADMIN_API}/overstay/stats`, pick: (d) => d.data },
  { key: "blacklist", name: "Blacklist", url: `${ADMIN_API}/blacklist/stats`, pick: (d) => d.data },
  { key: "watchlist", name: "Watchlist", url: `${ADMIN_API}/blacklist/list`, params: { limit: 6, page: 1 }, pick: (d) => d.data },
];

export default function CisfDashboard() {
  const [data, setData] = useState({});
  const [failed, setFailed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState(null);

  const fetchAll = useCallback(async () => {
    const headers = authHeaders();
    const results = await Promise.allSettled(
      SOURCES.map(({ url, params, pick }) => axios.get(url, { headers, params }).then((r) => pick(r.data))),
    );
    // A source that fails keeps its last good figures; the banner says which ones are stale.
    setData((prev) => {
      const next = { ...prev };
      results.forEach((r, i) => { if (r.status === "fulfilled") next[SOURCES[i].key] = r.value; });
      return next;
    });
    setFailed(SOURCES.filter((_, i) => results[i].status === "rejected").map((s) => s.name));
    if (results.some((r) => r.status === "fulfilled")) setLastSynced(new Date());
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    const first = setTimeout(fetchAll, 0);
    const id = setInterval(fetchAll, REFRESH_MS);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [fetchAll]);

  const { passes, overstay, blacklist, watchlist } = data;
  const detect = overstay?.detect;
  const show = (source, value) => (source ? value : "—");

  return (
    <div className="relative space-y-4 sm:space-y-5 font-sans text-slate-800 p-3 pb-8 sm:p-5 lg:p-6 bg-slate-50 min-h-screen">
      {/* HEADER STRIP */}
      <div className="relative isolate overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0a1e4d] via-[#12275f] to-[#1b1856] ring-1 ring-inset ring-white/15 px-4 py-4 sm:px-6 sm:py-5 text-white shadow-[0_12px_32px_-10px_rgba(10,30,77,0.65)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />
        <InteractiveDots spacing={18} influence={120} strength={32} />
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-orange-500/20 blur-3xl" />
        <div className="pointer-events-none absolute left-1/3 -bottom-10 h-36 w-36 rounded-full bg-blue-500/15 blur-2xl" />
        <div className="relative flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 shadow-lg shadow-orange-500/30 ring-1 ring-white/30 shrink-0">
              <Shield className="h-6 w-6" strokeWidth={2.4} />
            </span>
            <div className="min-w-0">
              <span className="text-[10px] font-bold text-blue-200/70 hidden sm:inline">Chennai Port Authority · Central Industrial Security Force</span>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-tight mt-0.5">CISF DASHBOARD</h1>
            </div>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link href={BLACKLIST_HREF} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 px-3.5 py-2 text-xs font-bold text-white transition-all hover:from-red-400 hover:to-rose-500 ring-1 ring-inset ring-white/20 shadow-lg shadow-red-500/30">
              <ShieldBan className="h-3.5 w-3.5" />
              Blacklisting
            </Link>
            {[
              { href: "/cisf_gate", label: "Gate Console", icon: ScanFace },
              { href: "/cisf_gate_tv", label: "TV Display", icon: Tv },
            ].map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} target="_blank" rel="noopener noreferrer" className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-bold text-white transition-all ring-1 ring-inset ring-white/15 shadow-sm">
                <Icon className="h-3.5 w-3.5 text-orange-300" />
                {label}
                <ArrowUpRight className="h-3 w-3 text-white/60" />
              </Link>
            ))}
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 ring-1 ring-inset ring-white/15">
              <button
                onClick={() => { setRefreshing(true); fetchAll(); }}
                disabled={loading || refreshing}
                aria-label="Refresh dashboard data"
                className="text-white/80 hover:text-white hover:scale-110 active:scale-95 transition-all disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading || refreshing ? "animate-spin text-orange-300" : ""}`} />
              </button>
              <div className="leading-tight">
                <span className="text-[10px] font-bold uppercase tracking-widest text-blue-200/70 block">Last Synced</span>
                <span className="text-[11px] font-bold">
                  {lastSynced
                    ? lastSynced.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
                    : loading ? "Syncing..." : "Not synced"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {failed.length > 0 && (
        <div role="alert" className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          Could not load: {failed.join(", ")}. These figures may be missing or out of date.
        </div>
      )}

      {/* OVERVIEW */}
      <div>
        <SectionDivider label="Security Overview" icon={Sparkles} />
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 xl:grid-cols-4 gap-3">
          <KpiCard
            title="Active Blacklist Entries" tone="red" icon={ShieldBan} loading={loading} href={BLACKLIST_HREF}
            value={blacklist && num(blacklist.active_blacklisted)}
            chips={[
              { icon: Clock, value: blacklist?.pending_blacklist, label: "Pending" },
              { icon: RotateCcw, value: blacklist?.pending_unblacklist, label: "Removal requests" },
            ]}
          />
          <KpiCard
            title="Overstays Detected" tone="amber" icon={Timer} loading={loading}
            value={detect && num(detect.total)}
            chips={[
              { icon: Users, value: detect?.persons, label: "Persons" },
              { icon: Car, value: detect?.vehicles, label: "Vehicles" },
            ]}
          />
          <KpiCard
            title="Pass Requests Pending" tone="violet" icon={Clock} loading={loading}
            value={passes && num(passes.pass?.pending)}
            chips={[
              { icon: Users, value: passes?.entities?.pendingPersons, label: "Persons" },
              { icon: Car, value: passes?.entities?.pendingVehicles, label: "Vehicles" },
            ]}
          />
          <KpiCard
            title="Pass Requests Approved" tone="blue" icon={CheckCircle2} loading={loading}
            value={passes && num(passes.pass?.processed)}
            chips={[
              { icon: Users, value: passes?.entities?.processedPersons, label: "Persons" },
              { icon: Car, value: passes?.entities?.processedVehicles, label: "Vehicles" },
            ]}
          />
        </div>
      </div>

      {/* PASS ACTIVITY + BLACKLIST */}
      <div>
        <SectionDivider label="Pass Activity & Restrictions" icon={TrendingUp} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 min-w-0">
            <ApplicationsTrendChart data={passes?.dailyTrend} loading={loading} subtitle="By current status" />
          </div>
          <BlacklistByTypeCard
            byType={blacklist?.by_type}
            active={blacklist?.active_blacklisted}
            pending={blacklist?.pending_blacklist}
            loading={loading || !blacklist}
            manageHref={BLACKLIST_HREF}
          />
        </div>
      </div>

      {/* WATCHLIST + OVERSTAY */}
      <div>
        <SectionDivider label="Watchlist & Compliance" icon={ShieldBan} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Panel title="Recent Blacklist Activity" subtitle="Latest records" icon={ClipboardList} tone="red" action="View All" actionHref={BLACKLIST_HREF}>
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map((i) => <div key={i} className="h-12 rounded-xl bg-slate-100 animate-pulse" />)}
              </div>
            ) : watchlist?.length ? (
              <ul className="@container space-y-2">
                {watchlist.map((e) => <WatchlistRow key={e.id} entry={e} />)}
              </ul>
            ) : (
              <p className="rounded-2xl bg-slate-50 px-3 py-8 text-center text-xs font-semibold text-slate-500 ring-1 ring-slate-100">
                {watchlist ? "No blacklist records" : "Blacklist records are unavailable"}
              </p>
            )}
          </Panel>

          <Panel title="Overstay Monitoring" subtitle="Approved passes past their validity date" icon={Timer} tone="amber">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <MiniStat label="Persons" sub="expired passes" tone="amber" icon={Users} loading={loading} value={show(detect, fmtNum(detect?.persons))} />
              <MiniStat label="Vehicles" sub="expired passes" tone="amber" icon={Car} loading={loading} value={show(detect, fmtNum(detect?.vehicles))} />
              <MiniStat label="Longest overstay" sub="since pass expiry" tone="red" icon={Clock} loading={loading} value={show(detect, `${fmtNum(detect?.maxDays)} days`)} />
              <MiniStat label="Charges outstanding" sub="levied, not yet paid" tone="violet" icon={Wallet} loading={loading} value={show(overstay, fmtMoney(overstay?.charges?.totalPending))} />
              <MiniStat label="Cases pending" sub="awaiting payment" tone="blue" icon={FileText} loading={loading} value={show(overstay, fmtNum(overstay?.charges?.pending))} />
              <MiniStat label="Appeals" sub="exception requests" tone="blue" icon={RotateCcw} loading={loading} value={show(overstay, fmtNum(overstay?.appeals?.total))} />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
