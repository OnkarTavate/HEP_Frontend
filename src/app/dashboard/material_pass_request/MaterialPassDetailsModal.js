"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  FileText,
  X,
  Building2,
  MapPinned,
  Package,
  Recycle,
  AlertCircle,
  CheckCircle2,
  XCircle,
  CornerUpLeft,
  Clock,
  Edit3,
  Eye,
  ChevronUp,
  QrCode,
  Loader2,
  Maximize,
  Minimize,
  FileCheck2,
  MessageSquareWarning,
  Flame,
  ShieldCheck,
  History,
  LogIn,
  LogOut,
} from "lucide-react";
import MaterialMovementHistoryModal from "@/components/material-pass/MaterialMovementHistoryModal";

const AGENT_API = process.env.NEXT_PUBLIC_AGENT_API || "http://localhost:5001/api";
// Resolve the QR service base the same way PassRequestPage.js does.
const QR_SERVICE_URL =
  process.env.NEXT_PUBLIC_QR_API || "http://localhost:5007/api";

// --- Pass type metadata (mirrors the admin page's PASS_TYPE_META) ---
const PASS_TYPE_META = {
  returnable: {
    key: "returnable",
    dataKey: "returnablePass",
    label: "Returnable Pass",
    icon: Recycle,
  },
  nonReturnable: {
    key: "nonReturnable",
    dataKey: "nonReturnablePass",
    label: "Non-Returnable Pass",
    icon: Package,
  },
};

const STATUS_STYLES = {
  COMPLETED: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    border: "border-emerald-300",
    bar: "border-l-emerald-400",
    icon: CheckCircle2,
  },
  APPROVED: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    border: "border-emerald-300",
    bar: "border-l-emerald-400",
    icon: CheckCircle2,
  },
  REJECTED: {
    badge: "bg-red-50 text-red-700 border-red-200",
    border: "border-red-300",
    bar: "border-l-red-400",
    icon: XCircle,
  },
  REVERTED: {
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    border: "border-amber-300 border-dashed",
    bar: "border-l-amber-400",
    icon: CornerUpLeft,
  },
  SUBMITTED: {
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    border: "border-blue-200",
    bar: "border-l-blue-400",
    icon: Clock,
  },
  RESUBMITTED: {
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    border: "border-indigo-200",
    bar: "border-l-indigo-400",
    icon: Clock,
  },
  "UNDER REVIEW": {
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    border: "border-sky-200",
    bar: "border-l-sky-400",
    icon: Clock,
  },
  "PENDING APPROVAL": {
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    border: "border-sky-200",
    bar: "border-l-sky-400",
    icon: Clock,
  },
};

const DEPARTMENT_DISPLAY_NAMES = {
  "Traffic": "Traffic",
  "Marine": "Marine",
  "Civil Engineering": "Civil Engineering",
  "Engineering Civil": "Civil Engineering",
  "Mechanical Engineering": "Mechanical Engineering",
  "Engineering Mechanical": "Mechanical Engineering",
  "Finance": "Finance",
  "General Administration": "General Administration",
  "Medical": "Medical",
};

const getStatusStyle = (status) =>
  STATUS_STYLES[(status || "").toUpperCase()] || STATUS_STYLES.SUBMITTED;

export function cleanRemarks(raw) {
  if (!raw || typeof raw !== "string") return "";
  const parts = raw
    .split(/\s*\|\s*|\s*\n+\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  const cleaned = [];
  for (const part of parts) {
    const stripped = part.replace(/^(RETURNABLE|NON[-_]RETURNABLE)\s*:\s*/i, "").trim();
    if (stripped && !cleaned.includes(stripped)) {
      cleaned.push(stripped);
    }
  }

  return cleaned.length > 0
    ? cleaned.join(" | ")
    : raw.replace(/^(RETURNABLE|NON[-_]RETURNABLE)\s*:\s*/i, "").trim();
}

// Rows beyond this count trigger a scrollable table body inside the detail modal.
const MAX_VISIBLE_ROWS = 5;

// Helper to determine if an item has been excluded by the concerned department or during approval
const isMaterialExcluded = (m) =>
  Boolean(
    m &&
      (m.isExcluded === true ||
        m.approved === false ||
        m.departmentDecision === "REJECTED" ||
        (m.approvedQty !== null &&
          m.approvedQty !== undefined &&
          m.approvedQty !== "" &&
          !isNaN(Number(m.approvedQty)) &&
          Number(m.approvedQty) === 0))
  );

// --- Compact, always-visible summary row for a pass type. Clicking it (or
// its "View details" button) opens the full material read-only review in a
// separate modal stacked on top — it never expands inline anymore. ---
function MaterialPassSummaryRow({ meta, passData, onOpen, onPrintQR, isPrinting, isRequestCompleted }) {
  if (!passData) return null;

  const Icon = meta.icon;
  const materials = (passData.materials || [])
    .slice()
    .sort((a, b) => Number(a.id || 0) - Number(b.id || 0));
  const rawStatus = (passData.status || "SUBMITTED").toUpperCase();
  const isReverted = rawStatus === "REVERTED";
  const isRejected = rawStatus === "REJECTED";
  const isApproved = isRequestCompleted && rawStatus === "APPROVED";

  const status = isReverted
    ? "REVERTED"
    : isRejected
    ? "REJECTED"
    : isApproved
    ? "APPROVED"
    : "UNDER REVIEW";

  const style = getStatusStyle(status);
  const StatusIcon = style.icon;
  const hasRemarks = (isReverted || isRejected) && (passData.remarks || passData.rejectedReason);

  const hasHazardous = materials.some(
    (m) => !isMaterialExcluded(m) && Boolean(m.isHazardous ?? m.is_hazardous)
  );
  const excludedCount = materials.filter(isMaterialExcluded).length;

  return (
    <div
      onClick={() => onOpen(meta.key)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(meta.key);
        }
      }}
      className={`bg-white rounded-xl border ${style.border} border-l-4 ${style.bar} shadow-sm flex items-center justify-between px-5 py-4 mb-3 transition-all duration-200 cursor-pointer hover:bg-slate-50 hover:shadow-md`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon className="h-5 w-5 text-slate-400 shrink-0" />
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#0a1e4d] truncate">
            {meta.label}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap mt-0.5">
            <span>{materials.length} item{materials.length === 1 ? "" : "s"}</span>
            {hasHazardous && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                <Flame className="h-3 w-3 text-red-600" /> Hazardous items
              </span>
            )}
            {excludedCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-300">
                <XCircle className="h-3 w-3 text-rose-500" /> {excludedCount} excluded
              </span>
            )}
            {hasRemarks ? <span>· has remarks</span> : null}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span
          className={`px-3 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1 ${style.badge}`}
        >
          <StatusIcon className="h-3.5 w-3.5" />
          {status}
        </span>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpen(meta.key);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <Eye className="h-3.5 w-3.5" /> View details
        </button>
      </div>
    </div>
  );
}

// --- Secondary modal: opened on top of the main details modal when a pass
// summary row is clicked. Read-only — full materials table, remarks, and a
// Print QR action for approved passes. ---
function MaterialPassDetailViewModal({ meta, passData, onClose, onPrintQR, isPrinting, onViewDoc, isRequestCompleted }) {
  const [expandedDesc, setExpandedDesc] = useState({});
  const [expandedRemarks, setExpandedRemarks] = useState({});
  const [movementFilter, setMovementFilter] = useState("ENTRY");
  const [activeDetailTab, setActiveDetailTab] = useState("application"); // "application" | "status"

  if (!meta || !passData) return null;

  const toggleDesc = (i) =>
    setExpandedDesc((prev) => ({ ...prev, [i]: !prev[i] }));
  const toggleRemark = (i) =>
    setExpandedRemarks((prev) => ({ ...prev, [i]: !prev[i] }));

  const Icon = meta.icon;
  const isReturnablePass = String(meta.key || "").toUpperCase() === "RETURNABLE";
  const effectiveFilter = isReturnablePass ? movementFilter : "ENTRY";

  const materials = (passData.materials || [])
    .slice()
    .sort((a, b) => Number(a.id || 0) - Number(b.id || 0));
  const rawStatus = (passData.status || "SUBMITTED").toUpperCase();
  const isReverted = rawStatus === "REVERTED";
  const isRejected = rawStatus === "REJECTED";
  const isApproved = Boolean(isRequestCompleted && (rawStatus === "APPROVED" || rawStatus === "COMPLETED"));

  const status = isReverted
    ? "REVERTED"
    : isRejected
    ? "REJECTED"
    : isApproved
    ? "APPROVED"
    : "UNDER REVIEW";

  const style = getStatusStyle(status);
  const StatusIcon = style.icon;
  const hasRemarks = (isReverted || isRejected) && (passData.remarks || passData.rejectedReason);
  const isScrollable = materials.length > MAX_VISIBLE_ROWS;

  const excludedCount = materials.filter(isMaterialExcluded).length;
  const approvedCount = materials.filter((m) => !isMaterialExcluded(m)).length;

  // Heuristic threshold for showing "show more" — avoids needing a DOM
  // measurement just to decide if text overflows a single line.
  const DESC_TRUNCATE_LEN = 45;
  const REMARK_TRUNCATE_LEN = 35;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in zoom-in-95 duration-200">
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${isApproved ? "max-w-6xl" : "max-w-5xl"} flex flex-col max-h-[88vh] overflow-hidden border border-slate-200`}>
        {/* Header */}
        <div className="flex justify-between items-center gap-2 px-4 sm:px-6 py-4 bg-[#0a1e4d] text-white shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-orange-400 shrink-0" />
            <h2 className="text-base sm:text-xl font-bold tracking-wide truncate">
              {meta.label}
            </h2>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white p-2 shrink-0">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-header: item count + tabs (if approved) + status + optional document link + Movement Filter */}
        <div className="px-5 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between shrink-0 flex-wrap gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h4 className="text-xs font-black text-[#0a1e4d] uppercase tracking-widest flex items-center gap-2">
              <Icon className="h-4 w-4" />
              {materials.length} item{materials.length === 1 ? "" : "s"}
            </h4>

            {/* TWO TABS: Application details & Item status (ONLY if fully approved) */}
            {isApproved && (
              <div className="inline-flex items-center bg-slate-200/80 p-0.5 rounded-xl border border-slate-300 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setActiveDetailTab("application")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeDetailTab === "application"
                      ? "bg-white text-[#0a1e4d] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Application details
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDetailTab("status")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeDetailTab === "status"
                      ? "bg-white text-[#0a1e4d] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Item status
                </button>
              </div>
            )}

            {excludedCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-300">
                <XCircle className="h-3.5 w-3.5 text-rose-500" />
                {excludedCount} Excluded ({approvedCount} Approved)
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {/* Movement Filter when pass is approved and on Item status tab */}
            {isApproved && activeDetailTab === "status" && (
              <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider mr-1">
                  Movement:
                </span>
                {isReturnablePass ? (
                  <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setMovementFilter("ENTRY")}
                      className={`flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                        effectiveFilter === "ENTRY"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <LogIn className="h-3 w-3" />
                      Entry
                    </button>
                    <button
                      type="button"
                      onClick={() => setMovementFilter("EXIT")}
                      className={`flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                        effectiveFilter === "EXIT"
                          ? "bg-blue-600 text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <LogOut className="h-3 w-3" />
                      Exit
                    </button>
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1 bg-emerald-50 px-2.5 py-0.5 rounded-md text-xs font-bold text-emerald-700 border border-emerald-200">
                    <LogIn className="h-3 w-3" />
                    Entry
                  </span>
                )}
              </div>
            )}
            {passData.documentUrl && (
              <button
                onClick={() => onViewDoc(passData.documentUrl)}
                className="flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:text-blue-800 bg-white px-2 py-1 rounded shadow-sm border border-slate-200 cursor-pointer"
              >
                <Eye className="h-3 w-3" /> View Document
              </button>
            )}
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 ${style.badge}`}>
              <StatusIcon className="h-3.5 w-3.5" />
              {status}
            </span>
          </div>
        </div>

        {/* Scrollable body: table + remarks */}
        <div className="overflow-y-auto flex-1">
          <div className={`overflow-x-auto ${isScrollable ? "max-h-72 overflow-y-auto" : ""}`}>
            <table className={`w-full table-fixed text-left text-sm ${isApproved && activeDetailTab === "status" ? "min-w-[800px]" : "min-w-[850px]"}`}>
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                {isApproved && activeDetailTab === "status" ? (
                  <tr>
                    <th className="w-12 p-3 font-semibold text-slate-600 uppercase text-xs">S.No.</th>
                    <th className="w-[35%] p-3 font-semibold text-slate-600 uppercase text-xs">Material Item</th>
                    <th className="w-28 p-3 font-bold text-slate-800 uppercase text-xs text-center bg-blue-50/70 border-l border-slate-200">
                      Total Entered Qty
                    </th>
                    <th className="w-28 p-3 font-bold text-slate-800 uppercase text-xs text-center bg-blue-50/70">
                      Inside Port Qty
                    </th>
                    <th className="w-32 p-3 font-bold text-slate-800 uppercase text-xs text-center bg-blue-50/70">
                      {effectiveFilter === "EXIT" ? "Exited Qty" : "Remaining Qty"}
                    </th>
                  </tr>
                ) : (
                  <tr>
                    <th className="w-12 p-3 font-semibold text-slate-600 uppercase text-xs">S.No.</th>
                    <th className="w-[20%] p-3 font-semibold text-slate-600 uppercase text-xs">Material Item</th>
                    <th className="w-36 p-3 font-semibold text-slate-600 uppercase text-xs text-center">Hazardous Status</th>
                    <th className="w-20 p-3 font-semibold text-slate-600 uppercase text-xs text-center">Quantity</th>
                    <th className="w-20 p-3 font-semibold text-slate-600 uppercase text-xs text-center">Unit</th>
                    <th className="w-[24%] p-3 font-semibold text-slate-600 uppercase text-xs">Description</th>
                    <th className="w-[18%] p-3 font-semibold text-slate-600 uppercase text-xs text-center">Approved Qty</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-100">
                {materials.length === 0 ? (
                  <tr>
                    <td colSpan={isApproved && activeDetailTab === "status" ? 5 : 7} className="p-4 text-center text-sm text-slate-400 italic">
                      No materials listed.
                    </td>
                  </tr>
                ) : (
                  materials.map((item, index) => {
                    const isQtyUnspecified =
                      item.quantity === null ||
                      item.quantity === undefined ||
                      item.quantity === "" ||
                      item.quantityMode === "UNSPECIFIED";
                    const hasReqQty = !isQtyUnspecified && Number(item.quantity) > 0;
                    const hasApprovedQty =
                      item.approvedQty !== null &&
                      item.approvedQty !== undefined &&
                      item.approvedQty !== "" &&
                      !isNaN(Number(item.approvedQty));
                    const approvedQtyNum = hasApprovedQty ? Number(item.approvedQty) : 0;

                    const isItemExcluded = isMaterialExcluded(item);
                    const isItemApproved =
                      isApproved &&
                      !isItemExcluded &&
                      (isQtyUnspecified
                        ? (item.departmentDecision === "APPROVED" || item.departmentDecision == null) && !item.isExcluded && item.approved !== false
                        : approvedQtyNum > 0);
                    const isItemShort =
                      isApproved &&
                      !isItemExcluded &&
                      !isQtyUnspecified &&
                      hasReqQty &&
                      hasApprovedQty &&
                      approvedQtyNum < Number(item.quantity) &&
                      approvedQtyNum > 0;
                    const isItemHazardous = Boolean(item.isHazardous ?? item.is_hazardous);

                    const descText = item.description || "";
                    const isDescLong = descText.length > DESC_TRUNCATE_LEN;
                    const isDescExpanded = !!expandedDesc[index];

                    const remarkText = item.approverRemarks || "";
                    const isRemarkLong = remarkText.length > REMARK_TRUNCATE_LEN;
                    const isRemarkExpanded = !!expandedRemarks[index];

                    // Movement tracking calculations
                    const totalEnteredVal = Number(item.totalEnteredQty || 0);
                    const insidePortVal = Number(item.insidePortQty || 0);

                    const rawUnitStr = String(item.unit || item.unitName || "").trim().toUpperCase();
                    const isUnitNA = !item.unitId && (!rawUnitStr || rawUnitStr === "NA" || rawUnitStr === "N/A" || rawUnitStr === "-" || rawUnitStr === "NONE");
                    const rawReqVal = item.requestedQty ?? item.quantity;
                    const isReqNA = rawReqVal == null || rawReqVal === "" || rawReqVal === "NA" || rawReqVal === "N/A" || rawReqVal === "-";
                    const rawAppVal = item.approvedQty;
                    const isAppNA = rawAppVal == null || rawAppVal === "" || rawAppVal === "NA" || rawAppVal === "N/A" || rawAppVal === "-";

                    const isNonRetUnspecified =
                      !isReturnablePass &&
                      (item.quantityMode === "UNSPECIFIED" || (isUnitNA && isReqNA && isAppNA));

                    let displayEntered = "";
                    let displayInside = "";
                    let displayThird = "";

                    if (isNonRetUnspecified) {
                      displayEntered = "NA";
                      displayInside = "NA";
                      displayThird = "NA";
                    } else {
                      displayEntered = totalEnteredVal;
                      displayInside = insidePortVal;

                      if (effectiveFilter === "EXIT") {
                        displayThird = Math.max(0, totalEnteredVal - insidePortVal);
                      } else {
                        if (hasApprovedQty && Number(item.approvedQty) > 0) {
                          displayThird = Math.max(0, Number(item.approvedQty) - totalEnteredVal);
                        } else if (hasReqQty) {
                          displayThird = Math.max(0, Number(item.quantity) - totalEnteredVal);
                        } else {
                          displayThird = "NA";
                        }
                      }
                    }

                    if (isApproved && activeDetailTab === "status") {
                      return (
                        <tr key={index} className="bg-white hover:bg-slate-50/70 transition-colors">
                          <td className="p-3 align-top text-slate-800 font-mono font-bold text-xs">
                            {index + 1}
                          </td>
                          <td className="p-3 align-top font-bold text-[#0a1e4d]">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span>{item.name}</span>
                              {isItemHazardous ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-300">
                                  <Flame className="h-2.5 w-2.5 text-red-600" />
                                  Hazardous
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <ShieldCheck className="h-2.5 w-2.5 text-emerald-600" />
                                  Non-Hazardous
                                </span>
                              )}
                            </div>
                            {item.description && (
                              <p className="text-xs text-slate-500 font-normal mt-0.5 truncate max-w-md">
                                {item.description}
                              </p>
                            )}
                          </td>
                          <td className="p-3 align-top text-center font-mono font-bold text-xs bg-blue-50/15 border-l border-slate-100 text-slate-900">
                            {displayEntered === "NA" ? (
                              <span className="text-slate-400 font-mono font-semibold">NA</span>
                            ) : (
                              displayEntered
                            )}
                          </td>
                          <td className="p-3 align-top text-center font-mono font-bold text-xs bg-blue-50/15 text-blue-900">
                            {displayInside === "NA" ? (
                              <span className="text-slate-400 font-mono font-semibold">NA</span>
                            ) : (
                              displayInside
                            )}
                          </td>
                          <td className="p-3 align-top text-center font-mono font-bold text-xs bg-blue-50/15">
                            {displayThird === "NA" ? (
                              <span className="text-slate-400 font-mono font-semibold">NA</span>
                            ) : effectiveFilter === "EXIT" ? (
                              <span className="text-blue-900 font-mono font-bold">{displayThird}</span>
                            ) : displayThird === 0 ? (
                              <span className="text-emerald-700 font-mono font-bold">0</span>
                            ) : (
                              <span className="text-amber-800 font-mono font-bold">{displayThird}</span>
                            )}
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={index} className={isItemExcluded ? "bg-rose-50/40" : (isApproved && !isItemApproved ? "bg-red-50/40" : "")}>
                        <td className="p-3 align-top text-slate-800 font-mono font-bold text-xs">
                          {index + 1}
                        </td>
                        <td className="p-3 align-top font-bold text-[#0a1e4d]">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span>{item.name}</span>
                            {isItemExcluded && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200 border border-rose-300">
                                <XCircle className="h-3 w-3 text-rose-500 shrink-0" />
                                Excluded
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 align-top text-center whitespace-nowrap">
                          {isItemHazardous ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-300">
                              <Flame className="h-3.5 w-3.5 text-red-600" />
                              Hazardous
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-50 text-slate-600 border border-slate-200">
                              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                              Non-Hazardous
                            </span>
                          )}
                        </td>
                        <td className="p-3 align-top text-center text-slate-600 font-mono font-bold text-xs">
                          {hasReqQty ? item.quantity : "NA"}
                        </td>
                        <td className="p-3 align-top text-center text-slate-800 font-mono text-xs">
                          {item.unit || "NA"}
                        </td>

                        {/* Description — reserved height even when empty, subtle show more/less */}
                        <td className="p-3 align-top text-slate-600">
                          {descText ? (
                            isDescExpanded ? (
                              <div className="text-xs leading-snug">
                                <span className="whitespace-normal break-words">{descText}</span>
                                {isDescLong && (
                                  <button
                                    onClick={() => toggleDesc(index)}
                                    className="ml-1.5 text-[10px] text-slate-400 hover:text-slate-600 font-normal align-baseline"
                                  >
                                    show less
                                  </button>
                                )}
                              </div>
                            ) : (
                              <div className="flex items-baseline gap-1.5 min-w-0">
                                <span className="text-xs truncate">{descText}</span>
                                {isDescLong && (
                                  <button
                                    onClick={() => toggleDesc(index)}
                                    className="shrink-0 text-[10px] text-slate-400 hover:text-slate-600 font-normal"
                                  >
                                    show more
                                  </button>
                                )}
                              </div>
                            )
                          ) : (
                            <span className="text-xs text-slate-300">{"\u00A0"}</span>
                          )}
                        </td>

                        {/* Approved Qty — green if >0, plain grey "0" if not approved, tick/x on the right, remarks below */}
                        <td className="p-3 align-top">
                          <div className="min-h-[34px] flex flex-col justify-center gap-1">
                            <div className="flex items-center justify-between gap-1.5 font-mono text-xs">
                              {isItemExcluded ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
                                  <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0" />
                                  <span>{isQtyUnspecified ? "Excluded" : "0 (Excluded)"}</span>
                                </span>
                              ) : isApproved && isItemApproved ? (
                                <>
                                  <span className="flex items-center gap-1">
                                    <span className="font-bold text-emerald-700">
                                      {isQtyUnspecified ? "Permitted" : approvedQtyNum}
                                    </span>
                                    {isItemShort && (
                                      <span className="text-slate-400 font-normal">/ {item.quantity}</span>
                                    )}
                                  </span>
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                </>
                              ) : isApproved ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
                                  <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0" />
                                  <span>{isQtyUnspecified ? "Excluded" : "0 (Excluded)"}</span>
                                </span>
                              ) : !hasReqQty ? (
                                <span className="text-slate-400 font-bold font-mono">NA</span>
                              ) : (
                                <span className="text-slate-400">{item.quantity}</span>
                              )}
                            </div>

                            {remarkText ? (
                              isRemarkExpanded ? (
                                <div className="flex items-start gap-1 text-[11px] text-amber-600 font-medium leading-snug">
                                  <MessageSquareWarning className="h-3 w-3 shrink-0 mt-[1px]" />
                                  <span className="whitespace-normal break-words">
                                    {remarkText}
                                    {isRemarkLong && (
                                      <button
                                        onClick={() => toggleRemark(index)}
                                        className="ml-1.5 text-[10px] text-slate-400 hover:text-slate-600 font-normal align-baseline"
                                      >
                                        show less
                                      </button>
                                    )}
                                  </span>
                                </div>
                              ) : (
                                <div className="flex items-baseline gap-1.5 min-w-0">
                                  <MessageSquareWarning className="h-3 w-3 shrink-0 text-amber-500 relative top-[1px]" />
                                  <span className="truncate text-[11px] text-amber-600 font-medium">{remarkText}</span>
                                  {isRemarkLong && (
                                    <button
                                      onClick={() => toggleRemark(index)}
                                      className="shrink-0 text-[10px] text-slate-400 hover:text-slate-600 font-normal"
                                    >
                                      show more
                                    </button>
                                  )}
                                </div>
                              )
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {hasRemarks && (
            <div className={`p-4 border-t ${isReverted ? "bg-amber-50 border-amber-100" : "bg-red-50 border-red-100"}`}>
              <p className={`text-[10px] font-bold uppercase tracking-wider mb-1 ${isReverted ? "text-amber-800" : "text-red-800"}`}>
                {isReverted ? "Reviewer remarks — action required" : "Rejection reason"}
              </p>
              <p className={`text-sm ${isReverted ? "text-amber-700" : "text-red-700"}`}>
                {cleanRemarks(passData.remarks || passData.rejectedReason)}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end items-center gap-3 p-5 border-t border-slate-200 bg-white shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors text-sm cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MaterialPassDetailsModal({
  pass,
  onClose,
  onEditReverted,
}) {
  // Which pass type (returnable / nonReturnable) is currently open in the
  // secondary "detail" modal. Null means no detail modal is showing.
  const [activePassKey, setActivePassKey] = useState(null);
  // Tracks which pass key is currently generating/printing a QR (or null).
  const [printingKey, setPrintingKey] = useState(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // --- Document viewer state ---
  const [viewingDocUrl, setViewingDocUrl] = useState(null);
  const [isImage, setIsImage] = useState(false);
  const [iframeLoading, setIframeLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (viewingDocUrl) {
      setIframeLoading(true);
    }
  }, [viewingDocUrl]);

  // Existing — used for per-pass documents (e.g. QR-related docs via passData.documentUrl)
  const handleViewDoc = (docUrl) => {
    if (!docUrl) return;
    const isImg = /\.(jpe?g|png|gif|webp)$/i.test(docUrl);
    setIsImage(!!isImg);
    setViewingDocUrl(docUrl);
  };

  // New — for request-level documents (Requisition Letter / Work Order),
  // streamed via the backend's viewMaterialPassDocument endpoint.
  const handleViewRequestDoc = async (passRequestId, documentType, staticPath) => {
    if (!staticPath) return;
    const isImg = /\.(jpe?g|png|gif|webp)$/i.test(staticPath);
    setIsImage(!!isImg);
    try {
      const token = localStorage.getItem("accessToken");
      const response = await axios.get(
        `${AGENT_API}/material-pass/viewMaterialPassDocument?passRequestId=${passRequestId}&documentType=${encodeURIComponent(documentType)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: "blob",
        },
      );
      if (viewingDocUrl && String(viewingDocUrl).startsWith("blob:")) {
        URL.revokeObjectURL(viewingDocUrl);
      }
      const blobUrl = URL.createObjectURL(response.data);
      setViewingDocUrl(blobUrl);
    } catch (err) {
      console.error("Error loading document:", err);
      toast.error(err.response?.data?.message || "Failed to load document.");
    }
  };

  if (!pass) return null;

  const applicablePassKeys = Object.values(PASS_TYPE_META)
    .filter((meta) => !!pass[meta.dataKey])
    .map((meta) => meta.key);

  const overallStatus = (pass.status || "SUBMITTED").toUpperCase();
  const currentStage = (pass.currentStage || "").toUpperCase();
  const passList = [pass.returnablePass, pass.nonReturnablePass].filter(Boolean);
  const hasRejectedPass = passList.some(
    (p) => String(p?.status || "").toUpperCase() === "REJECTED"
  );
  const isOverallRejected =
    overallStatus === "REJECTED" || currentStage === "REJECTED" || hasRejectedPass;
  const isRequestCompleted =
    (overallStatus === "COMPLETED" || currentStage === "COMPLETED") && !isOverallRejected;

  const displayStatus = pass.isResubmitted
    ? "RESUBMITTED"
    : isOverallRejected
    ? "REJECTED"
    : overallStatus;
  const overallStyle = getStatusStyle(displayStatus);
  const isReverted = Boolean(
    pass.hasRevertedPass ||
      String(pass.returnablePass?.status || "").toUpperCase() === "REVERTED" ||
      String(pass.nonReturnablePass?.status || "").toUpperCase() === "REVERTED"
  );
  const overallRevertRemarks = cleanRemarks(
    pass.revertRemarks ||
      pass.returnablePass?.rejectedReason ||
      pass.nonReturnablePass?.rejectedReason ||
      pass.returnablePass?.remarks ||
      pass.nonReturnablePass?.remarks ||
      pass.remarks ||
      pass.rejectedReason
  );

  const createdAtStr = pass.createdAt || pass.submittedAt;
  const passIdStr = pass.referenceNo || (pass.id ? `REQ-${pass.id}` : "MREQ-0001");

  // Calculate excluded and approved item counts separately for Returnable & Non-Returnable passes
  const getExcludedCount = (passData) => {
    if (!passData?.materials || !Array.isArray(passData.materials)) return 0;
    return passData.materials.filter(isMaterialExcluded).length;
  };

  const getApprovedCount = (passData) => {
    if (!passData?.materials || !Array.isArray(passData.materials)) return 0;
    return passData.materials.filter((m) => !isMaterialExcluded(m)).length;
  };


  const retExcludedCount = getExcludedCount(pass.returnablePass);
  const nonRetExcludedCount = getExcludedCount(pass.nonReturnablePass);
  const totalExcludedCount = retExcludedCount + nonRetExcludedCount;

  const retTotalCount = pass.returnablePass?.materials?.length || 0;
  const nonRetTotalCount = pass.nonReturnablePass?.materials?.length || 0;

  // Opens the secondary detail modal for a given pass type.
  const openPassDetail = (key) => setActivePassKey(key);
  const closePassDetail = () => setActivePassKey(null);

  // Generates and prints the unified QR/pass PDF for the entire material pass request
  // (covering both returnable & non-returnable materials). Strictly only available
  // after CISF Assistant Commandant completes the approval.
  const handlePrintQR = async () => {
    const passRequestId = pass.id || pass.passId;

    if (!isRequestCompleted || isOverallRejected) {
      toast.error(
        isOverallRejected
          ? "Pass has been rejected. QR cannot be generated for rejected passes."
          : "QR can only be generated after CISF Assistant Commandant approval."
      );
      return;
    }

    if (!passRequestId) {
      toast.error("Missing pass reference ID. Cannot generate QR.");
      return;
    }

    setPrintingKey("unified");
    toast.info("Generating unified Material Movement Pass QR...");

    try {
      let token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
      if (token) token = token.replace(/^["']|["']$/g, "");

      const response = await axios.get(
        `${QR_SERVICE_URL}/qr/generate-material-pass/${passRequestId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: "blob", // handle a PDF file, not JSON
        },
      );

      const pdfBlob = new Blob([response.data], { type: "application/pdf" });
      const pdfUrl = URL.createObjectURL(pdfBlob);

      const originalTitle = document.title;
      const passNo = pass.passNo || pass.returnablePassNo || pass.nonReturnablePassNo || pass.referenceNo || "MaterialPass";
      document.title = `${passNo}`;

      // Print seamlessly via a hidden iframe, same pattern as person/vehicle QR.
      const iframe = document.createElement("iframe");
      iframe.title = `${passNo}`;
      iframe.style.display = "none";
      iframe.src = pdfUrl;
      document.body.appendChild(iframe);

      iframe.onload = () => {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        const restore = () => {
          document.title = originalTitle;
          window.removeEventListener("afterprint", restore);
        };
        window.addEventListener("afterprint", restore);
        setTimeout(restore, 5000);
        setTimeout(() => {
          try {
            if (document.body.contains(iframe)) {
              document.body.removeChild(iframe);
            }
          } catch {}
          URL.revokeObjectURL(pdfUrl);
        }, 60000);
      };
    } catch (error) {
      let errorMessage = "Failed to generate QR pass.";

      if (error.response && error.response.data) {
        if (error.response.data instanceof Blob) {
          const text = await error.response.data.text();
          try {
            const json = JSON.parse(text);
            errorMessage = json.message || errorMessage;
          } catch (e) {
            errorMessage = text;
          }
        } else {
          errorMessage = error.response.data.message || errorMessage;
        }
      }

      toast.error(`QR Error: ${errorMessage}`);
      console.error("QR Generation Error:", error);
    } finally {
      setPrintingKey(null);
    }
  };

  const getDepartmentLabel = (name) => DEPARTMENT_DISPLAY_NAMES[name] || name || "N/A";

  const activeMeta = activePassKey ? PASS_TYPE_META[activePassKey] : null;
  const activePassData = activeMeta ? pass[activeMeta.dataKey] : null;

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in zoom-in-95 duration-200">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-200">
          {/* Header */}
          <div className="flex justify-between items-center gap-2 px-4 sm:px-6 py-4 bg-[#0a1e4d] text-white">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <FileText className="h-5 w-5 sm:h-6 sm:w-6 text-orange-400 shrink-0" />
              <h2 className="text-base sm:text-xl font-bold tracking-wide truncate">
                Material Pass Request: {passIdStr}
              </h2>
            </div>
            <button onClick={onClose} className="text-white/70 hover:text-white p-2 shrink-0">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-50 space-y-6">
            {/* Revert banner — top priority, action-oriented */}
            {isReverted && (
              <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                <div className="flex-1 text-sm">
                  <p className="font-bold text-amber-900 uppercase tracking-wide text-xs mb-1">
                    Action Required — Application Reverted
                  </p>
                  <p className="text-amber-700">
                    One or more materials on this request need correction. Review the remarks
                    below on each affected pass type, then edit and resubmit.
                  </p>
                  {overallRevertRemarks && (
                    <div className="mt-3 bg-white/90 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
                      <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800 block mb-1">
                        Reviewer Remarks:
                      </span>
                      {overallRevertRemarks}
                    </div>
                  )}
                  {onEditReverted && (
                    <button
                      onClick={() => onEditReverted(pass)}
                      className="mt-3 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit & Resubmit
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Summary cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Application info — company name kept minimal, no email/GST/PAN */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-5">
                  <Building2 className="h-5 w-5 text-blue-600 shrink-0" />
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                    Application Info
                  </h3>
                </div>
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-500">Company Name</span>
                    <span className="text-sm font-bold text-[#0a1e4d] sm:text-right">
                      {pass.companyName || "N/A"}
                    </span>
                  </div>
                  {(pass.referenceDocumentNo || pass.workOrderNumber) && (
                    <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-500">Ref / Work Order No</span>
                      <span className="text-sm font-bold text-slate-800 sm:text-right">
                        {pass.referenceDocumentNo || pass.workOrderNumber}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-500">Application Date</span>
                    <span className="text-sm font-medium text-slate-800 sm:text-right">
                      {createdAtStr
                        ? new Date(createdAtStr).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "-"}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-500">
                          Pass Type
                      </span>

                      <span className="text-sm font-bold text-[#0a1e4d] sm:text-right tracking-wide">
                          {pass.returnablePass || pass.nonReturnablePass
                              ? "Regular"
                              : pass.surplusPass
                              ? "Surplus"
                              : pass.debrisPass
                              ? "Debris"
                              : "N/A"}
                      </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1 items-start sm:items-center">
                    <span className="text-xs font-semibold text-slate-500">Status</span>
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${overallStyle.badge}`}>
                      {displayStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Movement details */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-5">
                  <MapPinned className="h-5 w-5 text-green-600 shrink-0" />
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                    Movement Details
                  </h3>
                </div>
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-500">Location</span>
                    <span className="text-sm font-medium text-slate-800 sm:text-right">
                      {Array.isArray(pass.permittedGates) && pass.permittedGates.length > 0
                        ? pass.permittedGates.map((g) => g.name || g.code || g).join(", ")
                        : (pass.locationOther || pass.locationFrom || pass.locationTo || "N/A")}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-500">Department</span>
                    <span className="text-sm font-medium text-slate-800 sm:text-right">
                      {getDepartmentLabel(pass.concernedDepartment)}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-500">Purpose</span>
                    <span className="text-sm font-medium text-slate-800 sm:text-right">
                      {pass.purposeOther || pass.purpose || "N/A"}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-500">Valid From</span>
                    <span className="text-sm font-medium text-slate-800 sm:text-right">
                      {(() => {
                        const val = pass.validFrom || pass.entryDate;
                        if (!val) return "-";
                        if (typeof val === "string" && (val.includes("am") || val.includes("pm") || val.includes("AM") || val.includes("PM"))) {
                          return val;
                        }
                        try {
                          const d = new Date(val);
                          if (!isNaN(d.getTime())) {
                            return `${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}, 12:00 AM`;
                          }
                        } catch (_) {}
                        return String(val);
                      })()}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-500">Valid Till</span>
                    <span className="text-sm font-semibold text-emerald-700 sm:text-right">
                      {(() => {
                        const isExt = Boolean(pass.isExtended || pass.is_extended);
                        const extTo = pass.extendedTo || pass.extended_to;
                        const origExp = pass.originalExpiryDate || pass.expiryDate || pass.validTo;

                        let targetDate = origExp;
                        let isPassExtended = false;

                        if (origExp) {
                          const origD = new Date(origExp);
                          origD.setHours(23, 59, 59, 999);
                          if (origD.getTime() < Date.now()) {
                            if (isExt && extTo) {
                              targetDate = extTo;
                              isPassExtended = true;
                            }
                          } else if (isExt && extTo) {
                            targetDate = extTo;
                            isPassExtended = true;
                          }
                        } else if (isExt && extTo) {
                          targetDate = extTo;
                          isPassExtended = true;
                        }

                        if (!targetDate) targetDate = pass.validTillDate || pass.validTill;
                        if (!targetDate) return "-";

                        let formatted = targetDate;
                        if (typeof targetDate === "string" && (targetDate.includes("am") || targetDate.includes("pm") || targetDate.includes("AM") || targetDate.includes("PM"))) {
                          formatted = targetDate;
                        } else {
                          try {
                            const d = new Date(targetDate);
                            if (!isNaN(d.getTime())) {
                              formatted = `${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}, 11:59 PM`;
                            }
                          } catch (_) {}
                        }

                        return (
                          <span className="inline-flex items-center gap-1.5 justify-end flex-wrap">
                            <span>{formatted}</span>
                            {isPassExtended && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                Extended
                              </span>
                            )}
                          </span>
                        );
                      })()}
                    </span>
                  </div>
                </div>
              </div>

            </div>

            {/* Attached Documents — Requisition Letter & Work Order / Reference Document */}
            {(pass.requisitionLetterFilePath ||
              pass.workOrderFilePath ||
              pass.referenceDocumentNo ||
              pass.workOrderNumber) && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-600 shrink-0" />
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                      Attached Documents
                    </h3>
                  </div>
                  {(pass.referenceDocumentNo || pass.workOrderNumber) && (
                    <span className="text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
                      Ref / Work Order No: <span className="font-bold text-[#0a1e4d]">{pass.referenceDocumentNo || pass.workOrderNumber}</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {pass.requisitionLetterFilePath && (
                    <button
                      onClick={() =>
                        handleViewRequestDoc(
                          pass.id,
                          "requisitionLetter",
                          pass.requisitionLetterFilePath,
                        )
                      }
                      className="bg-blue-50 text-blue-700 border border-blue-200 px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-blue-100 transition-colors shadow-sm"
                    >
                      <FileText className="h-4 w-4 text-blue-600" /> View Requisition Letter
                    </button>
                  )}
                  {pass.workOrderFilePath && (
                    <button
                      onClick={() =>
                        handleViewRequestDoc(
                          pass.id,
                          "workOrder",
                          pass.workOrderFilePath,
                        )
                      }
                      className="bg-orange-50 text-orange-700 border border-orange-200 px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-orange-100 transition-colors shadow-sm"
                    >
                      <FileCheck2 className="h-4 w-4 text-orange-600" /> View Reference Document
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Material review: compact clickable rows, each opens its own modal */}
            {applicablePassKeys.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3 px-1">
                  <h4 className="text-xs font-black text-[#0a1e4d] uppercase tracking-widest flex items-center gap-2">
                    <Package className="h-4 w-4" /> Material Details
                  </h4>
                  {isRequestCompleted && !isOverallRejected && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setIsHistoryOpen(true)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-2xs cursor-pointer"
                        title="View Material Movement History"
                      >
                        <History className="h-3.5 w-3.5 text-orange-600" />
                        Movement history
                      </button>
                      <button
                        onClick={handlePrintQR}
                        disabled={printingKey === "unified"}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-orange-600 text-white hover:bg-orange-700 shadow-sm"
                      >
                        {printingKey === "unified" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <QrCode className="h-3.5 w-3.5" />
                        )}
                        Print Material Pass (QR)
                      </button>
                    </div>
                  )}
                </div>

                {/* Excluded items banner with separate counts for Returnable and Non-Returnable */}
                {totalExcludedCount > 0 && (
                  <div className="mb-3.5 p-3.5 rounded-xl bg-rose-50/90 border border-rose-200 flex items-center justify-between gap-3 flex-wrap shadow-2xs">
                    <div className="flex items-center gap-2.5">
                      <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                      <div className="text-xs text-rose-950 font-medium flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-rose-900">Items Excluded by Department:</span>
                        {pass.returnablePass && (
                          <span className="inline-flex items-center gap-1 bg-white/80 px-2 py-0.5 rounded-md border border-rose-200 text-slate-700">
                            <span className="font-semibold text-slate-600">Returnable Pass:</span>
                            <span className={`font-bold ${
                              retExcludedCount > 0 ? "text-rose-700" : "text-emerald-700"
                            }`}>
                              {retExcludedCount} excluded
                            </span>
                            <span className="text-slate-400 font-normal text-[11px]">({retTotalCount} items)</span>
                          </span>
                        )}
                        {pass.nonReturnablePass && (
                          <span className="inline-flex items-center gap-1 bg-white/80 px-2 py-0.5 rounded-md border border-rose-200 text-slate-700">
                            <span className="font-semibold text-slate-600">Non-Returnable Pass:</span>
                            <span className={`font-bold ${
                              nonRetExcludedCount > 0 ? "text-rose-700" : "text-emerald-700"
                            }`}>
                              {nonRetExcludedCount} excluded
                            </span>
                            <span className="text-slate-400 font-normal text-[11px]">({nonRetTotalCount} items)</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300">
                      {totalExcludedCount} Total Excluded
                    </span>
                  </div>
                )}
                {applicablePassKeys.map((key) => {
                  const meta = PASS_TYPE_META[key];
                  return (
                    <MaterialPassSummaryRow
                      key={key}
                      meta={meta}
                      passData={pass[meta.dataKey]}
                      onOpen={openPassDetail}
                      onPrintQR={handlePrintQR}
                      isPrinting={printingKey === "unified"}
                      isRequestCompleted={isRequestCompleted}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end p-5 border-t border-slate-200 bg-white rounded-b-2xl">
            <button
              onClick={onClose}
              className="bg-[#0a1e4d] text-white px-8 py-2.5 rounded-xl shadow-lg font-bold hover:bg-opacity-90 transition-colors uppercase tracking-wider text-sm"
            >
              Close Details
            </button>
          </div>
        </div>
      </div>

      {/* Material Pass Detail View Modal — opened on top of the main modal */}
      {activeMeta && activePassData && (
        <MaterialPassDetailViewModal
          meta={activeMeta}
          passData={activePassData}
          onClose={closePassDetail}
          onPrintQR={handlePrintQR}
          isPrinting={printingKey === "unified"}
          onViewDoc={handleViewDoc}
          isRequestCompleted={isRequestCompleted}
        />
      )}

      {/* Document Viewer Modal Overlay */}
      {viewingDocUrl && (
        <div className="fixed inset-0 z-[200] bg-slate-900/85 backdrop-blur-sm flex items-center justify-center p-4 md:p-6 lg:p-10 animate-in fade-in duration-300">
          <div
            className={`bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
              isFullscreen ? "w-full h-full" : "w-full max-w-5xl h-[85vh]"
            }`}
          >
            {/* Header */}
            <div className="bg-slate-800 text-white px-6 py-4 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <FileText className="h-5 w-5 text-orange-500" />
                Document Viewer
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="bg-slate-700 hover:bg-slate-600 p-2 rounded-lg transition-colors"
                  title={isFullscreen ? "Exit Fullscreen" : "Maximize"}
                >
                  {isFullscreen ? (
                    <Minimize className="h-5 w-5" />
                  ) : (
                    <Maximize className="h-5 w-5" />
                  )}
                </button>
                <button
                  onClick={() => {
                    if (viewingDocUrl && String(viewingDocUrl).startsWith("blob:")) {
                      URL.revokeObjectURL(viewingDocUrl);
                    }
                    setViewingDocUrl(null);
                    setIsFullscreen(false);
                  }}
                  className="bg-slate-700 hover:bg-red-500 p-2 rounded-lg transition-colors"
                  title="Close Viewer"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Iframe / Image Container */}
            <div className="flex-1 w-full bg-slate-100 relative flex items-center justify-center p-4">
              {iframeLoading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50">
                  <Loader2 className="h-10 w-10 text-[#ff6b00] animate-spin mb-4" />
                  <p className="text-slate-500 font-bold animate-pulse">
                    Loading document...
                  </p>
                </div>
              )}

              {isImage ? (
                <img
                  src={viewingDocUrl}
                  alt="Document Viewer"
                  className="max-w-full max-h-full object-contain relative z-0 drop-shadow-lg rounded-md"
                  onLoad={() => setIframeLoading(false)}
                />
              ) : (
                <iframe
                  src={viewingDocUrl}
                  className="w-full h-full border-none relative z-0 bg-white"
                  title="Document Viewer"
                  onLoad={() => setIframeLoading(false)}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Material Movement Audit Log Modal */}
      {pass && (
        <MaterialMovementHistoryModal
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          passRequestId={pass.id || pass.passId}
          originType={pass.originType || "REGULAR"}
          referenceNo={pass.referenceNo || pass.passNo || `REQ-${pass.id || pass.passId}`}
        />
      )}
    </>
  );
}