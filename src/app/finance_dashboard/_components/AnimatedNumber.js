"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Rolls a number from its previous value to `value` with an ease-out curve.
 * `format` turns the in-between number into display text (₹, commas, suffixes).
 * Honours prefers-reduced-motion by jumping straight to the final value.
 */
export default function AnimatedNumber({ value, format = (n) => String(Math.round(n)), duration = 900, className, title }) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [shown, setShown] = useState(0);
  const fromRef = useRef(0); // first render counts up from zero
  const rafRef = useRef(0);

  useEffect(() => {
    const from = fromRef.current;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || from === target) {
      fromRef.current = target;
      rafRef.current = requestAnimationFrame(() => setShown(target));
      return () => cancelAnimationFrame(rafRef.current);
    }
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      const current = from + (target - from) * eased;
      fromRef.current = current;
      setShown(current);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return <span className={className} title={title}>{format(shown)}</span>;
}
