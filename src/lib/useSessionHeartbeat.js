"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

const HEARTBEAT_INTERVAL_MS = 5 * 60_000; // 5 minutes — must be less than server TTL (30 min)

/**
 * Sends a POST /auth/heartbeat every 5 minutes while the tab is open.
 * The server slides the Redis TTL forward on each call (TTL = 30 min = 1800 s).
 *
 * When the tab is closed / user is inactive:
 *   - Heartbeats stop.
 *   - Redis TTL expires after 30 min of inactivity.
 *   - The session is automatically invalidated — no sendBeacon needed.
 *
 * If the server returns 401 (session expired / replaced):
 *   - Clears localStorage and redirects to login.
 */
export function useSessionHeartbeat() {
  const router = useRouter();
  const intervalRef = useRef(null);

  useEffect(() => {
    const beat = async () => {
      const accessToken = localStorage.getItem("accessToken");
      const authApi = process.env.NEXT_PUBLIC_AUTH_API;

      if (!accessToken || !authApi) return;

      try {
        await axios.post(
          `${authApi}/auth/heartbeat`,
          {},
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
      } catch (err) {
        if (err?.response?.status === 401) {
          // Session expired or replaced on the server — force re-login
          clearInterval(intervalRef.current);
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
          localStorage.removeItem("user");
          setTimeout(() => router.push("/"), 0);
        }
        // Any other error (network blip, 5xx) — silently ignore, try again next interval
      }
    };

    // Fire once immediately so the TTL is refreshed on page load/navigation,
    // then repeat on the interval.
    beat();
    intervalRef.current = setInterval(beat, HEARTBEAT_INTERVAL_MS);

    return () => clearInterval(intervalRef.current);
  }, [router]);
}

export default useSessionHeartbeat;
