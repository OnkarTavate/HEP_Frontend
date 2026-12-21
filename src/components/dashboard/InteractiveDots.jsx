"use client";

/**
 * Interactive dot grid ("black-hole repel").
 *
 * Drop it inside any `relative isolate overflow-hidden` card (after any glow
 * blobs at -z-10; the canvas sits at -z-[5], behind the card content). It draws a
 * dot grid on a canvas and listens to pointer movement on its parent element:
 * dots near the cursor are flung outward with a slight orbital swirl, brighten
 * as they ring the cursor, then spring back home when the pointer leaves.
 *
 * - The canvas is `pointer-events: none`, so it never blocks clicks.
 * - The animation loop only runs while the pointer is over the card or dots
 *   are still settling; otherwise nothing is scheduled.
 * - prefers-reduced-motion: the grid is drawn once and never moves.
 */

import { useEffect, useRef } from "react";

export default function InteractiveDots({
  color = "255,255,255", // "r,g,b"
  spacing = 18,
  size = 1.1,
  baseAlpha = 0.14,
  peakAlpha = 0.85,
  influence = 120, // px radius of the "event horizon"
  strength = 38, // max push in px
  swirl = 0.45, // tangential component (0 = straight repel)
  glow = true,
  className = "",
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let dots = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    const mouse = { x: 0, y: 0, active: false, energy: 0 };

    const build = () => {
      const rect = host.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const offX = (w % spacing) / 2 + spacing / 2;
      const offY = (h % spacing) / 2 + spacing / 2;
      dots = [];
      for (let y = offY; y < h; y += spacing) {
        for (let x = offX; x < w; x += spacing) {
          dots.push({ hx: x, hy: y, x, y, vx: 0, vy: 0 });
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      if (glow && mouse.energy > 0.01) {
        const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, influence * 1.1);
        g.addColorStop(0, `rgba(${color},${0.1 * mouse.energy})`);
        g.addColorStop(0.45, `rgba(${color},${0.05 * mouse.energy})`);
        g.addColorStop(1, `rgba(${color},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      for (const d of dots) {
        let a = baseAlpha;
        let r = size;
        if (mouse.energy > 0.01) {
          const dist = Math.hypot(d.x - mouse.x, d.y - mouse.y);
          if (dist < influence * 1.15) {
            const k = 1 - dist / (influence * 1.15);
            a = baseAlpha + (peakAlpha - baseAlpha) * k * k * mouse.energy;
            r = size + 0.9 * k * mouse.energy;
          }
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color},${a.toFixed(3)})`;
        ctx.fill();
      }
    };

    const step = () => {
      mouse.energy += ((mouse.active ? 1 : 0) - mouse.energy) * 0.12;
      let moving = mouse.energy > 0.01;
      for (const d of dots) {
        let tx = d.hx;
        let ty = d.hy;
        if (mouse.energy > 0.01) {
          const dx = d.hx - mouse.x;
          const dy = d.hy - mouse.y;
          const dist = Math.hypot(dx, dy) || 0.0001;
          if (dist < influence) {
            const f = Math.pow(1 - dist / influence, 2) * strength * mouse.energy;
            const nx = dx / dist;
            const ny = dy / dist;
            tx += (nx - ny * swirl) * f;
            ty += (ny + nx * swirl) * f;
          }
        }
        d.vx = (d.vx + (tx - d.x) * 0.14) * 0.74;
        d.vy = (d.vy + (ty - d.y) * 0.14) * 0.74;
        d.x += d.vx;
        d.y += d.vy;
        if (!moving && (Math.abs(d.vx) > 0.02 || Math.abs(d.vy) > 0.02 || Math.abs(d.x - d.hx) > 0.05 || Math.abs(d.y - d.hy) > 0.05)) {
          moving = true;
        }
      }
      draw();
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    const kick = () => {
      if (!raf && !reduce) raf = requestAnimationFrame(step);
    };

    const onMove = (e) => {
      const rect = host.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
      kick();
    };
    const onLeave = () => {
      mouse.active = false;
      kick();
    };

    build();
    draw();
    const ro = new ResizeObserver(() => {
      build();
      draw();
    });
    ro.observe(host);
    if (!reduce) {
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [color, spacing, size, baseAlpha, peakAlpha, influence, strength, swirl, glow]);

  return <canvas ref={canvasRef} aria-hidden className={`pointer-events-none absolute inset-0 -z-[5] ${className}`} />;
}
