"use client";
/* eslint-disable @next/next/no-img-element -- camera stills are sized by the original gate CSS */

/**
 * CISF Gate Management System — gate display (kiosk screen).
 *
 * Converted from "src/Web Final Changes CISF/APACSAGTE.html" (static HTML + vanilla JS)
 * to a React client component. Styles: ./cisf-gate.css (scoped under .cisf-gate).
 * Images: /public/cisf/.
 *
 * Served at /cisf_gate on the main host, and at the root of the CISF subdomain via
 * src/proxy.js (see docs/CISF_GATE_DEPLOYMENT.md).
 *
 * NOTE: GATE_DATA below is the sample data from the original design. Replace it with the
 * live gate-verification feed (FRS / ANPR / container OCR) when the backend is wired up.
 */

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

/* ─────────────────────────── Sample data (from the design) ─────────────────────────── */
const GATE_DATA = {
  gate: "GATE 0",
  lane: "Entry Lane A",
  visitor: {
    ref: "14785058",
    liveImage: "/cisf/visitor-live.png",
    registeredImage: "/cisf/visitor-registered.png",
    name: "THIRUMURUGAN",
    idProof: "DRIVING LICENCE :823969187556",
    company: "SUBHIKSHA LOGISTICS",
    purpose: "NEW PROJECTS",
    vehicle: "TWO WHEELER",
    passType: "VENDOR PASS",
    passNo: "2008261051 | 14645240",
    validity: "20-AUG-2026 15:49 - 27-AUG-2026 05:59",
    overstay: "NIL", // "NIL" = within validity; otherwise the overstay duration, e.g. "2 DAYS 04 HRS"
  },
  vehicle: {
    ref: "14785007",
    image: "/cisf/anpr-weighbridge.png",
    registrationNo: "UP91AT4254",
    company: "SUBHIKSHA LOGISTICS",
    purpose: "LOADING",
    passType: "DAILY",
    passNo: "2108260212 | 14648095",
    validity: "21-AUG-2026 08:25 - 22-AUG-2026 05:59",
    overstay: "NIL",
  },
  cargo: {
    ref: "14784965",
    image: "/cisf/container-ocr.jpg",
    containers: [
      { size: "20", number: "TCKU 123456-7", eir: "EIR-2026-118734" },
      { size: "20", number: "MEDU 987654-2", eir: "EIR-2026-118735" },
    ],
    form13: "F13-2025-0091",
    terminal: "CCTL",
  },
};

/* ─────────────────────────── Fit to any screen ───────────────────────────
   The gate screen must fill one screen with no scrolling on every desktop size (1024×768 up to
   4K / ultrawide). The whole screen is scaled with CSS zoom (--cisf-fit, see cisf-gate.css) to the
   LARGEST size at which:
     1. every card's content fits with some breathing room (CONTENT_FILL of the card height), and
     2. every data value stays on one line (wrapped rows make the spacing uneven).
   Small screens therefore zoom out, large screens zoom in to use the space. Phones (≤768px) keep
   the stacked, scrolling layout. */
const MIN_ZOOM = 0.45;
const MAX_ZOOM = 2.2; // e.g. 4K TVs
const NOWRAP_MIN_ZOOM = 0.55; // below this, allow wrapping rather than shrinking text further
const CONTENT_FILL = 0.92; // content may use at most 92% of a card's height (rest = spacing)
const STACK_GAIN = 1.12; // switch to stacked rows only if that makes text ≥12% larger

/** True when a data value has wrapped onto a second line. */
const isWrapped = (v) => {
  const lh = parseFloat(getComputedStyle(v).lineHeight);
  return Number.isFinite(lh) && v.offsetHeight > lh * 1.8;
};

function useFitToScreen(ref) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    // strict: require breathing room and no wrapped values; loose: only "nothing is cut off".
    const fits = (s, strict) => {
      el.style.setProperty("--cisf-fit", s.toFixed(4)); // forces a synchronous layout below
      for (const body of el.querySelectorAll(".card-body")) {
        if (body.scrollHeight > body.clientHeight + 1) return false;
        if (strict) {
          // rows don't stretch while measuring (.cisf-measuring), so this is the natural height
          const box = body.getBoundingClientRect();
          const last = body.lastElementChild;
          if (last && last.getBoundingClientRect().bottom - box.top > box.height * CONTENT_FILL) return false;
        }
      }
      if (strict) {
        for (const v of el.querySelectorAll(".card-body .dr-value")) {
          if (isWrapped(v)) return false;
        }
      }
      return true;
    };
    // Largest scale in [lo, hi] that fits (fit is monotonic: smaller zoom = more room).
    const search = (lo, hi, strict) => {
      if (fits(hi, strict)) return hi;
      let a = lo;
      let b = hi;
      for (let i = 0; i < 12; i += 1) {
        const mid = (a + b) / 2;
        if (fits(mid, strict)) a = mid;
        else b = mid;
      }
      return a;
    };

    // Best zoom for one row layout: inline (label | value) or stacked (label above value).
    const bestZoom = (stacked) => {
      el.classList.toggle("cisf-stacked", stacked);
      if (fits(NOWRAP_MIN_ZOOM, true)) return search(NOWRAP_MIN_ZOOM, MAX_ZOOM, true);
      return search(MIN_ZOOM, MAX_ZOOM, false); // very small window: just keep everything visible
    };

    const root = document.documentElement;
    const lockScroll = (lock) => {
      root.style.overflow = lock ? "hidden" : "";
      document.body.style.overflow = lock ? "hidden" : "";
    };

    const fit = () => {
      if (window.innerWidth <= 768) {
        lockScroll(false); // phones keep the stacked, scrolling layout
        el.classList.remove("cisf-stacked", "cisf-measuring");
        el.style.setProperty("--cisf-fit", "1");
        return;
      }
      lockScroll(true); // TV / desktop: the page never scrolls
      window.scrollTo(0, 0);
      el.classList.add("cisf-measuring");
      // Narrow / squarish screens (e.g. 1024×768) are limited by width: stacking label above value
      // halves the width each row needs, so the text can be much larger. Use it only when it wins
      // clearly; wide screens keep the inline rows.
      const inline = bestZoom(false);
      const stacked = bestZoom(true);
      const useStacked = stacked > inline * STACK_GAIN;
      const s = useStacked ? stacked : inline;
      el.classList.toggle("cisf-stacked", useStacked);
      el.classList.remove("cisf-measuring");
      fits(s, false);
    };

    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };
    fit();
    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule); // camera stills loaded
    document.fonts?.ready.then(schedule); // web fonts change text widths
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("load", schedule);
      lockScroll(false);
    };
  }, [ref]);
}

/* ─────────────────────────── TV: hide idle mouse pointer ─────────────────────────── */
const CURSOR_IDLE_MS = 3000;

function useHideIdleCursor(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let timer = 0;
    const wake = () => {
      el.classList.remove("cisf-idle");
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.add("cisf-idle"), CURSOR_IDLE_MS);
    };
    wake();
    window.addEventListener("mousemove", wake);
    window.addEventListener("mousedown", wake);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("mousedown", wake);
      el.classList.remove("cisf-idle");
    };
  }, [ref]);
}

/* ─────────────────────────── Live clock (hydration-safe) ─────────────────────────── */
const subscribeClock = (cb) => {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
};
const getClockSnapshot = () => Math.floor(Date.now() / 1000);
const getServerClockSnapshot = () => 0;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n) => String(n).padStart(2, "0");

function useClock() {
  const secs = useSyncExternalStore(subscribeClock, getClockSnapshot, getServerClockSnapshot);
  if (!secs) return { time: null, date: null };
  const now = new Date(secs * 1000);
  return {
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
    date: `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`,
  };
}

/* ─────────────────────────── Shared inline styles ─────────────────────────── */
const refTagStyle = {
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: "0.8px",
  textTransform: "uppercase",
  color: "rgba(255, 255, 255, 0.75)",
  background: "rgba(255, 255, 255, 0.12)",
  border: "1px solid rgba(255, 255, 255, 0.25)",
  borderRadius: 4,
  padding: "2px 8px",
  whiteSpace: "nowrap",
};
const passTypeStyle = { fontSize: 16, fontWeight: 800, color: "#00227a" };
const passNoStyle = { fontFamily: '"Courier New", monospace', fontSize: 15.5, fontWeight: 900, color: "#001845" };
const validityStyle = { fontSize: 15, fontWeight: 800, color: "#00227a" };
const monoStyle = { fontFamily: '"Courier New", monospace', letterSpacing: "0.5px" };
const containerBoxStyle = {
  flex: 1,
  minWidth: 0,
  height: 30,
  fontFamily: '"Courier New", monospace',
  fontSize: 14.5,
  fontWeight: 900,
  letterSpacing: 1,
  background: "#fff",
  color: "#001e6e",
  border: "2px solid #001e6e",
  borderRadius: 4,
  padding: "2px 8px",
  textTransform: "uppercase",
  boxShadow: "0 1px 4px rgba(0, 0, 0, 0.1)",
};
const sizeBoxStyle = {
  width: 32,
  height: 30,
  fontFamily: '"Inter", Arial, sans-serif',
  fontSize: 14.5,
  fontWeight: 900,
  letterSpacing: 0,
  border: "2px solid #001e6e",
  borderRadius: 4,
  padding: 0,
  textAlign: "center",
  background: "#e0ecff",
  color: "#001e6e",
  flexShrink: 0,
};

/* ─────────────────────────── Small pieces ─────────────────────────── */
function CardIcon({ d }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** "FROM - TILL" → each date stays on one line; the pair may wrap between them. */
function Validity({ text }) {
  const [from, till] = text.split(" - ");
  return (
    <>
      <span className="nowrap">{from}</span>
      {till ? <> - <span className="nowrap">{till}</span></> : null}
    </>
  );
}

/** "DRIVING LICENCE :823969187556" → the number never breaks mid-way. */
function IdProof({ text }) {
  const i = text.indexOf(":");
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i).trim()} : <span className="nowrap">{text.slice(i + 1).trim()}</span>
    </>
  );
}

/** Overstay period: "NIL" (within validity) → green; any duration → red. */
function Overstay({ value }) {
  const none = !value || value.toUpperCase() === "NIL";
  return <span className={none ? "badge-ok" : "badge-fail"}>{none ? "✓ NIL (Within Validity)" : `✕ ${value}`}</span>;
}

function DataRow({ label, children, valueStyle }) {
  return (
    <div className="data-row">
      <span className="dr-label">{label}</span>
      <span className="dr-value" style={valueStyle}>
        {children}
      </span>
    </div>
  );
}

/** Clickable verification strip at the bottom of each card (toggles the card's verdict). */
function VerifyStrip({ id, ok, icon, title, okLabel, failLabel, onToggle, glow = 14 }) {
  return (
    <button
      type="button"
      id={id}
      onClick={onToggle}
      title={`Click to toggle ${title} verification`}
      style={{
        cursor: "pointer",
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
        transition: "background 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease",
        width: "100%",
        textAlign: "left",
        fontFamily: "inherit",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
        <div
          className="vs-icon-box"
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
            aria-live="polite"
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
        className="vs-badge-box"
        aria-live="polite"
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
    </button>
  );
}

function ApproveButton({ allClear, failures, onClick, style, id }) {
  return (
    <button
      type="button"
      id={id}
      className={allClear ? "approved-btn" : "approved-btn denied"}
      onClick={onClick}
      title={allClear ? "All checks cleared — Click to grant access" : `Security Alert — ${failures.join(" | ")}`}
      style={style}
    >
      <span className="appr-check">{allClear ? "✓" : "✕"}</span>
      <span>{allClear ? "ALL CHECKS CLEARED • APPROVED" : "ACCESS DENIED • GATE LOCKED"}</span>
    </button>
  );
}

/* ─────────────────────────── Page ─────────────────────────── */
export default function CisfGatePage() {
  const rootRef = useRef(null);
  useFitToScreen(rootRef);
  useHideIdleCursor(rootRef);
  const { time, date } = useClock();
  const camTime = time || "--:--:--";

  const [isEntry, setIsEntry] = useState(true);
  const [cards, setCards] = useState({ visitor: true, vehicle: true, cargo: true });
  const [exportFlags, setExportFlags] = useState(GATE_DATA.cargo.containers.map(() => true)); // true = Export
  const [overlayOpen, setOverlayOpen] = useState(false);

  const overlayBtnRef = useRef(null);
  const prevFocusRef = useRef(null);

  const toggleCard = (key) => setCards((c) => ({ ...c, [key]: !c[key] }));
  const toggleEI = (i) => setExportFlags((f) => f.map((v, idx) => (idx === i ? !v : v)));

  const allClear = cards.visitor && cards.vehicle && cards.cargo;
  const failures = [
    !cards.visitor && "Visitor Face Mismatch",
    !cards.vehicle && "Vehicle Pass Rejected",
    !cards.cargo && "Cargo Customs Detention",
  ].filter(Boolean);

  const openOverlay = () => {
    prevFocusRef.current = document.activeElement;
    setOverlayOpen(true);
    // focus the dialog's button once it is visible
    requestAnimationFrame(() => overlayBtnRef.current?.focus());
  };
  const closeOverlay = () => {
    setOverlayOpen(false);
    const prev = prevFocusRef.current;
    prevFocusRef.current = null;
    if (prev && typeof prev.focus === "function") prev.focus();
  };
  const onOverlayKeyDown = (e) => {
    if (e.key === "Escape") {
      closeOverlay();
    } else if (e.key === "Tab") {
      // single focusable control: keep focus inside the dialog
      e.preventDefault();
      overlayBtnRef.current?.focus();
    }
  };

  const { visitor, vehicle, cargo } = GATE_DATA;

  return (
    <div className="cisf-gate" ref={rootRef}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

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
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "nowrap", flexShrink: 0, marginLeft: "auto" }}>
            {/* ENTRY / EXIT toggle */}
            <button
              type="button"
              className={`entry-exit-badge ${isEntry ? "entry" : "exit"}`}
              onClick={() => setIsEntry((v) => !v)}
              aria-label={`Gate mode: ${isEntry ? "Entry" : "Exit"} — Click to toggle Entry / Exit`}
              title="Click to toggle Entry / Exit"
            >
              <div className="ee-dot" aria-hidden="true" />
              <div className="ee-text">
                <span className="ee-main">{isEntry ? "ENTRY" : "EXIT"}</span>
                <span className="ee-sub">{isEntry ? "In-Gate · Click to switch" : "Out-Gate · Click to switch"}</span>
              </div>
              <span className="ee-arrow" aria-hidden="true">
                {isEntry ? "→" : "←"}
              </span>
            </button>

            <ApproveButton id="approvedGateBtn" allClear={allClear} failures={failures} onClick={openOverlay} />
          </div>
        </div>
      </div>

      {/* PAGE CONTENT */}
      <div className="page" id="main-content">
        <div className="panels">
          {/* PANEL 1: VISITOR / FRS */}
          <div className={`card${cards.visitor ? "" : " denied"}`} id="cardVisitor">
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
                      {cards.visitor ? "FRS · CAM-01" : "FRS · CAM-01 · ✕ MISMATCH"}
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
                <span className={`card-status-pill${cards.visitor ? "" : " denied"}`}>{cards.visitor ? "✓ APPROVED" : "✕ REJECTED"}</span>
              </DataRow>

              <VerifyStrip
                id="vsStrip1"
                ok={cards.visitor}
                icon="🧑"
                title="Visitor Pass & Face Recognition"
                okLabel="✓ VERIFIED"
                failLabel="✕ DENIED"
                onToggle={() => toggleCard("visitor")}
              />
            </div>
          </div>

          {/* PANEL 2: VEHICLE / ANPR */}
          <div className={`card${cards.vehicle ? "" : " denied"}`} id="cardVehicle">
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
                  {cards.vehicle ? "ANPR · CAM-02 · GATE-0-A" : "ANPR · CAM-02 · ⚠ FLAGGED"}
                </div>
                <div className="cam-time" aria-hidden="true">
                  {camTime}
                </div>
              </div>

              <div className="data-row">
                <label htmlFor="anprInput" className="dr-label">
                  REGISTRATION NO.
                </label>
                <input
                  type="text"
                  defaultValue={vehicle.registrationNo}
                  id="anprInput"
                  className="plate-number"
                  name="registration_no"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="e.g. UP91AT4254…"
                />
              </div>

              <DataRow label="BLACKLIST CHECK">
                <span className={cards.vehicle ? "badge-ok" : "badge-fail"}>{cards.vehicle ? "✓ Clear" : "✕ Blacklisted"}</span>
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
                <span className={`card-status-pill${cards.vehicle ? "" : " denied"}`}>{cards.vehicle ? "✓ APPROVED" : "✕ REJECTED"}</span>
              </DataRow>

              <VerifyStrip
                id="vsStrip2"
                ok={cards.vehicle}
                icon="🚗"
                title="Vehicle Pass & ANPR Validation"
                okLabel="✓ VERIFIED"
                failLabel="✕ NOT APPROVED"
                onToggle={() => toggleCard("vehicle")}
              />
            </div>
          </div>

          {/* PANEL 3: CARGO / CONTAINER */}
          <div className={`card${cards.cargo ? "" : " denied"}`} id="cardCargo">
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
                const isExport = exportFlags[i];
                const n = i + 1;
                return (
                  <div className="data-row" style={{ padding: "4px 0", alignItems: "center" }} key={n}>
                    <label htmlFor={`cnBox${n}`} className="dr-label" style={{ fontSize: 13, minWidth: 96 }}>
                      CONTAINER {n}
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, flex: 1, minWidth: 0 }}>
                      {/* E / I toggle */}
                      <button
                        type="button"
                        onClick={() => toggleEI(i)}
                        aria-label={`Container ${n}: ${isExport ? "Export" : "Import"} — Click to toggle Export / Import`}
                        title="Click to toggle Export / Import"
                        style={{
                          flex: "0 0 auto",
                          minWidth: 34,
                          height: 30,
                          border: `2px solid ${isExport ? "#001e6e" : "#9a3d00"}`,
                          borderRadius: 4,
                          background: isExport ? "#001e6e" : "#c05000",
                          color: "#fff",
                          cursor: "pointer",
                          padding: "1px 4px",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 0,
                          transition: "background 0.2s, border-color 0.2s",
                        }}
                      >
                        <span aria-hidden="true" style={{ fontFamily: '"Inter", Arial, sans-serif', fontSize: 13, fontWeight: 800, lineHeight: 1 }}>
                          {isExport ? "E" : "I"}
                        </span>
                        <span
                          aria-hidden="true"
                          style={{ fontSize: 7, fontWeight: 800, letterSpacing: "0.5px", textTransform: "uppercase", lineHeight: 1, color: "#ffffff" }}
                        >
                          {isExport ? "EXP" : "IMP"}
                        </span>
                      </button>
                      {/* Size (20/40) */}
                      <input
                        type="text"
                        maxLength={2}
                        defaultValue={c.size}
                        id={`cnSize${n}`}
                        name={`cnSize${n}`}
                        autoComplete="off"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        style={sizeBoxStyle}
                        title="Size (20/40 ft)"
                        placeholder="20…"
                        aria-label={`Container ${n} Size`}
                      />
                      {/* Container number */}
                      <input
                        type="text"
                        defaultValue={c.number}
                        id={`cnBox${n}`}
                        name={`cnBox${n}`}
                        autoComplete="off"
                        spellCheck={false}
                        style={containerBoxStyle}
                        placeholder={`e.g. ${c.number}…`}
                      />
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
                <span className={cards.cargo ? "badge-ok" : "badge-fail"}>{cards.cargo ? "✓ Matched" : "✕ Mismatch"}</span>
              </div>
              <DataRow label="Terminal">{cargo.terminal}</DataRow>
              <div className="data-row">
                <span className="dr-label">RapiScan (Cargo X-Ray)</span>
                <span className={cards.cargo ? "badge-ok" : "badge-warn"}>{cards.cargo ? "✓ Clear" : "⚠ Anomaly Detected"}</span>
              </div>
              <div className="data-row">
                <span className="dr-label">OOC Status</span>
                <span className={cards.cargo ? "badge-ok" : "badge-fail"}>{cards.cargo ? "✓ Completed" : "✕ Not Allowed"}</span>
              </div>

              <VerifyStrip
                id="vsStrip3"
                ok={cards.cargo}
                icon="📦"
                title={cards.cargo ? "✓ Cargo Identified" : "✕ Customs Inspection Required"}
                okLabel="ALL CLEAR"
                failLabel="✕ DETAINED"
                glow={18}
                onToggle={() => toggleCard("cargo")}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ACCESS GRANTED / DENIED FULL-SCREEN OVERLAY */}
      <div
        className={`access-overlay${allClear ? "" : " denied"}${overlayOpen ? " show" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="agTitle"
        aria-describedby="agSub"
        aria-hidden={!overlayOpen}
        onKeyDown={onOverlayKeyDown}
      >
        <div className="ag-ring" aria-hidden="true">
          <span className="ag-check">{allClear ? "✓" : "✕"}</span>
        </div>
        <div className="ag-title" id="agTitle">
          {allClear ? "ACCESS GRANTED" : "ACCESS DENIED — GATE LOCKED"}
        </div>
        <div className="ag-sub" id="agSub">
          {allClear ? "All Checks Cleared — Boom Barrier Lifted" : `PORT ENTRY NOT APPROVED: ${failures.join(" • ")}`}
        </div>
        <button type="button" className="ag-btn" ref={overlayBtnRef} onClick={closeOverlay} tabIndex={overlayOpen ? 0 : -1}>
          {allClear ? "Dismiss / Close Gate" : "Acknowledge Security Alert"}
        </button>
      </div>

      {/* STICKY MOBILE ACTION BAR (hidden on desktop via CSS) */}
      <div className="mobile-action-bar">
        <ApproveButton id="mobileGateBtn" allClear={allClear} failures={failures} onClick={openOverlay} style={{ width: "100%" }} />
      </div>

      {/* FOOTER */}
      <div className="goi-footer">
        <span>Government of India</span> &nbsp;|&nbsp; Ministry of Ports, Shipping &amp; Waterways &nbsp;|&nbsp; Chennai Port Authority
        &nbsp;|&nbsp; CISF Gate Management System &nbsp;|&nbsp; <span>NIC Powered</span>
      </div>
    </div>
  );
}
