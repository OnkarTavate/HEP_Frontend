"use client";
/* eslint-disable @next/next/no-img-element -- camera stills are sized by the original gate CSS */

/**
 * CISF Gate Management System — TV signage display (read-only).
 *
 * A passive variant of ../cisf_gate/page.js for a wall-mounted TV at the gate: the same
 * three-card layout and sample data, but nothing is clickable or editable — there is no mouse or
 * keyboard at the gate, and on the real deployment every value here comes from the live
 * verification feed rather than from a person toggling it. Shared fit-to-screen / clock / data-row
 * logic lives in ../cisf_gate/shared.js. Styles: ../cisf_gate/cisf-gate.css (scoped under
 * .cisf-gate, shared with the kiosk screen since the two are visually identical save for
 * interactivity).
 *
 * Served at /cisf_gate_tv. Not currently exposed on the CISF subdomain (src/proxy.js only allows
 * /cisf_gate there) — add it to that allow-list if this should be reachable at the gate's own
 * hostname too.
 */

import { useRef } from "react";
import {
  GATE_DATA,
  useFitToScreen,
  useHideIdleCursor,
  useClock,
  refTagStyle,
  passTypeStyle,
  passNoStyle,
  validityStyle,
  monoStyle,
  containerBoxStyle,
  sizeBoxStyle,
  CardIcon,
  Validity,
  IdProof,
  Overstay,
  DataRow,
} from "../cisf_gate/shared";

// Passive display: every card is a straight readout of GATE_DATA, not an operator's toggle. Once
// a live feed is wired up, derive these from its verdicts instead of hardcoding "all clear".
const CARDS_OK = { visitor: true, vehicle: true, cargo: true };

/** Non-interactive status strip at the bottom of each card — same look as the kiosk's clickable
 *  VerifyStrip, as a plain status readout instead of a button. */
function StatusStrip({ ok, icon, title, okLabel, failLabel, glow = 14 }) {
  return (
    <div
      role="status"
      style={{
        marginTop: 6,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: ok ? "linear-gradient(135deg, #0a3d1f, #166534)" : "linear-gradient(135deg, #500707, #881337)",
        border: `1.5px solid ${ok ? "#22c55e" : "#ef4444"}`,
        borderRadius: 8,
        padding: "6px 12px",
        flexShrink: 0,
        minHeight: 44,
        boxSizing: "border-box",
        boxShadow: ok ? `0 0 ${glow}px rgba(34, 197, 94, ${glow > 14 ? 0.28 : 0.2})` : "0 0 14px rgba(239, 68, 68, 0.25)",
        width: "100%",
        fontFamily: "inherit",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
        <div
          aria-hidden="true"
          style={{
            width: 30,
            height: 30,
            borderRadius: "50%",
            background: ok ? "rgba(34, 197, 94, 0.18)" : "rgba(239, 68, 68, 0.18)",
            border: `2px solid ${ok ? "#22c55e" : "#ef4444"}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 15,
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 900,
              color: "#ffffff",
              fontFamily: '"Inter", Arial, sans-serif',
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {title}
          </div>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          background: ok ? "rgba(34, 197, 94, 0.3)" : "rgba(239, 68, 68, 0.25)",
          border: `2px solid ${ok ? "#4ade80" : "#f87171"}`,
          borderRadius: 20,
          padding: "4px 12px",
          flexShrink: 0,
        }}
      >
        <div
          className="dot"
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: ok ? "#ffffff" : "#ef4444",
            boxShadow: ok ? "0 0 8px #ffffff" : "0 0 6px #ef4444",
            animation: "cisf-blink 1.8s ease-in-out infinite",
          }}
        />
        <span
          style={{
            fontSize: 11.5,
            fontWeight: 900,
            color: ok ? "#ffffff" : "#fca5a5",
            letterSpacing: "0.8px",
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          {ok ? okLabel : failLabel}
        </span>
      </div>
    </div>
  );
}

/** Read-only stand-in for an <input>: same visual style, just not editable (no mouse/keyboard at
 *  a gate TV). */
function ReadOnlyField({ value, style, className }) {
  return (
    <div className={className} style={{ ...style, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {value}
    </div>
  );
}

/* ─────────────────────────── Page ─────────────────────────── */
export default function CisfGateTvPage() {
  const rootRef = useRef(null);
  useFitToScreen(rootRef);
  useHideIdleCursor(rootRef);
  const { time, date } = useClock();
  const camTime = time || "--:--:--";

  const allClear = CARDS_OK.visitor && CARDS_OK.vehicle && CARDS_OK.cargo;
  const failures = [
    !CARDS_OK.visitor && "Visitor Face Mismatch",
    !CARDS_OK.vehicle && "Vehicle Pass Rejected",
    !CARDS_OK.cargo && "Cargo Customs Detention",
  ].filter(Boolean);

  const { visitor, vehicle, cargo } = GATE_DATA;

  return (
    <div className="cisf-gate cisf-prefit" ref={rootRef}>
      {/* TRICOLOR BAR */}
      <div className="tricolor">
        <span className="saffron" />
        <span className="white" />
        <span className="green" />
      </div>

      {/* MAIN HEADER */}
      <div className="goi-header">
        <div className="goi-header-inner">
          <div className="goi-brand">
            <img src="/cisf/cisf-logo.jpg" alt="CISF - Central Industrial Security Force Emblem" className="emblem" width={48} height={48} />
            <div className="goi-titles">
              <h1>Government of India — CISF Gate Management System</h1>
              <p>Ministry of Ports, Shipping &amp; Waterways &nbsp;|&nbsp; Chennai Port Authority</p>
            </div>
          </div>

          <div className="goi-right">
            <div className="clock-block">
              <div className="clock-time" aria-live="off" aria-atomic="true">
                {time || "00:00:00"}
              </div>
              <div className="clock-date">{date || "-- --- ----"}</div>
            </div>
            <div className="system-status" role="status" aria-label="System status: Online">
              <div className="status-dot" aria-hidden="true" />
              <span>SYSTEM ONLINE</span>
            </div>
          </div>
        </div>
      </div>

      {/* INFO / SUBHEADER BAR */}
      <div className="info-bar">
        <div className="info-bar-inner">
          <div className="info-pills">
            <div className="pill">
              <span className="pill-label">Gate</span>
              <span className="pill-value">{GATE_DATA.gate}</span>
            </div>
            <div className="pill">
              <span className="pill-label">Lane</span>
              <span className="pill-value">{GATE_DATA.lane}</span>
            </div>
            <div className="pill">
              <span className="pill-label">Direction</span>
              <span className="pill-value">ENTRY</span>
            </div>
          </div>
        </div>
      </div>

      {/* PERSISTENT STATUS BANNER — the passive display's single focal indicator, always on,
          replacing the kiosk's click-to-open overlay. */}
      <div className={`tv-status-banner${allClear ? "" : " denied"}`} role="status" aria-live="polite">
        <div className="tv-status-ring" aria-hidden="true">
          <span className="tv-status-check">{allClear ? "✓" : "✕"}</span>
        </div>
        <div className="tv-status-text">
          <div className="tv-status-title">{allClear ? "ACCESS GRANTED" : "ACCESS DENIED — GATE LOCKED"}</div>
          <div className="tv-status-sub">
            {allClear ? "All Checks Cleared — Boom Barrier Lifted" : `PORT ENTRY NOT APPROVED: ${failures.join(" • ")}`}
          </div>
        </div>
      </div>

      {/* PAGE CONTENT */}
      <div className="page" id="main-content">
        <div className="panels">
          {/* PANEL 1: VISITOR / FRS */}
          <div className={`card${CARDS_OK.visitor ? "" : " denied"}`}>
            <div className="card-header blue">
              <h2 className="card-title">
                <CardIcon d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" />
                Visitor Pass &amp; Face Recognition
              </h2>
              <span style={refTagStyle}>REF: {visitor.ref}</span>
            </div>
            <div className="card-body">
              <div className="face-compare">
                <div className="face-slot live">
                  <div className="face-slot-label">Captured Face (Live)</div>
                  <div className="face-img">
                    <img src={visitor.liveImage} alt="Captured live CCTV face capture of visitor" width={400} height={300} fetchPriority="high" />
                    <div className="live-noise-overlay" aria-hidden="true" />
                    <div className="live-rec" aria-hidden="true">
                      <div className="live-rec-dot" />
                      <span className="live-rec-text">REC</span>
                    </div>
                    <div className="cam-tag" aria-hidden="true">
                      {CARDS_OK.visitor ? "FRS · CAM-01" : "FRS · CAM-01 · ✕ MISMATCH"}
                    </div>
                    <div className="cam-time" aria-hidden="true">
                      {camTime}
                    </div>
                  </div>
                </div>
                <div className="face-slot registered">
                  <div className="face-slot-label">Registered Face</div>
                  <div className="face-img">
                    <img src={visitor.registeredImage} alt="Registered face from database on file" width={400} height={300} fetchPriority="high" />
                    <div className="cam-tag" aria-hidden="true">
                      RF
                    </div>
                  </div>
                </div>
              </div>

              <DataRow label="FULL NAME">{visitor.name}</DataRow>
              <DataRow label="ID PROOF" valueStyle={monoStyle}>
                <IdProof text={visitor.idProof} />
              </DataRow>
              <DataRow label="COMPANY">{visitor.company}</DataRow>
              <DataRow label="PURPOSE">{visitor.purpose}</DataRow>
              <DataRow label="VEHICLE">{visitor.vehicle}</DataRow>
              <DataRow label="PASS TYPE" valueStyle={passTypeStyle}>
                {visitor.passType} : <span className="nowrap" style={passNoStyle}>{visitor.passNo}</span>
              </DataRow>
              <DataRow label="VALID FROM - TILL" valueStyle={validityStyle}>
                <Validity text={visitor.validity} />
              </DataRow>
              <DataRow label="OVERSTAY PERIOD">
                <Overstay value={visitor.overstay} />
              </DataRow>
              <DataRow label="PASS STATUS">
                <span className={`card-status-pill${CARDS_OK.visitor ? "" : " denied"}`}>{CARDS_OK.visitor ? "✓ APPROVED" : "✕ REJECTED"}</span>
              </DataRow>

              <StatusStrip ok={CARDS_OK.visitor} icon="🧑" title="Visitor Pass & Face Recognition" okLabel="✓ VERIFIED" failLabel="✕ DENIED" />
            </div>
          </div>

          {/* PANEL 2: VEHICLE / ANPR */}
          <div className={`card${CARDS_OK.vehicle ? "" : " denied"}`}>
            <div className="card-header orange">
              <h2 className="card-title">
                <CardIcon d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5H6.5c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.04 3H5.81l1.04-3zM19 17H5v-5h14v5z" />
                Vehicle Pass &amp; ANPR Validation
              </h2>
              <span style={refTagStyle}>REF: {vehicle.ref}</span>
            </div>
            <div className="card-body">
              <div className="cam-box">
                <img src={vehicle.image} alt="ANPR camera feed showing vehicle at weighbridge, Gate 0 Lane A" width={640} height={360} fetchPriority="high" />
                <div className="cam-tag" aria-hidden="true">
                  {CARDS_OK.vehicle ? "ANPR · CAM-02 · GATE-0-A" : "ANPR · CAM-02 · ⚠ FLAGGED"}
                </div>
                <div className="cam-time" aria-hidden="true">
                  {camTime}
                </div>
              </div>

              <div className="data-row">
                <span className="dr-label">REGISTRATION NO.</span>
                <ReadOnlyField value={vehicle.registrationNo} className="plate-number" />
              </div>

              <DataRow label="BLACKLIST CHECK">
                <span className={CARDS_OK.vehicle ? "badge-ok" : "badge-fail"}>{CARDS_OK.vehicle ? "✓ Clear" : "✕ Blacklisted"}</span>
              </DataRow>
              <DataRow label="COMPANY">{vehicle.company}</DataRow>
              <DataRow label="PURPOSE">{vehicle.purpose}</DataRow>
              <DataRow label="PASS TYPE" valueStyle={passTypeStyle}>
                {vehicle.passType} : <span className="nowrap" style={passNoStyle}>{vehicle.passNo}</span>
              </DataRow>
              <DataRow label="VALID FROM - TILL" valueStyle={validityStyle}>
                <Validity text={vehicle.validity} />
              </DataRow>
              <DataRow label="OVERSTAY PERIOD">
                <Overstay value={vehicle.overstay} />
              </DataRow>
              <DataRow label="PASS STATUS">
                <span className={`card-status-pill${CARDS_OK.vehicle ? "" : " denied"}`}>{CARDS_OK.vehicle ? "✓ APPROVED" : "✕ REJECTED"}</span>
              </DataRow>

              <StatusStrip ok={CARDS_OK.vehicle} icon="🚗" title="Vehicle Pass & ANPR Validation" okLabel="✓ VERIFIED" failLabel="✕ NOT APPROVED" />
            </div>
          </div>

          {/* PANEL 3: CARGO / CONTAINER */}
          <div className={`card${CARDS_OK.cargo ? "" : " denied"}`}>
            <div className="card-header teal">
              <h2 className="card-title">
                <CardIcon d="M4 20h16a2 2 0 002-2V8a2 2 0 00-2-2h-3V4H7v2H4a2 2 0 00-2 2v10a2 2 0 002 2zM9 6h6v2H9V6zm11 12H4V10h16v8z" />
                Cargo &amp; Container Scan Status
              </h2>
              <span style={refTagStyle}>REF: {cargo.ref}</span>
            </div>
            <div className="card-body">
              <div className="cam-box">
                <img src={cargo.image} alt="AI camera feed showing container number recognition scan at Gate 0" width={640} height={360} fetchPriority="high" />
                <div className="cam-tag" aria-hidden="true">
                  AI-CAM · Container · GATE-0-A
                </div>
                <div className="cam-time" aria-hidden="true">
                  {camTime}
                </div>
              </div>

              {cargo.containers.map((c, i) => {
                const n = i + 1;
                return (
                  <div className="data-row" style={{ padding: "4px 0", alignItems: "center" }} key={n}>
                    <span className="dr-label" style={{ fontSize: 13, minWidth: 96 }}>
                      CONTAINER {n}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, flex: 1, minWidth: 0 }}>
                      {/* Export / Import tag (read-only) */}
                      <div
                        aria-label="Export"
                        style={{
                          flex: "0 0 auto",
                          minWidth: 34,
                          height: 30,
                          border: "2px solid #001e6e",
                          borderRadius: 4,
                          background: "#001e6e",
                          color: "#fff",
                          padding: "1px 4px",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 0,
                        }}
                      >
                        <span aria-hidden="true" style={{ fontFamily: '"Inter", Arial, sans-serif', fontSize: 13, fontWeight: 800, lineHeight: 1 }}>
                          E
                        </span>
                        <span
                          aria-hidden="true"
                          style={{ fontSize: 7, fontWeight: 800, letterSpacing: "0.5px", textTransform: "uppercase", lineHeight: 1, color: "#ffffff" }}
                        >
                          EXP
                        </span>
                      </div>
                      {/* Size (20/40) */}
                      <ReadOnlyField value={c.size} style={sizeBoxStyle} />
                      {/* Container number */}
                      <ReadOnlyField value={c.number} style={containerBoxStyle} />
                    </div>
                  </div>
                );
              })}

              <DataRow label="Container EIR" valueStyle={{ fontFamily: '"Courier New", monospace', fontSize: 14.5, fontWeight: 900 }}>
                {cargo.containers.map((c, i) => (
                  <span key={c.eir || i}>
                    {i > 0 ? " | " : null}
                    <span className="nowrap">{c.eir || "—"}</span>
                  </span>
                ))}
              </DataRow>
              <DataRow label="Form 13 No." valueStyle={{ fontFamily: '"Courier New", monospace', fontSize: 14.5, fontWeight: 900 }}>
                {cargo.form13}
              </DataRow>
              <div className="data-row">
                <span className="dr-label">Form 13 Match</span>
                <span className={CARDS_OK.cargo ? "badge-ok" : "badge-fail"}>{CARDS_OK.cargo ? "✓ Matched" : "✕ Mismatch"}</span>
              </div>
              <DataRow label="Terminal">{cargo.terminal}</DataRow>
              <div className="data-row">
                <span className="dr-label">RapiScan (Cargo X-Ray)</span>
                <span className={CARDS_OK.cargo ? "badge-ok" : "badge-warn"}>{CARDS_OK.cargo ? "✓ Clear" : "⚠ Anomaly Detected"}</span>
              </div>
              <div className="data-row">
                <span className="dr-label">OOC Status</span>
                <span className={CARDS_OK.cargo ? "badge-ok" : "badge-fail"}>{CARDS_OK.cargo ? "✓ Completed" : "✕ Not Allowed"}</span>
              </div>

              <StatusStrip
                ok={CARDS_OK.cargo}
                icon="📦"
                title={CARDS_OK.cargo ? "✓ Cargo Identified" : "✕ Customs Inspection Required"}
                okLabel="ALL CLEAR"
                failLabel="✕ DETAINED"
                glow={18}
              />
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="goi-footer">
        <span>Government of India</span> &nbsp;|&nbsp; Ministry of Ports, Shipping &amp; Waterways &nbsp;|&nbsp; Chennai Port Authority
        &nbsp;|&nbsp; CISF Gate Management System &nbsp;|&nbsp; <span>NIC Powered</span>
      </div>
    </div>
  );
}
