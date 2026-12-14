"use client";

import { useEffect, useRef } from "react";
import { formatValue } from "./reportFormat";

const DURATION_MS = 700;
const easeOut = (t) => 1 - (1 - t) ** 3;

/**
 * A formatted number that counts from its previous value to the new one.
 * Renders the final text on the server and with reduced motion; the animation
 * writes to the DOM directly so it never re-renders React.
 */
export default function CountUp({ value, format }) {
  const ref = useRef(null);
  const shown = useRef(0);
  const target = Number(value) || 0;

  useEffect(() => {
    const el = ref.current;
    const from = shown.current;
    shown.current = target;
    if (!el || from === target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      const v = from + (target - from) * easeOut(t);
      el.textContent = formatValue(t === 1 ? target : format === "currency" ? v : Math.round(v), format);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = formatValue(target, format);
    };
  }, [target, format]);

  return <span ref={ref}>{formatValue(value, format)}</span>;
}
