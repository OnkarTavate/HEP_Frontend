"use client";

import React from "react";
import { toast } from "sonner";
import GlowingBorderButton from "@/components/ui/GlowingBorderButton";

/* Text / dot accents per glow colour (kept as literal class names so Tailwind
   picks them up at build time). */
const ACCENTS = {
  emerald: { ping: "bg-emerald-400", dot: "bg-emerald-500", label: "text-emerald-400", time: "text-emerald-100/95" },
  blue:    { ping: "bg-blue-400",    dot: "bg-blue-500",    label: "text-blue-400",    time: "text-blue-100/95" },
  cyan:    { ping: "bg-cyan-400",    dot: "bg-cyan-500",    label: "text-cyan-400",    time: "text-cyan-100/95" },
  purple:  { ping: "bg-purple-400",  dot: "bg-purple-500",  label: "text-purple-400",  time: "text-purple-100/95" },
  orange:  { ping: "bg-orange-400",  dot: "bg-orange-500",  label: "text-orange-400",  time: "text-orange-100/95" },
  amber:   { ping: "bg-amber-400",   dot: "bg-amber-500",   label: "text-amber-400",   time: "text-amber-100/95" },
  yellow:  { ping: "bg-amber-400",   dot: "bg-amber-500",   label: "text-amber-400",   time: "text-amber-100/95" },
  rose:    { ping: "bg-rose-400",    dot: "bg-rose-500",    label: "text-rose-400",    time: "text-rose-100/95" },
};

function useNow() {
  const [now, setNow] = React.useState(null);
  React.useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/**
 * "● LIVE | 21 Dec 2026 | 12:57:49 pm" glowing status pill used in every portal header.
 *
 * Responsive:
 *   < sm  : dot + time (compact)
 *   sm–lg : dot + LIVE + time
 *   ≥ lg  : dot + LIVE + date + time
 */
export default function LiveStatusPill({
  color = "emerald",
  toastTitle = "System Active",
  toastDescription = "Services online",
  title,
  className = "",
}) {
  const now = useNow();
  const a = ACCENTS[color] || ACCENTS.emerald;

  const date = now
    ? now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "";
  const time = now
    ? now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true })
    : "--:--:-- --";

  return (
    <GlowingBorderButton
      onClick={() =>
        toast.success(toastTitle, {
          description: `${toastDescription} • Synced at ${new Date().toLocaleTimeString("en-IN")}`,
        })
      }
      title={title || `${toastTitle} — click to verify status`}
      aria-label={`Live. ${date} ${time}`}
      color={color}
      borderWidth="p-[2.5px] sm:p-[3px]"
      className={`shrink-0 ${className}`}
      innerClassName="px-2 py-1 gap-1.5 sm:px-3 sm:py-1.5 sm:gap-2.5 whitespace-nowrap"
    >
      <span className="relative flex h-2 w-2 shrink-0">
        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${a.ping} opacity-75`} />
        <span className={`relative inline-flex h-2 w-2 rounded-full ${a.dot}`} />
      </span>
      <span className={`hidden sm:inline text-xs font-extrabold tracking-widest uppercase ${a.label}`}>
        LIVE
      </span>
      <span className="hidden lg:inline w-px h-3.5 bg-white/20" />
      <span className="hidden lg:inline text-xs font-medium text-stone-300">{date}</span>
      <span className="hidden sm:inline w-px h-3.5 bg-white/20" />
      <span
        className={`font-mono font-bold tabular-nums tracking-wider text-[11px] sm:text-sm ${a.time} px-1 sm:px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.07]`}
      >
        {time}
      </span>
    </GlowingBorderButton>
  );
}
