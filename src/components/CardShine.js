"use client";

/**
 * App-wide hover shine for cards.
 *
 * When the mouse enters a "card" anywhere in the app, a diagonal light sweep
 * plays across it once. It is drawn in ONE fixed overlay appended to <body>, so
 * no card's markup, position or overflow is touched (dropdowns that spill out
 * of their card keep working).
 *
 * What counts as a card (computed style, innermost match wins):
 *   rounded corners ≥ 10px, a shadow / border / background image, a solid or
 *   gradient background, at least 120×64px and smaller than ~45% of the
 *   viewport (so page shells and modal backdrops are ignored).
 *
 * Opt out: add `data-no-shine` to an element (applies to its descendants too).
 * Skipped entirely for touch/pen input and prefers-reduced-motion.
 */

import { useEffect } from "react";

const SKIP_TAGS = new Set([
  "HTML", "BODY", "MAIN", "INPUT", "TEXTAREA", "SELECT", "OPTION", "BUTTON",
  "TABLE", "THEAD", "TBODY", "TR", "TD", "TH", "IMG", "VIDEO", "CANVAS", "IFRAME", "LABEL",
]);

const SHINE_DARK =
  "linear-gradient(115deg, transparent 28%, rgba(255,255,255,0.10) 40%, rgba(255,255,255,0.42) 50%, rgba(255,255,255,0.10) 60%, transparent 72%)";
const SHINE_LIGHT =
  "linear-gradient(115deg, transparent 28%, rgba(99,102,241,0.07) 40%, rgba(255,255,255,0.95) 49%, rgba(56,189,248,0.10) 52%, rgba(99,102,241,0.07) 60%, transparent 72%)";

const isTransparent = (c) =>
  !c || c === "transparent" || /rgba\([^)]*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c);

/** Rough "is this background light?" from a computed colour string. */
function isLight(color) {
  if (!color) return true;
  let m = color.match(/oklch\(\s*([\d.]+)(%?)/i);
  if (m) {
    const l = parseFloat(m[1]) / (m[2] === "%" ? 100 : 1);
    return l > 0.82;
  }
  m = color.match(/oklab\(\s*([\d.]+)(%?)/i);
  if (m) return parseFloat(m[1]) / (m[2] === "%" ? 100 : 1) > 0.82;
  m = color.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (m) {
    const [r, g, b] = [m[1], m[2], m[3]].map(Number);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.78;
  }
  m = color.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
  if (m) {
    const [r, g, b] = [m[1], m[2], m[3]].map(Number);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.78;
  }
  return true;
}

export default function CardShine() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let cache = new WeakMap();
    let cacheAt = performance.now();
    const scrollParentCache = new WeakMap();

    // ── overlay (created imperatively, outside React's tree) ──
    const overlay = document.createElement("div");
    overlay.setAttribute("aria-hidden", "true");
    overlay.setAttribute("data-card-shine", "");
    Object.assign(overlay.style, {
      position: "fixed",
      top: "0px",
      left: "0px",
      width: "0px",
      height: "0px",
      pointerEvents: "none",
      overflow: "hidden",
      zIndex: "2147483000",
      opacity: "0",
      contain: "strict",
    });
    const beam = document.createElement("div");
    Object.assign(beam.style, {
      position: "absolute",
      inset: "0",
      transform: "translateX(-110%)",
      willChange: "transform",
    });
    overlay.appendChild(beam);
    document.body.appendChild(overlay);

    const looksLikeCard = (el) => {
      if (cache.has(el)) return cache.get(el);
      let ok = false;
      if (el instanceof HTMLElement && !SKIP_TAGS.has(el.tagName)) {
        const cs = getComputedStyle(el);
        const radius = parseFloat(cs.borderTopLeftRadius) || 0;
        if (radius >= 10 && cs.display !== "inline" && cs.position !== "fixed" && cs.visibility !== "hidden") {
          const rect = el.getBoundingClientRect();
          const huge = rect.width * rect.height > window.innerWidth * window.innerHeight * 0.45;
          if (rect.width >= 120 && rect.height >= 64 && !huge) {
            const hasImg = cs.backgroundImage && cs.backgroundImage !== "none";
            const filled = !isTransparent(cs.backgroundColor) || hasImg;
            const framed =
              (cs.boxShadow && cs.boxShadow !== "none") || hasImg || (parseFloat(cs.borderTopWidth) || 0) > 0;
            ok = filled && framed;
          }
        }
      }
      cache.set(el, ok);
      return ok;
    };

    const findCard = (target) => {
      let el = target instanceof Element ? target : null;
      for (let depth = 0; el && depth < 14; depth++, el = el.parentElement) {
        if (el === document.body || el === overlay) return null;
        if (el.hasAttribute?.("data-no-shine")) return null;
        if (looksLikeCard(el)) return el.closest("[data-no-shine]") ? null : el;
      }
      return null;
    };

    const scrollParent = (el) => {
      if (scrollParentCache.has(el)) return scrollParentCache.get(el);
      let p = el.parentElement;
      while (p && p !== document.body) {
        const oy = getComputedStyle(p).overflowY;
        if (oy === "auto" || oy === "scroll" || oy === "hidden") break;
        p = p.parentElement;
      }
      const res = p && p !== document.body ? p : null;
      scrollParentCache.set(el, res);
      return res;
    };

    let active = null; // card currently being swept
    let anim = null;
    let lastCard = null;

    const place = () => {
      if (!active) return;
      const r = active.getBoundingClientRect();
      overlay.style.top = r.top + "px";
      overlay.style.left = r.left + "px";
      overlay.style.width = r.width + "px";
      overlay.style.height = r.height + "px";
      // clip to the visible part of the card's scroll container (e.g. under a sticky header)
      const sp = scrollParent(active);
      if (sp) {
        const c = sp.getBoundingClientRect();
        const t = Math.max(0, c.top - r.top);
        const b = Math.max(0, r.bottom - c.bottom);
        const l = Math.max(0, c.left - r.left);
        const rt = Math.max(0, r.right - c.right);
        overlay.style.clipPath = t || b || l || rt ? `inset(${t}px ${rt}px ${b}px ${l}px)` : "";
      } else {
        overlay.style.clipPath = "";
      }
    };

    const play = (card) => {
      const cs = getComputedStyle(card);
      const hasImg = cs.backgroundImage && cs.backgroundImage !== "none";
      const light = !hasImg && isLight(cs.backgroundColor);
      anim?.cancel();
      active = card;
      overlay.style.borderRadius = cs.borderRadius;
      beam.style.background = light ? SHINE_LIGHT : SHINE_DARK;
      place();
      overlay.style.opacity = "1";
      anim = beam.animate(
        [{ transform: "translateX(-110%)" }, { transform: "translateX(110%)" }],
        { duration: light ? 950 : 850, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
      );
      anim.onfinish = () => {
        overlay.style.opacity = "0";
        active = null;
        anim = null;
      };
    };

    const onOver = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      // card sizes change as data loads — re-evaluate shapes every couple of seconds
      if (performance.now() - cacheAt > 2000) {
        cache = new WeakMap();
        cacheAt = performance.now();
      }
      const card = findCard(e.target);
      if (card === lastCard) return;
      lastCard = card;
      if (card) play(card);
    };
    const onLeaveDoc = (e) => {
      if (!e.relatedTarget) lastCard = null;
    };
    const onScroll = () => {
      if (active) place();
    };
    const onResize = () => {
      cache = new WeakMap();
      if (active) place();
    };

    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerout", onLeaveDoc, { passive: true });
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      anim?.cancel();
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onLeaveDoc);
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onResize);
      overlay.remove();
    };
  }, []);

  return null;
}
