"use client";

/**
 * Shared infrastructure for the CISF gate displays: the interactive kiosk screen (./page.js) and
 * the read-only TV signage screen (../cisf_gate_tv/page.js). Both render the same sample data and
 * the same fit-to-screen / clock / data-row machinery; they differ only in whether a person can
 * click anything.
 *
 * NOTE: GATE_DATA below is the sample data from the original design. Replace it with the live
 * gate-verification feed (FRS / ANPR / container OCR) when the backend is wired up.
 */

import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";

/* ─────────────────────────── Sample data (from the design) ─────────────────────────── */
export const GATE_DATA = {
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
const MAX_ZOOM = 2.6; // e.g. 4K TVs
const NOWRAP_MIN_ZOOM = 0.55; // below this, allow wrapping rather than shrinking text further
const CONTENT_FILL = 0.96; // content may use at most 96% of a card's height (rest = spacing)
const STACK_GAIN = 1.12; // switch to stacked rows only if that makes text ≥12% larger

/** True when a data value has wrapped onto a second line. */
const isWrapped = (v) => {
  const lh = parseFloat(getComputedStyle(v).lineHeight);
  return Number.isFinite(lh) && v.offsetHeight > lh * 1.8;
};

export function useFitToScreen(ref) {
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

    // The page starts hidden (see the "cisf-prefit" class in the JSX / CSS): the fit() above may
    // measure text in the fallback font, before Google Fonts have loaded, and pick the wrong
    // zoom. Camera stills don't affect this (their boxes have a fixed aspect-ratio, so loading
    // doesn't resize them) — only the fonts need waiting for. Reveal once they're ready, or after
    // a short timeout so a slow network never leaves the kiosk screen blank for long.
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    const timeout = new Promise((resolve) => setTimeout(resolve, 250));
    let cancelled = false;
    Promise.race([fontsReady, timeout]).then(() => {
      if (cancelled) return;
      fit();
      el.classList.remove("cisf-prefit");
    });

    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule); // camera stills loaded
    document.fonts?.ready.then(schedule); // web fonts change text widths
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("load", schedule);
      lockScroll(false);
    };
  }, [ref]);
}

/* ─────────────────────────── TV: hide idle mouse pointer ─────────────────────────── */
const CURSOR_IDLE_MS = 3000;

export function useHideIdleCursor(ref) {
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

export function useClock() {
  const secs = useSyncExternalStore(subscribeClock, getClockSnapshot, getServerClockSnapshot);
  if (!secs) return { time: null, date: null };
  const now = new Date(secs * 1000);
  return {
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
    date: `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`,
  };
}

/* ─────────────────────────── Shared inline styles ─────────────────────────── */
export const refTagStyle = {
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
export const passTypeStyle = { fontSize: 16, fontWeight: 800, color: "#00227a" };
export const passNoStyle = { fontFamily: '"Courier New", monospace', fontSize: 15.5, fontWeight: 900, color: "#001845" };
export const validityStyle = { fontSize: 15, fontWeight: 800, color: "#00227a" };
export const monoStyle = { fontFamily: '"Courier New", monospace', letterSpacing: "0.5px" };
export const containerBoxStyle = {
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
export const sizeBoxStyle = {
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
export function CardIcon({ d }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** "FROM - TILL" → each date stays on one line; the pair may wrap between them. */
export function Validity({ text }) {
  const [from, till] = text.split(" - ");
  return (
    <>
      <span className="nowrap">{from}</span>
      {till ? <> - <span className="nowrap">{till}</span></> : null}
    </>
  );
}

/** "DRIVING LICENCE :823969187556" → the number never breaks mid-way. */
export function IdProof({ text }) {
  const i = text.indexOf(":");
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i).trim()} : <span className="nowrap">{text.slice(i + 1).trim()}</span>
    </>
  );
}

/** Overstay period: "NIL" (within validity) → green; any duration → red. */
export function Overstay({ value }) {
  const none = !value || value.toUpperCase() === "NIL";
  return <span className={none ? "badge-ok" : "badge-fail"}>{none ? "✓ NIL (Within Validity)" : `✕ ${value}`}</span>;
}

export function DataRow({ label, children, valueStyle }) {
  return (
    <div className="data-row">
      <span className="dr-label">{label}</span>
      <span className="dr-value" style={valueStyle}>
        {children}
      </span>
    </div>
  );
}
