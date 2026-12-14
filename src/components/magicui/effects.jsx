"use client";

/**
 * Small, dependency-free ports of Magic UI effects (magicui.design):
 * Magic Card (cursor spotlight), Shine Border and Dot Pattern.
 * The originals use the `motion` package; these use CSS variables instead.
 */
import { cn } from "@/lib/utils";

// Keeps only the 1–2px ring between the padding box and the border edge.
const RING_MASK = {
  WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
  WebkitMaskComposite: "xor",
  mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
  maskComposite: "exclude",
};

/** Magic Card: a soft spotlight and a glowing border that follow the pointer. */
export function Spotlight({ color = "#3b82f6", size = 260 }) {
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `radial-gradient(${size}px circle at var(--mx, -999px) var(--my, -999px), ${color}1f, transparent 70%)` }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] p-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ ...RING_MASK, background: `radial-gradient(${size * 0.8}px circle at var(--mx, -999px) var(--my, -999px), ${color}, transparent 70%)` }}
      />
    </>
  );
}

/** Pointer handler that feeds <Spotlight/> its position. */
export function trackPointer(e) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

/** Shine Border: a light that travels around the parent's border. */
export function ShineBorder({ colors = ["#f97316", "#facc15", "#3b82f6"], width = 1.5, duration = 8, className }) {
  return (
    <span
      aria-hidden
      className={cn("mu-shine pointer-events-none absolute inset-0 rounded-[inherit]", className)}
      style={{
        ...RING_MASK,
        padding: width,
        backgroundImage: `radial-gradient(transparent, transparent, ${colors.join(",")}, transparent, transparent)`,
        backgroundSize: "300% 300%",
        "--mu-duration": `${duration}s`,
      }}
    />
  );
}

/** Dot Pattern: a faded dotted backdrop for headers. */
export function DotPattern({ className, gap = 18 }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 text-slate-300/90 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)] dark:text-slate-700",
        className,
      )}
      style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: `${gap}px ${gap}px` }}
    />
  );
}
