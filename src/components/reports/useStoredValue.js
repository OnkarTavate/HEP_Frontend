"use client";

import { useCallback, useSyncExternalStore } from "react";

const EVENT = "report-storage-change";

function subscribe(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

/**
 * A localStorage string as React state. The server render (and the first client
 * render) see `null`, so markup always hydrates; the stored value follows.
 */
export default function useStoredValue(key) {
  const value = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key),
    () => null,
  );
  const set = useCallback(
    (next) => {
      if (next === null || next === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, next);
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [value, set];
}

/** Parses a stored JSON array, falling back to [] on anything else. */
export function parseArray(raw) {
  try {
    const parsed = JSON.parse(raw || "null");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
