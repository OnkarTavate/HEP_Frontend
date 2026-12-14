"use client";

/**
 * Live lookup for the "Blacklist Entity" form (ATM, Traffic Approval and
 * Traffic Manager portals).
 *
 * As soon as the typed Aadhaar / vehicle number / DL / company ID has a valid
 * format, it calls AAS `GET /blacklist/lookup` and:
 *   - tells the officer immediately if the entity is already blacklisted or has
 *     a pending blacklist request (under any entity type),
 *   - shows the matching pass / master / agent record, and
 *   - pre-fills the Name field (only while the officer hasn't typed their own).
 */

import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  ShieldAlert, Clock, CheckCircle2, Info, Loader2, Building2, User, Truck, CreditCard,
} from "lucide-react";

// Same formats the backend accepts in POST /blacklist/create.
const FORMATS = {
  VEHICLE: (v) => /^[A-Z]{2}[-\s]?[0-9]{1,2}[-\s]?[A-Z]{1,3}[-\s]?[0-9]{4}$/i.test(v),
  PERSON: (v) => /^\d{12}$/.test(v),
  DRIVER: (v) => /^\d{12}$/.test(v) || /^[A-Z]{2}[0-9]{13}$/i.test(v),
  // A loginId must be complete (190 + 6 digits) before looking it up.
  COMPANY: (v) => (/^190\d*$/.test(v) ? /^190\d{6}$/.test(v) : /^[a-zA-Z0-9_-]{3,20}$/.test(v)),
};

const NOUN = { VEHICLE: "vehicle", PERSON: "person", DRIVER: "driver", COMPANY: "company" };

// The create endpoint only accepts letters, spaces, dots and hyphens (2-100).
const toValidName = (raw) => {
  const cleaned = String(raw || "").replace(/[^a-zA-Z\s.-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  return cleaned.length >= 2 ? cleaned : "";
};

const fmtDate = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? "—" : dt.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
};

/**
 * @param {object}   opts
 * @param {string}   opts.apiBase      AAS base URL (…/api)
 * @param {Function} opts.getHeaders   returns auth headers
 * @param {string}   opts.entityType   VEHICLE | PERSON | DRIVER | COMPANY
 * @param {string}   opts.identifier   current identifier input
 * @param {string}   opts.currentName  current Name field value
 * @param {Function} opts.setName      (name) => void
 */
export function useBlacklistLookup({ apiBase, getHeaders, entityType, identifier, currentName, setName }) {
  // Settled lookup, tagged with the entity type + identifier it belongs to.
  const [settled, setSettled] = useState({ key: "", status: "idle", result: null, autoName: "" });

  // Latest props for the async callbacks (synced after render, never during it).
  const latest = useRef({ currentName, setName, getHeaders });
  const lastAutoName = useRef("");
  useEffect(() => {
    latest.current = { currentName, setName, getHeaders };
  });

  const value = String(identifier || "").trim();
  const ready = !!value && !!FORMATS[entityType]?.(value);
  const key = ready ? `${entityType}|${value}` : "";

  useEffect(() => {
    // Write (or clear) the auto-filled name without overwriting what the officer typed.
    const applyAutoName = (name) => {
      const current = (latest.current.currentName || "").trim();
      if (current && current !== lastAutoName.current) return;
      lastAutoName.current = name;
      if (current !== name) latest.current.setName?.(name);
    };

    if (!ready) {
      applyAutoName("");
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ entity_type: entityType, identifier: value });
        const res = await axios.get(`${apiBase}/blacklist/lookup?${params}`, {
          headers: latest.current.getHeaders?.() || {},
          signal: controller.signal,
        });
        const result = res.data || {};

        const rec = result.record;
        if (rec?.dateTo) {
          const to = new Date(rec.dateTo).getTime();
          const now = Date.now();
          rec.passActive = rec.passStatus === "approved" && to >= now && !rec.isBlocked;
          rec.passExpired = to < now;
        }

        const name = rec
          ? toValidName(entityType === "PERSON" || entityType === "DRIVER" ? rec.name : rec.company)
          : toValidName(result.blacklist?.[0]?.entity_name);
        applyAutoName(name);
        setSettled({ key: `${entityType}|${value}`, status: "done", result, autoName: name });
      } catch (err) {
        if (axios.isCancel?.(err) || err?.name === "CanceledError") return;
        setSettled({ key: `${entityType}|${value}`, status: "error", result: null, autoName: "" });
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [apiBase, entityType, value, ready]);

  const current = settled.key === key && key !== "";
  const status = !ready ? "idle" : current ? settled.status : "loading";
  const result = current ? settled.result : null;
  // The server refuses a new entry only when one is open for the SAME entity type.
  const blocking = status === "done" && (result?.blacklist || []).some((e) => e.entity_type === entityType);
  const autoFilled = status === "done" && !!settled.autoName && (currentName || "").trim() === settled.autoName;

  return { status, result, ready, blocking, autoFilled };
}

export function BlacklistLookupPanel({ lookup, entityType }) {
  if (!lookup.ready || lookup.status === "idle") return null;

  if (lookup.status === "loading") {
    return (
      <div className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Checking APACS records…
      </div>
    );
  }

  if (lookup.status === "error") {
    return (
      <div className="mt-2 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-700">
        <Info className="h-4 w-4 shrink-0" /> Could not check existing records right now. You can still continue.
      </div>
    );
  }

  const { blacklist = [], record, companyBlacklist = [] } = lookup.result || {};
  const noun = NOUN[entityType] || "entity";
  const RecordIcon = { VEHICLE: Truck, PERSON: User, DRIVER: CreditCard, COMPANY: Building2 }[entityType] || Info;

  const passActive = !!record?.passActive;
  const passExpired = !!record?.passExpired;

  return (
    <div className={`mt-2 space-y-2 transition-opacity ${lookup.status === "loading" ? "opacity-60" : ""}`}>
      {/* Existing blacklist entries */}
      {blacklist.map((e) => {
        const pending = e.status === "PENDING_BLACKLIST";
        const sameType = e.entity_type === entityType;
        const headline = pending
          ? `A blacklist request for this ${noun} is already pending ATM approval`
          : e.status === "UNBLACKLIST_REQUESTED"
            ? `This ${noun} is BLACKLISTED (unblacklist request under review)`
            : `This ${noun} is already BLACKLISTED`;
        return (
          <div
            key={e.id}
            className={`rounded-xl border px-3 py-2.5 text-xs ${pending ? "border-amber-300 bg-amber-50 text-amber-800" : "border-red-300 bg-red-50 text-red-800"}`}
          >
            <div className="flex items-start gap-2">
              {pending ? <Clock className="mt-0.5 h-4 w-4 shrink-0" /> : <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />}
              <div className="min-w-0 space-y-0.5">
                <p className="font-bold">
                  {headline}
                  {!sameType && <span className="font-semibold"> (recorded as {e.entity_type})</span>}
                </p>
                <p className="font-medium opacity-90 break-words">
                  {e.reason_code ? `Code ${e.reason_code} · ` : ""}{e.reason}
                </p>
                <p className="font-medium opacity-75">
                  Since {fmtDate(e.createdAt)}
                  {Number(e.penalty_amount) > 0 && ` · Penalty ₹${Number(e.penalty_amount).toLocaleString("en-IN")} (${e.penalty_status})`}
                  {` · Entry #${e.id}`}
                </p>
                {sameType && <p className="font-bold">A new blacklist entry cannot be raised for it.</p>}
              </div>
            </div>
          </div>
        );
      })}

      {/* Owning company is blacklisted */}
      {companyBlacklist.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/60 px-3 py-2.5 text-xs font-semibold text-red-700">
          <Building2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Its company {record?.company ? `“${record.company}”` : ""} ({record?.companyLoginId}) is{" "}
            {companyBlacklist[0].status === "PENDING_BLACKLIST" ? "pending blacklist approval" : "blacklisted"}.
          </span>
        </div>
      )}

      {/* Matching APACS record */}
      {record ? (
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2.5 text-xs text-slate-700">
          <div className="mb-1.5 flex items-center gap-2 font-bold text-sky-800">
            <RecordIcon className="h-4 w-4" />
            {record.source === "AGENT" ? "Registered company found" : record.source === "PASS" ? "Found in APACS pass records" : "Found in agent master records"}
            {lookup.autoFilled && (
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                <CheckCircle2 className="h-3 w-3" /> Name auto-filled
              </span>
            )}
          </div>
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
            {record.name && <Row label="Name" value={record.name} />}
            {record.vehicleType && <Row label="Vehicle type" value={record.vehicleType} />}
            {record.company && <Row label="Company" value={`${record.company}${record.companyLoginId ? ` (${record.companyLoginId})` : ""}`} />}
            {record.userTypeName && <Row label="Type" value={record.userTypeName} />}
            {record.accountStatus && <Row label="Account" value={record.accountStatus} />}
            {record.city && <Row label="City" value={record.city} />}
            {record.mobile && <Row label="Mobile" value={record.mobile} />}
            {record.passNo && <Row label="Latest pass" value={`${record.passNo} · ${record.passStatus}`} />}
            {record.dateTo && (
              <Row
                label="Validity"
                value={`${fmtDate(record.dateFrom)} – ${fmtDate(record.dateTo)}${passActive ? " (active)" : passExpired ? " (expired)" : ""}`}
              />
            )}
          </dl>
        </div>
      ) : (
        blacklist.length === 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-500">
            <Info className="h-4 w-4 shrink-0" /> Not blacklisted. No matching {noun} found in APACS records — enter the details manually.
          </div>
        )
      )}

      {record && blacklist.length === 0 && companyBlacklist.length === 0 && (
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
          <CheckCircle2 className="h-3.5 w-3.5" /> Not currently blacklisted.
        </p>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex min-w-0 gap-1.5">
      <dt className="shrink-0 font-semibold text-slate-500">{label}:</dt>
      <dd className="truncate font-bold text-slate-800" title={String(value)}>{value}</dd>
    </div>
  );
}
