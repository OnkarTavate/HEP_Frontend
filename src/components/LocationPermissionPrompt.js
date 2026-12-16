"use client";

import { useEffect } from "react";
import { getGeoPermissionState, needsLocation, showLocationHelp } from "@/lib/geoPermission";

/**
 * For ATM / SS / SM / ASM logins: asks the browser for location access once per session,
 * so GPS geotagging on Blacklist Management works without the user hunting for settings.
 * If the site is already blocked, shows how to re-enable it (code cannot override a block).
 */
export default function LocationPermissionPrompt({ role }) {
  useEffect(() => {
    if (!needsLocation(role)) return;
    try {
      if (sessionStorage.getItem("geo-asked") === "1") return;
      sessionStorage.setItem("geo-asked", "1");
    } catch {}

    let cancelled = false;
    getGeoPermissionState().then((state) => {
      if (cancelled) return;
      if (state === "prompt" || state === "unknown") {
        // Triggers the browser's "Allow location?" prompt; result is remembered per site.
        navigator.geolocation.getCurrentPosition(
          () => {},
          (err) => { if (err.code === 1) showLocationHelp("denied"); },
          { timeout: 15000, maximumAge: 60000 },
        );
      } else if (state === "denied" || state === "insecure") {
        showLocationHelp(state);
      }
    });
    return () => { cancelled = true; };
  }, [role]);

  return null;
}
