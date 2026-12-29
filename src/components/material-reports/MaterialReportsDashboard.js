"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  BarChart3,
  Search,
  Filter,
  Calendar,
  Download,
  RefreshCw,
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  Package,
  Recycle,
  Flame,
  ArrowUpDown,
  LogIn,
  LogOut,
  Building2,
  Eye,
  X,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Layers,
  Boxes,
  History,
  Truck,
  User,
  MapPin,
  Check,
  ChevronRight,
  Info,
} from "lucide-react";
import PaginationBar from "@/components/ui/PaginationBar";
import MaterialMovementHistoryModal from "@/components/material-pass/MaterialMovementHistoryModal";

const AGENT_API =
  process.env.NEXT_PUBLIC_AGENT_API || "http://localhost:5001/api";
const ADMIN_API =
  process.env.NEXT_PUBLIC_ADMIN_API || "http://localhost:5005/api";

function formatDateTime(dateStr) {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return dateStr;
  }
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default function MaterialReportsDashboard({ portalType = "admin" }) {
  // Current user info
  const [currentUser, setCurrentUser] = useState(null);

  // Active top-level tab: "passes" | "movements"
  const [activeTab, setActiveTab] = useState("passes");

  // Global Scope Filters
  const [sourceFilter, setSourceFilter] = useState("ALL"); // "ALL" | "REGISTERED" | "VENDOR_LINK"
  const [departmentId, setDepartmentId] = useState("ALL");
  const [datePreset, setDatePreset] = useState("ALL"); // "ALL" | "TODAY" | "WEEK" | "MONTH" | "CUSTOM"
  const [customDateFrom, setCustomDateFrom] = useState("");
  const [customDateTo, setCustomDateTo] = useState("");

  // Master options
  const [departments, setDepartments] = useState([]);
  const [gates, setGates] = useState([]);

  // KPIs state
  const [kpiData, setKpiData] = useState({
    totalPasses: 0,
    registeredPasses: 0,
    vendorLinkPasses: 0,
    activePasses: 0,
    expiredPasses: 0,
    extendedPasses: 0,
    totalMovements: 0,
    inwardMovements: 0,
    outwardMovements: 0,
    hazardousMovements: 0,
    materialsInsidePort: 0,
  });
  const [kpisLoading, setKpisLoading] = useState(false);

  // Table 1: Material Passes State
  const [passes, setPasses] = useState([]);
  const [passesLoading, setPassesLoading] = useState(false);
  const [passStatusFilter, setPassStatusFilter] = useState("ALL"); // "ALL" | "ACTIVE" | "EXPIRED" | "EXTENDED"
  const [passMatTypeFilter, setPassMatTypeFilter] = useState("ALL"); // "ALL" | "RETURNABLE" | "NON_RETURNABLE" | "BOTH"
  const [passSearch, setPassSearch] = useState("");
  const [passPage, setPassPage] = useState(1);
  const [passPageSize, setPassPageSize] = useState(20);
  const [passPagination, setPassPagination] = useState({
    totalRecords: 0,
    totalPages: 1,
    currentPage: 1,
  });

  // Table 2: Material Movement State
  const [movements, setMovements] = useState([]);
  const [movementsLoading, setMovementsLoading] = useState(false);
  const [movSearch, setMovSearch] = useState(""); // Material Name search
  const [movRefNo, setMovRefNo] = useState("");
  const [movCompany, setMovCompany] = useState("");
  const [movDirection, setMovDirection] = useState("ALL"); // "ALL" | "IN" | "OUT"
  const [movMatType, setMovMatType] = useState("ALL"); // "ALL" | "RETURNABLE" | "NON_RETURNABLE"
  const [movHazardous, setMovHazardous] = useState("ALL"); // "ALL" | "HAZARDOUS" | "NON_HAZARDOUS"
  const [movTimeRange, setMovTimeRange] = useState("ALL"); // "ALL" | "TODAY" | "WEEK" | "MONTH" | "CUSTOM"
  const [movDateFrom, setMovDateFrom] = useState("");
  const [movDateTo, setMovDateTo] = useState("");
  const [movGateId, setMovGateId] = useState("ALL");
  const [movPage, setMovPage] = useState(1);
  const [movPageSize, setMovPageSize] = useState(20);
  const [movPagination, setMovPagination] = useState({
    totalRecords: 0,
    totalPages: 1,
    currentPage: 1,
  });

  // Modals
  const [selectedPassForItems, setSelectedPassForItems] = useState(null);
  const [selectedPassForHistory, setSelectedPassForHistory] = useState(null);

  // Read auth token
  const getAuthToken = useCallback(() => {
    if (typeof window === "undefined") return null;
    let t = localStorage.getItem("accessToken") || localStorage.getItem("token");
    if (t) t = t.replace(/^["']|["']$/g, "");
    return t;
  }, []);

  // Check current user on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("user");
      if (stored) {
        try {
          const u = JSON.parse(stored);
          setCurrentUser(u);
        } catch {
          // ignore
        }
      }
    }
  }, []);

  const roleNorm = String(currentUser?.role || "").toLowerCase().trim();
  const deptIdNum = Number(currentUser?.departmentId);
  const isBroadOfficer =
    roleNorm === "atm" ||
    roleNorm.includes("traffic manager") ||
    roleNorm.includes("admin") ||
    roleNorm.includes("safety") ||
    roleNorm.includes("conservator") ||
    roleNorm.includes("cisf") ||
    deptIdNum === 1 ||
    deptIdNum === 7;

  // Load active gates & departments
  useEffect(() => {
    const token = getAuthToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    // 1. Gates
    axios
      .get(`${AGENT_API}/material-pass/gates`, { headers })
      .catch(() => axios.get(`${AGENT_API}/material-pass/activeGates`, { headers }))
      .then((res) => {
        if (res.data?.success && Array.isArray(res.data.data)) {
          setGates(res.data.data);
        }
      })
      .catch((err) => console.error("Error loading active gates:", err));

    // 2. Locations / Departments
    axios
      .get(`${AGENT_API}/material-pass/locations`, { headers })
      .then((res) => {
        // Can also extract department metadata
      })
      .catch(() => {});
  }, [getAuthToken]);

  // Compute effective dates from global preset
  const effectiveGlobalDates = useMemo(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const todayStr = `${yyyy}-${mm}-${dd}`;

    if (datePreset === "TODAY") {
      return { dateFrom: todayStr, dateTo: todayStr };
    }
    if (datePreset === "WEEK") {
      const past7 = new Date();
      past7.setDate(past7.getDate() - 7);
      const p7Str = past7.toISOString().split("T")[0];
      return { dateFrom: p7Str, dateTo: todayStr };
    }
    if (datePreset === "MONTH") {
      const past30 = new Date();
      past30.setDate(past30.getDate() - 30);
      const p30Str = past30.toISOString().split("T")[0];
      return { dateFrom: p30Str, dateTo: todayStr };
    }
    if (datePreset === "CUSTOM") {
      return { dateFrom: customDateFrom || null, dateTo: customDateTo || null };
    }
    return { dateFrom: null, dateTo: null };
  }, [datePreset, customDateFrom, customDateTo]);

  // 1. Fetch KPIs
  const fetchKPIs = useCallback(async () => {
    setKpisLoading(true);
    try {
      const token = getAuthToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = {
        source: sourceFilter,
        departmentId: departmentId !== "ALL" ? departmentId : undefined,
        dateFrom: effectiveGlobalDates.dateFrom || undefined,
        dateTo: effectiveGlobalDates.dateTo || undefined,
      };

      const res = await axios.get(`${AGENT_API}/material-pass/reports/kpis`, {
        headers,
        params,
      });

      if (res.data?.success && res.data.data) {
        setKpiData(res.data.data);
      }
    } catch (error) {
      console.error("Failed to fetch material reports KPIs:", error);
    } finally {
      setKpisLoading(false);
    }
  }, [getAuthToken, sourceFilter, departmentId, effectiveGlobalDates]);

  // 2. Fetch Material Passes
  const fetchPasses = useCallback(async () => {
    setPassesLoading(true);
    try {
      const token = getAuthToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const params = {
        page: passPage,
        limit: passPageSize,
        search: passSearch || undefined,
        statusFilter: passStatusFilter !== "ALL" ? passStatusFilter : undefined,
        source: sourceFilter,
        materialType: passMatTypeFilter !== "ALL" ? passMatTypeFilter : undefined,
        departmentId: departmentId !== "ALL" ? departmentId : undefined,
        dateFrom: effectiveGlobalDates.dateFrom || undefined,
        dateTo: effectiveGlobalDates.dateTo || undefined,
      };

      const res = await axios.get(`${AGENT_API}/material-pass/reports/passes`, {
        headers,
        params,
      });

      if (res.data?.success) {
        setPasses(res.data.data || []);
        if (res.data.pagination) {
          setPassPagination(res.data.pagination);
        }
      }
    } catch (error) {
      console.error("Failed to fetch material passes for report:", error);
      toast.error("Failed to load material passes.");
    } finally {
      setPassesLoading(false);
    }
  }, [
    getAuthToken,
    passPage,
    passPageSize,
    passSearch,
    passStatusFilter,
    sourceFilter,
    passMatTypeFilter,
    departmentId,
    effectiveGlobalDates,
  ]);

  // 3. Fetch Material Movements
  const fetchMovements = useCallback(async () => {
    setMovementsLoading(true);
    try {
      const token = getAuthToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      // If exit filter applied, non-returnables must be excluded automatically!
      const effectiveMatType =
        movDirection === "OUT" && movMatType === "NON_RETURNABLE"
          ? "RETURNABLE"
          : movMatType;

      const params = {
        page: movPage,
        limit: movPageSize,
        search: movSearch || undefined,
        refNo: movRefNo || undefined,
        company: movCompany || undefined,
        source: sourceFilter,
        movement: movDirection !== "ALL" ? movDirection : undefined,
        materialType: effectiveMatType !== "ALL" ? effectiveMatType : undefined,
        hazardous: movHazardous !== "ALL" ? movHazardous : undefined,
        timeRange: movTimeRange !== "ALL" ? movTimeRange : undefined,
        dateFrom: movTimeRange === "CUSTOM" ? movDateFrom || undefined : undefined,
        dateTo: movTimeRange === "CUSTOM" ? movDateTo || undefined : undefined,
        gateId: movGateId !== "ALL" ? movGateId : undefined,
        departmentId: departmentId !== "ALL" ? departmentId : undefined,
      };

      const res = await axios.get(
        `${AGENT_API}/material-pass/reports/movements`,
        {
          headers,
          params,
        }
      );

      if (res.data?.success) {
        setMovements(res.data.data || []);
        if (res.data.pagination) {
          setMovPagination(res.data.pagination);
        }
      }
    } catch (error) {
      console.error("Failed to fetch material movements for report:", error);
      toast.error("Failed to load material movements.");
    } finally {
      setMovementsLoading(false);
    }
  }, [
    getAuthToken,
    movPage,
    movPageSize,
    movSearch,
    movRefNo,
    movCompany,
    sourceFilter,
    movDirection,
    movMatType,
    movHazardous,
    movTimeRange,
    movDateFrom,
    movDateTo,
    movGateId,
    departmentId,
  ]);

  // Refresh data triggers
  useEffect(() => {
    fetchKPIs();
  }, [fetchKPIs]);

  useEffect(() => {
    if (activeTab === "passes") {
      fetchPasses();
    }
  }, [activeTab, fetchPasses]);

  useEffect(() => {
    if (activeTab === "movements") {
      fetchMovements();
    }
  }, [activeTab, fetchMovements]);

  // Reset page on filter changes
  useEffect(() => {
    setPassPage(1);
  }, [passStatusFilter, passMatTypeFilter, passSearch, sourceFilter, departmentId, datePreset]);

  useEffect(() => {
    setMovPage(1);
  }, [
    movSearch,
    movRefNo,
    movCompany,
    movDirection,
    movMatType,
    movHazardous,
    movTimeRange,
    movDateFrom,
    movDateTo,
    movGateId,
    sourceFilter,
    departmentId,
  ]);

  // Handle Refresh All
  const handleRefreshAll = () => {
    fetchKPIs();
    if (activeTab === "passes") {
      fetchPasses();
    } else {
      fetchMovements();
    }
    toast.info("Refreshed Material Reports data.");
  };

  // CSV Export
  const handleExportCSV = () => {
    if (activeTab === "passes") {
      if (!passes.length) {
        toast.warning("No pass records to export.");
        return;
      }
      const headers = [
        "Reference No",
        "Source",
        "Company Name",
        "Pass Type",
        "Valid From",
        "Valid To / Expiry",
        "Status",
        "Approval Status",
        "Total Items",
        "Returnable Items",
        "Non-Returnable Items",
        "Hazardous Items",
        "Created At",
      ];
      const csvRows = [headers.join(",")];
      passes.forEach((p) => {
        csvRows.push(
          [
            `"${p.referenceNo || ""}"`,
            `"${p.sourceLabel || p.originType || ""}"`,
            `"${(p.companyName || "").replace(/"/g, '""')}"`,
            `"${p.passType || ""}"`,
            `"${formatDate(p.validFrom)}"`,
            `"${formatDate(p.validTo)}"`,
            `"${p.validityStatus || ""}"`,
            `"${p.approvalStatus || ""}"`,
            p.totalItems || 0,
            p.returnableCount || 0,
            p.nonReturnableCount || 0,
            p.hazardousCount || 0,
            `"${formatDateTime(p.createdAt)}"`,
          ].join(",")
        );
      });
      const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Material_Passes_Report_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Exported Material Passes CSV.");
    } else {
      if (!movements.length) {
        toast.warning("No movement records to export.");
        return;
      }
      const headers = [
        "Date & Time",
        "Movement",
        "Reference No",
        "Source",
        "Company Name",
        "Gate",
        "Material Name",
        "Material Type",
        "Hazardous",
        "Quantity",
        "Unit",
        "Allowed By Officer",
      ];
      const csvRows = [headers.join(",")];
      movements.forEach((m) => {
        const qtyDisplay = m.isUnspecified ? "Unspecified qty" : m.qty;
        csvRows.push(
          [
            `"${formatDateTime(m.dateTime || m.createdAt)}"`,
            `"${m.movement === "IN" ? "ENTRY (IN)" : "EXIT (OUT)"}"`,
            `"${m.referenceNo || ""}"`,
            `"${m.sourceLabel || m.originType || ""}"`,
            `"${(m.companyName || "").replace(/"/g, '""')}"`,
            `"${m.gateName || m.gateCode || ""}"`,
            `"${(m.materialName || "").replace(/"/g, '""')}"`,
            `"${m.materialType || ""}"`,
            `"${m.isHazardous ? "Yes" : "No"}"`,
            `"${qtyDisplay}"`,
            `"${m.isUnspecified ? "NA" : m.unit || ""}"`,
            `"${(m.officerName || "").replace(/"/g, '""')}"`,
          ].join(",")
        );
      });
      const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Material_Movements_Report_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Exported Material Movements CSV.");
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner & Control Bar */}
      <div className="bg-gradient-to-r from-[#0a1e4d] via-[#102d6b] to-[#1c3f8f] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-blue-900/40">
        <div className="absolute right-0 top-0 -mt-10 -mr-10 w-72 h-72 rounded-full bg-blue-400/10 blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 bottom-0 -mb-10 w-48 h-48 rounded-full bg-orange-500/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30">
                Port Operations Analytics
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
              <BarChart3 className="h-7 w-7 text-orange-400" />
              Material Reports & Analytics
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-blue-100/80 max-w-2xl leading-relaxed">
              Consolidated view of active, expired, and extended material passes along with item-level inward & outward movement logs across all authorized port gates.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={kpisLoading || passesLoading || movementsLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 shadow-xs backdrop-blur-sm transition-all cursor-pointer disabled:opacity-50"
              title="Refresh Reports"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  kpisLoading || passesLoading || movementsLoading
                    ? "animate-spin"
                    : ""
                }`}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-orange-500 hover:bg-orange-600 text-white shadow-md shadow-orange-600/30 transition-all cursor-pointer"
              title="Export Current Table to CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Global Filter Toolbar: Source, Department, Date Range */}
        <div className="relative z-10 mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs">
          {/* Source Filter: Registered Users vs Vendor Links */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-blue-200 font-bold uppercase tracking-wider text-[11px]">
              Source:
            </span>
            <div className="inline-flex items-center bg-black/20 p-1 rounded-xl border border-white/15 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => setSourceFilter("ALL")}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  sourceFilter === "ALL"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-blue-100 hover:text-white hover:bg-white/10"
                }`}
              >
                All Sources
              </button>
              <button
                type="button"
                onClick={() => setSourceFilter("REGISTERED")}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  sourceFilter === "REGISTERED"
                    ? "bg-blue-500 text-white shadow-sm"
                    : "text-blue-100 hover:text-white hover:bg-white/10"
                }`}
              >
                Registered Users
              </button>
              <button
                type="button"
                onClick={() => setSourceFilter("VENDOR_LINK")}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  sourceFilter === "VENDOR_LINK"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-blue-100 hover:text-white hover:bg-white/10"
                }`}
              >
                Vendor Links
              </button>
            </div>
          </div>

          {/* Department Filter (if officer has broad access) */}
          <div className="flex items-center gap-2 flex-wrap">
            {isBroadOfficer && (
              <div className="flex items-center gap-1.5 bg-black/20 px-3 py-1.5 rounded-xl border border-white/15">
                <Building2 className="h-3.5 w-3.5 text-orange-400" />
                <span className="text-blue-200 font-medium">Dept:</span>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="bg-transparent text-white font-bold outline-none cursor-pointer text-xs"
                >
                  <option value="ALL" className="text-slate-900">
                    All Departments
                  </option>
                  <option value="3" className="text-slate-900">
                    Civil Engineering
                  </option>
                  <option value="4" className="text-slate-900">
                    Mechanical Engineering
                  </option>
                  <option value="5" className="text-slate-900">
                    Electrical Department
                  </option>
                  <option value="6" className="text-slate-900">
                    General Administration
                  </option>
                  <option value="7" className="text-slate-900">
                    Marine Department
                  </option>
                  <option value="8" className="text-slate-900">
                    Finance Department
                  </option>
                  <option value="9" className="text-slate-900">
                    Traffic Department
                  </option>
                </select>
              </div>
            )}

            {/* Date Preset */}
            <div className="flex items-center gap-1.5 bg-black/20 px-3 py-1.5 rounded-xl border border-white/15">
              <Calendar className="h-3.5 w-3.5 text-blue-300" />
              <select
                value={datePreset}
                onChange={(e) => setDatePreset(e.target.value)}
                className="bg-transparent text-white font-bold outline-none cursor-pointer text-xs"
              >
                <option value="ALL" className="text-slate-900">
                  All Time
                </option>
                <option value="TODAY" className="text-slate-900">
                  Today
                </option>
                <option value="WEEK" className="text-slate-900">
                  Last 7 Days
                </option>
                <option value="MONTH" className="text-slate-900">
                  Last 30 Days
                </option>
                <option value="CUSTOM" className="text-slate-900">
                  Custom Dates
                </option>
              </select>
            </div>

            {datePreset === "CUSTOM" && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={customDateFrom}
                  onChange={(e) => setCustomDateFrom(e.target.value)}
                  className="bg-black/30 border border-white/20 rounded-lg px-2 py-1 text-white text-xs outline-none"
                />
                <span className="text-blue-300">to</span>
                <input
                  type="date"
                  value={customDateTo}
                  onChange={(e) => setCustomDateTo(e.target.value)}
                  className="bg-black/30 border border-white/20 rounded-lg px-2 py-1 text-white text-xs outline-none"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 8 KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3.5">
        {/* KPI 1: Total Material Passes */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Passes
            </span>
            <div className="h-8 w-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {kpiData.totalPasses}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              passes
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Reg: <strong className="text-blue-700">{kpiData.registeredPasses}</strong></span>
            <span>Link: <strong className="text-purple-700">{kpiData.vendorLinkPasses}</strong></span>
          </div>
        </div>

        {/* KPI 2: Active Passes */}
        <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Active Passes
            </span>
            <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700">
              {kpiData.activePasses}
            </span>
            <span className="text-[11px] font-semibold text-emerald-600">
              currently valid
            </span>
          </div>
          <p className="mt-2 pt-2 border-t border-emerald-100 text-[11px] text-slate-500">
            Authorized for gate movement
          </p>
        </div>

        {/* KPI 3: Expired Passes */}
        <div className="bg-white rounded-2xl p-4 border border-rose-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">
              Expired Passes
            </span>
            <div className="h-8 w-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-700">
              {kpiData.expiredPasses}
            </span>
            <span className="text-[11px] font-semibold text-rose-600">
              lapsed
            </span>
          </div>
          <p className="mt-2 pt-2 border-t border-rose-100 text-[11px] text-slate-500">
            Validity window closed
          </p>
        </div>

        {/* KPI 4: Extended Passes */}
        <div className="bg-white rounded-2xl p-4 border border-purple-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-800 uppercase tracking-wider">
              Extended Passes
            </span>
            <div className="h-8 w-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-200">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-purple-700">
              {kpiData.extendedPasses}
            </span>
            <span className="text-[11px] font-semibold text-purple-600">
              extended / revised
            </span>
          </div>
          <p className="mt-2 pt-2 border-t border-purple-100 text-[11px] text-slate-500">
            Revisions or renewed dates
          </p>
        </div>

        {/* KPI 5: Total Movements */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Gate Movements
            </span>
            <div className="h-8 w-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center border border-slate-200">
              <History className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {kpiData.totalMovements}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              transactions
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Inward: <strong className="text-emerald-700">{kpiData.inwardMovements}</strong></span>
            <span>Outward: <strong className="text-blue-700">{kpiData.outwardMovements}</strong></span>
          </div>
        </div>

        {/* KPI 6: Materials Inside Port */}
        <div className="bg-white rounded-2xl p-4 border border-amber-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Inside Port Items
            </span>
            <div className="h-8 w-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
              <Boxes className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-700">
              {kpiData.materialsInsidePort}
            </span>
            <span className="text-[11px] font-semibold text-amber-600">
              items active
            </span>
          </div>
          <p className="mt-2 pt-2 border-t border-amber-100 text-[11px] text-slate-500">
            Currently present in port premises
          </p>
        </div>

        {/* KPI 7: Inward Entries */}
        <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Inward Entries (IN)
            </span>
            <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <LogIn className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700">
              {kpiData.inwardMovements}
            </span>
            <span className="text-[11px] font-semibold text-emerald-600">
              gate entries
            </span>
          </div>
          <p className="mt-2 pt-2 border-t border-emerald-100 text-[11px] text-slate-500">
            Materials permitted into port
          </p>
        </div>

        {/* KPI 8: Hazardous Movements */}
        <div className="bg-white rounded-2xl p-4 border border-rose-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">
              Hazardous Items
            </span>
            <div className="h-8 w-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center border border-red-200">
              <Flame className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-red-600">
              {kpiData.hazardousMovements}
            </span>
            <span className="text-[11px] font-semibold text-red-500">
              movements
            </span>
          </div>
          <p className="mt-2 pt-2 border-t border-red-100 text-[11px] text-slate-500">
            Tracked safety-sensitive materials
          </p>
        </div>
      </div>

      {/* Main Content Area: Tab Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Navigation Tabs Header */}
        <div className="flex border-b border-slate-200 bg-slate-50/70 px-4 sm:px-6 pt-3 flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("passes")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-bold text-xs sm:text-sm border-b-2 transition-all cursor-pointer ${
                activeTab === "passes"
                  ? "bg-white text-[#0a1e4d] border-orange-500 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-100"
              }`}
            >
              <FileText className="h-4 w-4 text-orange-500" />
              <span>Material Passes</span>
              <span className="ml-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {passPagination.totalRecords}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("movements")}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl font-bold text-xs sm:text-sm border-b-2 transition-all cursor-pointer ${
                activeTab === "movements"
                  ? "bg-white text-[#0a1e4d] border-orange-500 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-100"
              }`}
            >
              <History className="h-4 w-4 text-blue-600" />
              <span>Material Movement Audit Log</span>
              <span className="ml-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {movPagination.totalRecords}
              </span>
            </button>
          </div>

          <div className="pb-2.5 text-xs text-slate-500 font-medium hidden sm:block">
            {activeTab === "passes"
              ? "Filter by validity state (Active, Expired, Extended), type, company or reference"
              : "Track material movements at gate level with comprehensive multi-criteria filters"}
          </div>
        </div>

        {/* Tab 1 Content: Material Passes */}
        {activeTab === "passes" && (
          <div className="p-4 sm:p-6 space-y-4">
            {/* Table 1 Filters Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
              {/* Validity Status Filters: Active, Expired, Extended */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                  Validity:
                </span>
                <button
                  type="button"
                  onClick={() => setPassStatusFilter("ALL")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    passStatusFilter === "ALL"
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                  }`}
                >
                  All Passes
                </button>
                <button
                  type="button"
                  onClick={() => setPassStatusFilter("ACTIVE")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    passStatusFilter === "ACTIVE"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-white text-emerald-800 hover:bg-emerald-50 border border-emerald-200"
                  }`}
                >
                  Active ({kpiData.activePasses})
                </button>
                <button
                  type="button"
                  onClick={() => setPassStatusFilter("EXPIRED")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    passStatusFilter === "EXPIRED"
                      ? "bg-rose-600 text-white shadow-xs"
                      : "bg-white text-rose-800 hover:bg-rose-50 border border-rose-200"
                  }`}
                >
                  Expired ({kpiData.expiredPasses})
                </button>
                <button
                  type="button"
                  onClick={() => setPassStatusFilter("EXTENDED")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    passStatusFilter === "EXTENDED"
                      ? "bg-purple-600 text-white shadow-xs"
                      : "bg-white text-purple-800 hover:bg-purple-50 border border-purple-200"
                  }`}
                >
                  Extended ({kpiData.extendedPasses})
                </button>
              </div>

              {/* Secondary Filters: Pass Type & Search */}
              <div className="flex items-center gap-2.5 flex-wrap">
                {/* Pass Type Filter */}
                <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-500 font-medium">Type:</span>
                  <select
                    value={passMatTypeFilter}
                    onChange={(e) => setPassMatTypeFilter(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
                  >
                    <option value="ALL">All Types</option>
                    <option value="RETURNABLE">Returnable</option>
                    <option value="NON_RETURNABLE">Non-Returnable</option>
                    <option value="BOTH">Returnable | Non-Returnable</option>
                  </select>
                </div>

                {/* Search Input */}
                <div className="relative min-w-[240px]">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={passSearch}
                    onChange={(e) => setPassSearch(e.target.value)}
                    placeholder="Search by ref no, company, item..."
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 transition-all placeholder:text-slate-400"
                  />
                  {passSearch && (
                    <button
                      type="button"
                      onClick={() => setPassSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Passes Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
              <table className="w-full text-left text-xs min-w-[950px]">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-12 text-center">
                      S.No.
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-36">
                      Reference No
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-32">
                      Source
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-52">
                      Company / Vendor
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-48 text-center">
                      Pass Type
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-48">
                      Validity Period
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-28 text-center">
                      Status
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-28 text-center">
                      Items
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {passesLoading ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto text-orange-500 mb-2" />
                        Loading material passes...
                      </td>
                    </tr>
                  ) : passes.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                        No material passes match the current filters.
                      </td>
                    </tr>
                  ) : (
                    passes.map((p, idx) => {
                      const isExpired = p.validityStatus === "EXPIRED";
                      const isExtended = p.validityStatus === "EXTENDED";
                      const isActive = p.validityStatus === "ACTIVE";

                      return (
                        <tr
                          key={`${p.originType}-${p.id}-${idx}`}
                          onClick={() => setSelectedPassForItems(p)}
                          className="hover:bg-blue-50/60 cursor-pointer transition-colors group"
                          title="Click to view pass details and items breakdown"
                        >
                          <td className="p-3 text-center text-slate-500 font-mono font-medium">
                            {(passPage - 1) * passPageSize + idx + 1}
                          </td>
                          <td className="p-3 font-mono font-bold text-[#0a1e4d] group-hover:text-blue-700">
                            <span className="underline decoration-slate-300 group-hover:decoration-blue-600 underline-offset-2">
                              {p.referenceNo}
                            </span>
                          </td>
                          <td className="p-3">
                            {p.originType === "REGULAR" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                Registered User
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                Vendor Link
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-bold text-slate-800">
                            <div className="truncate max-w-[200px]" title={p.companyName}>
                              {p.companyName || "—"}
                            </div>
                            <span className="text-[10px] font-normal text-slate-500 block truncate">
                              {p.departmentName || "General Operations"}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            {p.passType === "BOTH" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                Returnable | Non-Returnable
                              </span>
                            ) : p.passType === "RETURNABLE" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <Recycle className="h-3 w-3" /> Returnable
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <Package className="h-3 w-3" /> Non-Returnable
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-slate-700 font-medium">
                            <div>
                              <span className="text-slate-400 text-[10px] block">From:</span>
                              {formatDate(p.validFrom)}
                            </div>
                            <div className="mt-0.5">
                              <span className="text-slate-400 text-[10px] block">To:</span>
                              <span className={isExpired ? "text-rose-600 font-bold" : "text-slate-900 font-bold"}>
                                {formatDate(p.effectiveValidTo || p.extendedTo || p.validTo)}
                              </span>
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            {isExtended ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-300">
                                Extended
                              </span>
                            ) : isExpired ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                Expired
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                Active
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <span className="font-bold text-slate-800">
                              {p.totalItems} Items
                            </span>
                            {p.hazardousCount > 0 && (
                              <span className="flex items-center justify-center gap-0.5 text-[10px] text-red-600 font-bold mt-0.5">
                                <Flame className="h-3 w-3" /> {p.hazardousCount} Haz
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination for Passes */}
            <div className="pt-2 flex justify-between items-center text-xs text-slate-600">
              <div>
                Showing {(passPage - 1) * passPageSize + 1} -{" "}
                {Math.min(passPage * passPageSize, passPagination.totalRecords)} of{" "}
                {passPagination.totalRecords} passes
              </div>
              <PaginationBar
                currentPage={passPage}
                totalPages={passPagination.totalPages}
                totalRecords={passPagination.totalRecords}
                pageSize={passPageSize}
                onPageChange={(p) => setPassPage(p)}
                onPageSizeChange={(sz) => {
                  setPassPageSize(sz);
                  setPassPage(1);
                }}
                loading={passesLoading}
              />
            </div>
          </div>
        )}

        {/* Tab 2 Content: Movement of Materials Audit Log */}
        {activeTab === "movements" && (
          <div className="p-4 sm:p-6 space-y-4">
            {/* Table 2 Filters Toolbar */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3 text-xs">
              {/* Row 1: Primary Movement Metrics & Search */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Search by Material Name */}
                <div className="relative">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Search Material Name:
                  </span>
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={movSearch}
                      onChange={(e) => setMovSearch(e.target.value)}
                      placeholder="e.g. Steel Pipe, Cylinder..."
                      className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 placeholder:text-slate-400"
                    />
                    {movSearch && (
                      <button
                        type="button"
                        onClick={() => setMovSearch("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Filter by Reference Number */}
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Pass Reference No:
                  </span>
                  <input
                    type="text"
                    value={movRefNo}
                    onChange={(e) => setMovRefNo(e.target.value)}
                    placeholder="Filter by Ref No..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 placeholder:text-slate-400"
                  />
                </div>

                {/* Filter by Company Name */}
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Company / Vendor Name:
                  </span>
                  <input
                    type="text"
                    value={movCompany}
                    onChange={(e) => setMovCompany(e.target.value)}
                    placeholder="Filter by Company..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 placeholder:text-slate-400"
                  />
                </div>

                {/* Gate Selector */}
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Port Gate:
                  </span>
                  <select
                    value={movGateId}
                    onChange={(e) => setMovGateId(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-bold outline-none cursor-pointer focus:border-orange-500"
                  >
                    <option value="ALL">All Authorized Gates</option>
                    {gates.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.gateName || `Gate ${g.id}`} {g.gateCode ? `(${g.gateCode})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 2: Movement Direction (Inward/Outward), Material Type, Hazardous, Time Range */}
              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                {/* Movement Direction Toggle */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Movement:
                  </span>
                  <div className="inline-flex items-center bg-white p-1 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setMovDirection("ALL")}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        movDirection === "ALL"
                          ? "bg-slate-900 text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      All (IN & OUT)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMovDirection("IN")}
                      className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        movDirection === "IN"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "text-emerald-700 hover:bg-emerald-50"
                      }`}
                    >
                      <LogIn className="h-3 w-3" />
                      Entered (IN)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMovDirection("OUT");
                        // Strict rule: if exit filter applied, exclude non-returnable!
                        if (movMatType === "NON_RETURNABLE") {
                          setMovMatType("RETURNABLE");
                        }
                      }}
                      className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        movDirection === "OUT"
                          ? "bg-blue-600 text-white shadow-xs"
                          : "text-blue-700 hover:bg-blue-50"
                      }`}
                    >
                      <LogOut className="h-3 w-3" />
                      Exited (OUT)
                    </button>
                  </div>

                  {movDirection === "OUT" && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                      <Info className="h-3 w-3" /> Non-returnables excluded on Exit
                    </span>
                  )}
                </div>

                {/* Material Type, Hazardous, Time Range */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  {/* Material Type */}
                  <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">
                      Type:
                    </span>
                    <select
                      value={movMatType}
                      disabled={movDirection === "OUT"}
                      onChange={(e) => setMovMatType(e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer disabled:opacity-50"
                    >
                      <option value="ALL">All Material Types</option>
                      <option value="RETURNABLE">Returnable</option>
                      {movDirection !== "OUT" && (
                        <option value="NON_RETURNABLE">Non-Returnable</option>
                      )}
                    </select>
                  </div>

                  {/* Hazardous Status */}
                  <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">
                      Hazardous:
                    </span>
                    <select
                      value={movHazardous}
                      onChange={(e) => setMovHazardous(e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
                    >
                      <option value="ALL">All</option>
                      <option value="HAZARDOUS">Hazardous Only</option>
                      <option value="NON_HAZARDOUS">Non-Hazardous</option>
                    </select>
                  </div>

                  {/* Time Range Filter */}
                  <div className="flex items-center gap-1 bg-white px-2.5 py-1 rounded-xl border border-slate-200">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    <select
                      value={movTimeRange}
                      onChange={(e) => setMovTimeRange(e.target.value)}
                      className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
                    >
                      <option value="ALL">All Time</option>
                      <option value="TODAY">Daily (Today)</option>
                      <option value="WEEK">Weekly (Last 7d)</option>
                      <option value="MONTH">Monthly (Last 30d)</option>
                      <option value="CUSTOM">Custom Range</option>
                    </select>
                  </div>

                  {movTimeRange === "CUSTOM" && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        value={movDateFrom}
                        onChange={(e) => setMovDateFrom(e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-2 py-0.5 text-xs outline-none"
                      />
                      <span className="text-slate-400">-</span>
                      <input
                        type="date"
                        value={movDateTo}
                        onChange={(e) => setMovDateTo(e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-2 py-0.5 text-xs outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Movement Audit Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs">
              <table className="w-full text-left text-xs min-w-[1100px]">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-36">
                      Date & Time
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-28 text-center">
                      Movement
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-36">
                      Reference No
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-28">
                      Source
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-48">
                      Company / Vendor
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-32">
                      Port Gate
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-48">
                      Material Name
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-28 text-center">
                      Pass Type
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-28 text-center">
                      Hazardous
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-32 text-center bg-blue-50/50">
                      Movement Qty
                    </th>
                    <th className="p-3 font-semibold text-slate-600 uppercase w-36">
                      Authorized Officer
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {movementsLoading ? (
                    <tr>
                      <td colSpan={11} className="p-8 text-center text-slate-500">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto text-orange-500 mb-2" />
                        Loading material movement audit log...
                      </td>
                    </tr>
                  ) : movements.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="p-8 text-center text-slate-400 italic">
                        No material movement records found matching the applied criteria.
                      </td>
                    </tr>
                  ) : (
                    movements.map((m, idx) => {
                      const isEntry = m.movement === "IN";
                      const qtyStr = m.isUnspecified
                        ? "(Unspecified qty)"
                        : `${m.qty} ${m.unit || ""}`;

                      return (
                        <tr
                          key={`${m.movementAuditId}-${m.itemAuditId}-${idx}`}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="p-3 font-mono font-medium text-slate-700 whitespace-nowrap">
                            {formatDateTime(m.dateTime || m.createdAt)}
                          </td>
                          <td className="p-3 text-center">
                            {isEntry ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                <LogIn className="h-3 w-3" /> ENTRY (IN)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                                <LogOut className="h-3 w-3" /> EXIT (OUT)
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-mono font-bold text-[#0a1e4d]">
                            {m.referenceNo || "—"}
                          </td>
                          <td className="p-3">
                            {m.originType === "REGULAR" ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                Registered
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                                Vendor Link
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-medium text-slate-800">
                            <div className="truncate max-w-[180px]" title={m.companyName}>
                              {m.companyName || "—"}
                            </div>
                            <span className="text-[10px] text-slate-400 block truncate">
                              {m.departmentName || ""}
                            </span>
                          </td>
                          <td className="p-3 font-medium text-slate-700">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[120px]" title={m.gateName}>
                                {m.gateName || "Gate"}
                              </span>
                            </span>
                          </td>
                          <td className="p-3 font-bold text-slate-900">
                            <div className="truncate max-w-[180px]" title={m.materialName}>
                              {m.materialName || "Unknown Item"}
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            {m.materialType === "RETURNABLE" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <Recycle className="h-2.5 w-2.5" /> Returnable
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <Package className="h-2.5 w-2.5" /> Non-Returnable
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            {m.isHazardous ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-300">
                                <Flame className="h-3 w-3 text-rose-600" /> Hazardous
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <ShieldCheck className="h-3 w-3 text-emerald-600" /> Non-Hazardous
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center font-bold text-slate-900 bg-blue-50/30">
                            <span
                              className={
                                isEntry
                                  ? "text-emerald-700 font-mono font-bold"
                                  : "text-blue-700 font-mono font-bold"
                              }
                            >
                              {isEntry ? "+" : "-"}
                              {qtyStr}
                            </span>
                          </td>
                          <td className="p-3 text-slate-700">
                            <div className="flex items-center gap-1">
                              <User className="h-3 w-3 text-slate-400" />
                              <span className="truncate max-w-[120px]" title={m.officerName}>
                                {m.officerName || "CISF Gate Officer"}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination for Movements */}
            <div className="pt-2 flex justify-between items-center text-xs text-slate-600">
              <div>
                Showing {(movPage - 1) * movPageSize + 1} -{" "}
                {Math.min(movPage * movPageSize, movPagination.totalRecords)} of{" "}
                {movPagination.totalRecords} movement entries
              </div>
              <PaginationBar
                currentPage={movPage}
                totalPages={movPagination.totalPages}
                totalRecords={movPagination.totalRecords}
                pageSize={movPageSize}
                onPageChange={(p) => setMovPage(p)}
                onPageSizeChange={(sz) => {
                  setMovPageSize(sz);
                  setMovPage(1);
                }}
                loading={movementsLoading}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modal 1: Pass Items Breakdown Modal */}
      {selectedPassForItems && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in zoom-in-95 duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[85vh] overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="flex justify-between items-center px-5 py-4 bg-[#0a1e4d] text-white">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-400/30">
                    {selectedPassForItems.sourceLabel}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/10 text-slate-200 border border-white/20">
                    {selectedPassForItems.passType === "BOTH"
                      ? "Returnable | Non-Returnable"
                      : selectedPassForItems.passType === "RETURNABLE"
                      ? "Returnable"
                      : "Non-Returnable"}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-1">
                  Pass Items: #{selectedPassForItems.referenceNo}
                </h3>
                <p className="text-xs text-slate-300">
                  Company: {selectedPassForItems.companyName} | Status:{" "}
                  <strong className="text-emerald-300">
                    {selectedPassForItems.validityStatus}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPassForItems(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Items Table */}
            <div className="overflow-y-auto p-4 flex-1">
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="p-2.5 font-semibold text-slate-600 uppercase w-10 text-center">
                      #
                    </th>
                    <th className="p-2.5 font-semibold text-slate-600 uppercase">
                      Material Name
                    </th>
                    <th className="p-2.5 font-semibold text-slate-600 uppercase w-28 text-center">
                      Type
                    </th>
                    <th className="p-2.5 font-semibold text-slate-600 uppercase w-32 text-center">
                      Hazardous
                    </th>
                    <th className="p-2.5 font-semibold text-slate-600 uppercase w-28 text-center">
                      Approved Qty
                    </th>
                    <th className="p-2.5 font-semibold text-slate-600 uppercase w-28 text-center bg-blue-50/50">
                      Total Entered
                    </th>
                    <th className="p-2.5 font-semibold text-slate-600 uppercase w-28 text-center bg-blue-50/50">
                      Inside Port
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(selectedPassForItems.items || []).map((it, i) => {
                    const isUnspec =
                      it.quantityMode === "UNSPECIFIED" ||
                      (!it.requestedQty && !it.unit && it.materialType === "NON_RETURNABLE");

                    return (
                      <tr key={it.id || i} className="hover:bg-slate-50/60">
                        <td className="p-2.5 text-center text-slate-500 font-mono">
                          {i + 1}
                        </td>
                        <td className="p-2.5 font-bold text-slate-900">
                          {it.name}
                          {it.description && (
                            <span className="block text-[11px] text-slate-400 font-normal truncate max-w-xs">
                              {it.description}
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 text-center">
                          {it.materialType === "RETURNABLE" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Returnable
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Non-Returnable
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 text-center">
                          {it.isHazardous ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <Flame className="h-2.5 w-2.5 text-rose-600" /> Hazardous
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <ShieldCheck className="h-2.5 w-2.5 text-emerald-600" /> Non-Hazardous
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 text-center font-bold text-slate-800">
                          {isUnspec ? "NA" : `${it.approvedQty ?? it.requestedQty ?? "—"} ${it.unit || ""}`}
                        </td>
                        <td className="p-2.5 text-center font-bold text-slate-900 bg-blue-50/30">
                          {isUnspec ? "NA" : it.totalEnteredQty || 0}
                        </td>
                        <td className="p-2.5 text-center font-bold text-emerald-700 bg-blue-50/30">
                          {isUnspec ? "NA" : it.insidePortQty || 0}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-600">
              <div>
                Total Items: <strong>{(selectedPassForItems.items || []).length}</strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPassForHistory(selectedPassForItems)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs transition-colors cursor-pointer"
                  title="View Material Movement History"
                >
                  <History className="h-4 w-4 text-orange-600" />
                  Movement history
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPassForItems(null)}
                  className="px-4 py-1.5 rounded-xl font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Movement History Audit Log Modal */}
      {selectedPassForHistory && (
        <MaterialMovementHistoryModal
          isOpen={Boolean(selectedPassForHistory)}
          onClose={() => setSelectedPassForHistory(null)}
          passRequestId={selectedPassForHistory.id}
          originType={selectedPassForHistory.originType}
          referenceNo={selectedPassForHistory.referenceNo}
        />
      )}
    </div>
  );
}

