"use client";

import React, { useState } from "react";
import {
  X,
  Package,
  Recycle,
  Flame,
  ShieldCheck,
  LogIn,
  LogOut,
  ChevronDown,
  ChevronUp,
  XCircle,
  CheckCircle2,
} from "lucide-react";

const DESC_TRUNCATE_LEN = 40;

export default function VendorMaterialCategoryModal({
  isOpen,
  onClose,
  category,
  items = [],
  referenceNo,
  isApproved = true,
}) {
  const [movementFilter, setMovementFilter] = useState("ENTRY"); // "ENTRY" | "EXIT"
  const [activeDetailTab, setActiveDetailTab] = useState("application"); // "application" | "status"
  const [expandedDesc, setExpandedDesc] = useState({});

  if (!isOpen) return null;

  const isReturnable = category === "RETURNABLE";
  const effectiveFilter = isReturnable ? movementFilter : "ENTRY";
  const categoryItems = (items || []).filter(
    (it) => it.materialType === category
  );

  const Icon = isReturnable ? Recycle : Package;
  const categoryTitle = isReturnable
    ? "Returnable Materials"
    : "Non-Returnable Materials";

  const toggleDesc = (idx) => {
    setExpandedDesc((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in zoom-in-95 duration-200">
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${isApproved ? "max-w-6xl" : "max-w-5xl"} flex flex-col max-h-[90vh] overflow-hidden border border-slate-200`}>
        {/* Header */}
        <div className="flex justify-between items-center gap-2 px-5 py-4 bg-[#0a1e4d] text-white">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                isReturnable
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                  : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
              }`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs uppercase tracking-wider text-slate-300 font-bold">
                  {categoryTitle}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  APPROVED
                </span>
              </div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Pass #{referenceNo}</span>
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Subheader & Movement Filter Bar */}
        <div className="px-5 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between shrink-0 flex-wrap gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h4 className="text-xs font-black text-[#0a1e4d] uppercase tracking-widest flex items-center gap-2">
              <Icon className="h-4 w-4" />
              {categoryItems.length} item{categoryItems.length === 1 ? "" : "s"}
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
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Movement Filter (ONLY on Item status tab) */}
            {isApproved && activeDetailTab === "status" && (
              <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider mr-1">
                  Movement:
                </span>
                {isReturnable ? (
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
          </div>
        </div>

        {/* Scrollable Table */}
        <div className="overflow-y-auto flex-1">
          <div className="overflow-x-auto">
            <table className={`w-full table-fixed text-left text-sm ${isApproved && activeDetailTab === "status" ? "min-w-[800px]" : "min-w-[850px]"}`}>
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                {isApproved && activeDetailTab === "status" ? (
                  <tr>
                    <th className="w-12 p-3 font-semibold text-slate-600 uppercase text-xs">
                      S.No.
                    </th>
                    <th className="w-[35%] p-3 font-semibold text-slate-600 uppercase text-xs">
                      Material Item
                    </th>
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
                    <th className="w-12 p-3 font-semibold text-slate-600 uppercase text-xs">
                      S.No.
                    </th>
                    <th className="w-[20%] p-3 font-semibold text-slate-600 uppercase text-xs">
                      Item Name
                    </th>
                    <th className="w-36 p-3 font-semibold text-slate-600 uppercase text-xs text-center">
                      Hazardous Status
                    </th>
                    <th className="w-20 p-3 font-semibold text-slate-600 uppercase text-xs text-center">
                      Quantity
                    </th>
                    <th className="w-20 p-3 font-semibold text-slate-600 uppercase text-xs text-center">
                      Unit
                    </th>
                    <th className="w-[24%] p-3 font-semibold text-slate-600 uppercase text-xs">
                      Description
                    </th>
                    <th className="w-[18%] p-3 font-semibold text-slate-600 uppercase text-xs text-center">
                      Approved Qty
                    </th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categoryItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isApproved && activeDetailTab === "status" ? 5 : 7}
                      className="p-6 text-center text-sm text-slate-400 italic"
                    >
                      No materials listed for this category.
                    </td>
                  </tr>
                ) : (
                  categoryItems.map((item, index) => {
                    const isHazardous = Boolean(item.isHazardous);

                    // Unspecified non-returnable check
                    const rawUnitStr = String(
                      item.unitName || item.unit || ""
                    ).trim().toUpperCase();
                    const isUnitNA =
                      !item.unitId &&
                      (!rawUnitStr ||
                        rawUnitStr === "NA" ||
                        rawUnitStr === "N/A" ||
                        rawUnitStr === "-" ||
                        rawUnitStr === "NONE");
                    const rawReqVal = item.requestedQty ?? item.quantity;
                    const isReqNA =
                      rawReqVal == null ||
                      rawReqVal === "" ||
                      rawReqVal === "NA" ||
                      rawReqVal === "N/A" ||
                      rawReqVal === "-";
                    const rawAppVal = item.approvedQty;
                    const isAppNA =
                      rawAppVal == null ||
                      rawAppVal === "" ||
                      rawAppVal === "NA" ||
                      rawAppVal === "N/A" ||
                      rawAppVal === "-";

                    const isNonRetUnspecified =
                      !isReturnable &&
                      (item.quantityMode === "UNSPECIFIED" ||
                        (isUnitNA && isReqNA && isAppNA));

                    // Movement tracking calculations
                    const totalEnteredVal = Number(item.totalEnteredQty || 0);
                    const insidePortVal = Number(item.insidePortQty || 0);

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
                        displayThird = Math.max(
                          0,
                          totalEnteredVal - insidePortVal
                        );
                      } else {
                        const appQty =
                          item.approvedQty != null && item.approvedQty !== ""
                            ? Number(item.approvedQty)
                            : Number(item.requestedQty || 0);
                        displayThird = Math.max(0, appQty - totalEnteredVal);
                      }
                    }

                    const descText = item.description || "";
                    const isDescLong = descText.length > DESC_TRUNCATE_LEN;
                    const isDescExpanded = !!expandedDesc[index];

                    if (isApproved && activeDetailTab === "status") {
                      return (
                        <tr key={item.id || index} className="hover:bg-slate-50/70 bg-white transition-colors">
                          <td className="p-3 align-top text-slate-800 font-mono font-bold text-xs">
                            {index + 1}
                          </td>
                          <td className="p-3 align-top font-bold text-[#0a1e4d]">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span>{item.name}</span>
                              {isHazardous ? (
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
                      <tr key={item.id || index} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 align-top text-slate-800 font-mono font-bold text-xs">
                          {index + 1}
                        </td>
                        <td className="p-3 align-top font-bold text-[#0a1e4d]">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span>{item.name}</span>
                            {item.isExcluded && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200">
                                <XCircle className="h-3 w-3 text-rose-500 shrink-0" />
                                Excluded
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 align-top text-center">
                          {isHazardous ? (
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
                        <td className="p-3 align-top text-center text-xs font-medium text-slate-700">
                          {isNonRetUnspecified
                            ? "NA"
                            : item.requestedQty ?? "—"}
                        </td>
                        <td className="p-3 align-top text-center text-xs font-medium text-slate-700">
                          {isNonRetUnspecified
                            ? "NA"
                            : item.unitName || item.unit || "—"}
                        </td>
                        <td className="p-3 align-top text-xs text-slate-600">
                          {descText ? (
                            <div>
                              <span>
                                {isDescLong && !isDescExpanded
                                  ? `${descText.slice(0, DESC_TRUNCATE_LEN)}...`
                                  : descText}
                              </span>
                              {isDescLong && (
                                <button
                                  type="button"
                                  onClick={() => toggleDesc(index)}
                                  className="ml-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-0.5 cursor-pointer"
                                >
                                  {isDescExpanded ? (
                                    <>
                                      Less <ChevronUp className="h-3 w-3" />
                                    </>
                                  ) : (
                                    <>
                                      More <ChevronDown className="h-3 w-3" />
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">—</span>
                          )}
                        </td>
                        <td className="p-3 align-top text-center text-xs font-bold text-emerald-800">
                          {isNonRetUnspecified
                            ? "NA"
                            : item.approvedQty ?? item.requestedQty ?? "—"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-600">
          <div>
            Showing <span className="font-bold text-slate-800">{categoryItems.length}</span>{" "}
            items in {categoryTitle}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

