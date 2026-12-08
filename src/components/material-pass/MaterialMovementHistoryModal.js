"use client";

import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  History,
  X,
  LogIn,
  LogOut,
  Clock,
  MapPin,
  User,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Package,
  Flame,
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Calendar,
} from "lucide-react";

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

export default function MaterialMovementHistoryModal({
  isOpen,
  onClose,
  passRequestId,
  originType = "REGULAR",
  token = null,
  referenceNo = "",
}) {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHistory = useCallback(async () => {
    if (!passRequestId) return;
    setLoading(true);
    setError(null);

    try {
      let res;
      if (token) {
        // Public vendor link
        const primaryUrl = `${AGENT_API}/vendor-material-pass/public/vendor-links/${encodeURIComponent(
          token
        )}/requests/${passRequestId}/movement-history`;
        try {
          res = await axios.get(primaryUrl);
        } catch (err) {
          const fallbackUrl = `${ADMIN_API}/vendor-material-pass/public/vendor-links/${encodeURIComponent(
            token
          )}/requests/${passRequestId}/movement-history`;
          res = await axios.get(fallbackUrl);
        }
      } else {
        // Authenticated user
        let authToken =
          typeof window !== "undefined"
            ? localStorage.getItem("accessToken")
            : null;
        if (authToken) authToken = authToken.replace(/^["']|["']$/g, "");
        const headers = {
          Authorization: authToken ? `Bearer ${authToken}` : undefined,
        };

        const primaryUrl = `${AGENT_API}/material-pass/movement-history/${passRequestId}?originType=${encodeURIComponent(
          originType || "REGULAR"
        )}`;
        try {
          res = await axios.get(primaryUrl, { headers });
        } catch (err) {
          const fallbackUrl = `${ADMIN_API}/material-pass/movement-history/${passRequestId}?originType=${encodeURIComponent(
            originType || "REGULAR"
          )}`;
          res = await axios.get(fallbackUrl, { headers });
        }
      }

      const rows = res.data?.data || [];
      setMovements(Array.isArray(rows) ? rows : []);
    } catch (err) {
      console.error("Failed to fetch material movement history:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load material movement history."
      );
    } finally {
      setLoading(false);
    }
  }, [passRequestId, originType, token]);

  useEffect(() => {
    if (isOpen) {
      fetchHistory();
    } else {
      setMovements([]);
      setError(null);
    }
  }, [isOpen, fetchHistory]);

  if (!isOpen) return null;

  const totalMovements = movements.length;
  const inMovements = movements.filter((m) => m.movement === "IN").length;
  const outMovements = movements.filter((m) => m.movement === "OUT").length;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-200">
        {/* Modal Header */}
        <div className="flex justify-between items-center gap-3 px-6 py-4.5 bg-[#0a1e4d] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-orange-500/20 border border-orange-400/30 flex items-center justify-center text-orange-400 shrink-0">
              <History className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold truncate">
                  Material Movement History
                </h2>
                {referenceNo && (
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/20 text-orange-200 font-bold">
                    {referenceNo}
                  </span>
                )}
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-orange-500/30 text-orange-200 border border-orange-400/30">
                  {originType || "REGULAR"} PASS
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Audit trail of materials allowed in and out through port gates
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/70 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Stats Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="text-slate-600">
              Total Recorded Movements:{" "}
              <strong className="text-slate-900 font-bold">
                {totalMovements}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              <LogIn className="h-3 w-3" /> {inMovements} Inward
            </span>
            <span className="inline-flex items-center gap-1 text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
              <LogOut className="h-3 w-3" /> {outMovements} Outward
            </span>
          </div>

          <button
            type="button"
            onClick={fetchHistory}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh history"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-6 space-y-4 flex-1 bg-slate-50/50">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
              <p className="text-xs font-medium">
                Loading movement audit log...
              </p>
            </div>
          ) : error ? (
            <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold">Unable to Load History</h4>
                <p className="text-xs text-rose-700 mt-1">{error}</p>
                <button
                  type="button"
                  onClick={fetchHistory}
                  className="mt-3 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors cursor-pointer"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : movements.length === 0 ? (
            <div className="text-center py-16 px-4 bg-white rounded-xl border border-dashed border-slate-200">
              <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3">
                <History className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800">
                No Movement History Recorded Yet
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Items from this material pass have not moved through port gates yet.
                Movement entries are recorded by CISF Gate Officers during Gate
                Inward (Entry) and Gate Outward (Exit).
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {movements.map((move, idx) => {
                const isIn = move.movement === "IN";
                const items = Array.isArray(move.items) ? move.items : [];

                return (
                  <div
                    key={move.movementAuditId || idx}
                    className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden transition-all hover:border-slate-300"
                  >
                    {/* Event Banner */}
                    <div
                      className={`px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b ${
                        isIn
                          ? "bg-emerald-50/70 border-emerald-100 text-emerald-950"
                          : "bg-orange-50/70 border-orange-100 text-orange-950"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-black uppercase tracking-wider ${
                            isIn
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "bg-orange-600 text-white shadow-xs"
                          }`}
                        >
                          {isIn ? (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          )}
                          {isIn ? "GATE INWARD (ENTRY)" : "GATE OUTWARD (EXIT)"}
                        </span>

                        <span className="flex items-center gap-1 font-bold text-xs">
                          <MapPin className="h-3.5 w-3.5 opacity-60" />
                          {move.gateName || `Gate ${move.gateId || "—"}`}
                          {move.gateCode && (
                            <span className="text-[10px] font-mono opacity-60">
                              ({move.gateCode})
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <span className="flex items-center gap-1 text-slate-600 font-mono">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {formatDateTime(move.dateTime || move.createdAt)}
                        </span>
                        <span className="flex items-center gap-1 font-medium text-slate-700 bg-white/70 px-2 py-0.5 rounded border border-slate-200/60">
                          <User className="h-3 w-3 text-slate-400" />
                          {move.officerName || "CISF Gate Officer"}
                        </span>
                      </div>
                    </div>

                    {/* Moved Items Table */}
                    <div className="p-4">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                        <Package className="h-3.5 w-3.5" />
                        <span>Materials Moved in this Event ({items.length})</span>
                      </div>

                      <div className="overflow-x-auto border border-slate-100 rounded-lg">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 text-[10px] uppercase tracking-wider">
                            <tr>
                              <th className="p-2.5 w-8 text-center">#</th>
                              <th className="p-2.5">Material Name</th>
                              <th className="p-2.5 text-center">Category</th>
                              <th className="p-2.5 text-center">Hazardous</th>
                              <th className="p-2.5 text-right">Quantity Moved</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700">
                            {items.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={5}
                                  className="p-3 text-center text-slate-400 italic text-xs"
                                >
                                  No item records found for this movement event.
                                </td>
                              </tr>
                            ) : (
                              items.map((it, itIdx) => {
                                const isHazardous = Boolean(it.isHazardous);
                                const isReturnable =
                                  String(it.materialType || "").toUpperCase() ===
                                  "RETURNABLE";
                                const isNonReturnable =
                                  String(it.materialType || "").toUpperCase() ===
                                    "NON_RETURNABLE" || !isReturnable;
                                const isUnitUnspecified =
                                  !it.unit ||
                                  it.unit === "N/A" ||
                                  it.unit === "NA" ||
                                  it.unit === "-" ||
                                  it.unit === "NONE";
                                const isUnspecifiedNonRet =
                                  Boolean(it.isUnspecified) ||
                                  (isNonReturnable && isUnitUnspecified);

                                return (
                                  <tr
                                    key={it.itemAuditId || itIdx}
                                    className="hover:bg-slate-50/60 transition-colors"
                                  >
                                    <td className="p-2.5 text-center font-mono text-slate-400 text-[11px]">
                                      {itIdx + 1}
                                    </td>
                                    <td className="p-2.5 font-bold text-slate-900">
                                      {it.name || "Material Item"}
                                    </td>
                                    <td className="p-2.5 text-center">
                                      <span
                                        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                          isReturnable
                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                            : "bg-blue-50 text-blue-700 border border-blue-200"
                                        }`}
                                      >
                                        {isReturnable
                                          ? "Returnable"
                                          : "Non-Returnable"}
                                      </span>
                                    </td>
                                    <td className="p-2.5 text-center">
                                      {isHazardous ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                                          <Flame className="h-3 w-3 text-red-600" />
                                          Hazardous
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200">
                                          <ShieldCheck className="h-3 w-3 text-emerald-600" />
                                          Non-Hazardous
                                        </span>
                                      )}
                                    </td>
                                    <td className="p-2.5 text-right font-mono font-bold">
                                      {isUnspecifiedNonRet ? (
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs text-slate-600 bg-slate-100 border border-slate-200 font-medium font-sans">
                                          (Unspecified qty)
                                        </span>
                                      ) : (
                                        <span
                                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs ${
                                            isIn
                                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                              : "bg-orange-50 text-orange-800 border border-orange-200"
                                          }`}
                                        >
                                          {isIn ? "+" : "−"}
                                          {it.qty} {it.unit || ""}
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
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-500">
            {movements.length > 0
              ? `Showing all ${movements.length} recorded gate movement events.`
              : "Audit logs are updated each time a gate officer allows materials."}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold text-xs hover:bg-slate-100 transition-colors cursor-pointer shadow-2xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

