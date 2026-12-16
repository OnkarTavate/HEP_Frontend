import { toast } from "sonner";

/** Roles whose portals geotag blacklist records and should be asked for location on login. */
export const GEO_ROLES = ["atm", "ss", "sm", "asm"];

export const needsLocation = (role) =>
  GEO_ROLES.includes(String(role || "").toLowerCase().trim());

/** Current geolocation permission state: "granted" | "prompt" | "denied" | "insecure" | "unsupported" | "unknown". */
export async function getGeoPermissionState() {
  if (typeof window === "undefined" || !navigator.geolocation) return "unsupported";
  if (!window.isSecureContext) return "insecure";
  try {
    const status = await navigator.permissions.query({ name: "geolocation" });
    return status.state;
  } catch {
    return "unknown";
  }
}

/** Tells the user how to unblock location for this site. Shown when the browser has location blocked. */
export function showLocationHelp(state = "denied") {
  if (state === "insecure") {
    toast.error("Location needs a secure connection", {
      id: "geo-help",
      description:
        "GPS only works over HTTPS or on localhost. Open APACS using its HTTPS address to tag location.",
      duration: 10000,
    });
    return;
  }
  toast.error("Location is blocked for this site", {
    id: "geo-help",
    description:
      "Click the lock icon left of the address bar → Site settings → Location → Allow, then reload the page. Also make sure Windows Location services are on.",
    duration: 12000,
  });
}
