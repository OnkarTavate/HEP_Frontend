"use client";

/**
 * Geotag map picker for the "Blacklist Entity" form.
 *
 * Structure: toolbar (Street / Satellite, Port, GPS) → map → coordinate footer.
 *  - Street: Esri World Street Map, falls back to OpenStreetMap if Esri is
 *    unreachable. Satellite: Esri World Imagery + road/place labels.
 *  - Leaflet is bundled from npm and imported lazily in the browser (the site
 *    CSP blocks public script CDNs). Tiles are images, allowed by `img-src https:`.
 *  - No pin is shown until a location is actually picked, so an untouched map
 *    never looks like a tagged location.
 */

import "leaflet/dist/leaflet.css";
import React, { useEffect, useRef, useState } from "react";
import {
  Map as MapIcon, Satellite, Anchor, LocateFixed, Loader2, MapPin, Crosshair, Copy, X, AlertTriangle, Check,
} from "lucide-react";

// Chennai Port — default view before anything is picked.
const PORT_CENTER = [13.0985, 80.296];
const PORT_ZOOM = 15;
const PICKED_ZOOM = 17;

// Esri World Street Map: clean, keyless, same provider as the satellite layer.
// (CARTO basemaps now return "API key required" watermark tiles, so not used.)
export const STREET = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
  options: { maxZoom: 20, maxNativeZoom: 19, attribution: "Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors" },
};
export const STREET_FALLBACK = {
  url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  options: { subdomains: "abc", maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" },
};
export const SATELLITE = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  options: { maxZoom: 20, maxNativeZoom: 19, attribution: "Imagery &copy; Esri, Maxar, Earthstar Geographics" },
};
export const SATELLITE_LABELS = [
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
];

export const PIN_HTML = `
  <svg width="32" height="44" viewBox="0 0 32 44" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 3px 4px rgba(15,23,42,.35))">
    <path d="M16 1.5C8 1.5 1.5 7.9 1.5 15.8c0 10.6 12.7 25.3 13.3 25.9a1.6 1.6 0 0 0 2.4 0c.6-.6 13.3-15.3 13.3-25.9C30.5 7.9 24 1.5 16 1.5Z" fill="#dc2626" stroke="#fff" stroke-width="2.5"/>
    <circle cx="16" cy="15.5" r="5.5" fill="#fff"/>
  </svg>`;

// Amber pin = selected but not yet confirmed.
const PENDING_PIN_HTML = `
  <svg width="32" height="44" viewBox="0 0 32 44" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 3px 4px rgba(15,23,42,.35))">
    <path d="M16 1.5C8 1.5 1.5 7.9 1.5 15.8c0 10.6 12.7 25.3 13.3 25.9a1.6 1.6 0 0 0 2.4 0c.6-.6 13.3-15.3 13.3-25.9C30.5 7.9 24 1.5 16 1.5Z" fill="#f59e0b" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 2"/>
    <circle cx="16" cy="15.5" r="5.5" fill="#fff"/>
  </svg>`;

const toNum = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

const accuracyMeta = (acc) => {
  if (acc === null || acc <= 0) return { label: "Confirmed on map", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" };
  if (acc <= 10) return { label: `±${Math.round(acc)} m · Excellent GPS`, cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" };
  if (acc <= 30) return { label: `±${Math.round(acc)} m · Good GPS`, cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" };
  if (acc <= 80) return { label: `±${Math.round(acc)} m · Fair GPS`, cls: "bg-amber-50 text-amber-700 ring-amber-200" };
  return { label: `±${Math.round(acc)} m · Weak GPS`, cls: "bg-red-50 text-red-700 ring-red-200" };
};

/**
 * @param {object}   props
 * @param {string}   props.latitude     form value ("" when not tagged)
 * @param {string}   props.longitude    form value
 * @param {string}   props.accuracy     form value in metres ("0" = picked on map)
 * @param {boolean}  props.gpsLoading   device GPS in progress
 * @param {string}   [props.statusText] last GPS status/error message from the page
 * @param {Function} props.onPick       (lat, lon) => void — called only when the user presses
 *                                      "Confirm location" (map click / pin drag first make a pending pin)
 * @param {Function} props.onUseGps     () => void — start device GPS
 * @param {Function} props.onClear      () => void — remove the tagged location
 * @param {number}   [props.height]
 */
export default function GeotagMapPicker({
  latitude, longitude, accuracy, gpsLoading, statusText, onPick, onUseGps, onClear, height = 340,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const leafletRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);
  const layersRef = useRef({});
  const onPickRef = useRef(onPick);

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [base, setBase] = useState("street");
  const [tileProblem, setTileProblem] = useState(false);
  const [copied, setCopied] = useState(false);
  // Selected on the map but not yet confirmed: { lat, lon } | null
  const [pending, setPending] = useState(null);

  const lat = toNum(latitude);
  const lon = toNum(longitude);
  const acc = toNum(accuracy);
  const hasPoint = lat !== null && lon !== null;

  useEffect(() => {
    onPickRef.current = onPick;
  });

  const confirmPending = () => {
    if (!pending) return;
    onPick?.(pending.lat, pending.lon);
    setPending(null);
  };

  /* ── Create the map once ── */
  useEffect(() => {
    let cancelled = false;
    let resizeObserver;

    (async () => {
      let L;
      try {
        const mod = await import("leaflet");
        L = mod.default || mod;
      } catch (err) {
        console.error("Leaflet failed to load:", err);
        if (!cancelled) setLoadError(true);
        return;
      }
      if (cancelled || !containerRef.current) return;
      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        zoomControl: false,
        minZoom: 5,
        worldCopyJump: true,
      }).setView(PORT_CENTER, PORT_ZOOM);
      map.attributionControl.setPrefix(false);
      L.control.zoom({ position: "topright" }).addTo(map);
      L.control.scale({ position: "bottomleft", imperial: false, maxWidth: 120 }).addTo(map);

      // Base layers. Street starts on Esri and swaps to OSM if Esri can't be reached.
      const street = L.tileLayer(STREET.url, STREET.options);
      let streetLoaded = 0;
      let streetErrors = 0;
      let usingFallback = false;
      street.on("tileload", () => { streetLoaded += 1; setTileProblem(false); });
      street.on("tileerror", () => {
        streetErrors += 1;
        if (streetLoaded === 0 && streetErrors >= 4) {
          if (!usingFallback) {
            usingFallback = true;
            streetErrors = 0;
            street.options.subdomains = STREET_FALLBACK.options.subdomains;
            street.setUrl(STREET_FALLBACK.url);
            map.attributionControl.removeAttribution(STREET.options.attribution);
            map.attributionControl.addAttribution(STREET_FALLBACK.options.attribution);
          } else {
            setTileProblem(true);
          }
        }
      });

      const satellite = L.layerGroup([
        L.tileLayer(SATELLITE.url, SATELLITE.options),
        ...SATELLITE_LABELS.map((url) => L.tileLayer(url, { maxZoom: 20, maxNativeZoom: 19 })),
      ]);

      layersRef.current = { street, satellite };
      street.addTo(map);

      // A click only selects; the form is updated when the user confirms.
      map.on("click", (e) => setPending({ lat: e.latlng.lat, lon: e.latlng.lng }));

      // The form scrolls/animates — keep Leaflet's size in sync with the box.
      resizeObserver = new ResizeObserver(() => map.invalidateSize());
      resizeObserver.observe(containerRef.current);

      mapRef.current = map;
      setReady(true);
    })();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
      circleRef.current = null;
    };
  }, []);

  /* ── Switch base layer ── */
  useEffect(() => {
    const map = mapRef.current;
    const { street, satellite } = layersRef.current;
    if (!ready || !map || !street) return;
    if (base === "satellite") {
      map.removeLayer(street);
      satellite.addTo(map);
    } else {
      map.removeLayer(satellite);
      street.addTo(map);
    }
  }, [base, ready]);

  /* ── Keep pin + accuracy circle in sync with the form values ── */
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!ready || !map || !L) return;

    if (!hasPoint && !pending) {
      markerRef.current?.remove();
      circleRef.current?.remove();
      markerRef.current = null;
      circleRef.current = null;
      return;
    }

    // The pending selection wins over the confirmed value while it exists.
    const point = pending ? [pending.lat, pending.lon] : [lat, lon];
    const icon = L.divIcon({
      className: "apacs-map-pin",
      html: pending ? PENDING_PIN_HTML : PIN_HTML,
      iconSize: [32, 44],
      iconAnchor: [16, 42],
    });
    if (!markerRef.current) {
      markerRef.current = L.marker(point, {
        draggable: true,
        autoPan: true,
        title: "Drag to adjust",
        icon,
      }).addTo(map);
      // Dragging always produces a new selection that must be confirmed again.
      markerRef.current.on("dragend", () => {
        const ll = markerRef.current.getLatLng();
        setPending({ lat: ll.lat, lon: ll.lng });
      });
    } else {
      markerRef.current.setLatLng(point);
      markerRef.current.setIcon(icon);
    }

    if (!pending && acc && acc > 0) {
      if (!circleRef.current) {
        circleRef.current = L.circle(point, {
          radius: acc, color: "#2563eb", weight: 1.5, fillColor: "#3b82f6", fillOpacity: 0.12, interactive: false,
        }).addTo(map);
      } else {
        circleRef.current.setLatLng(point).setRadius(acc);
      }
    } else if (circleRef.current) {
      circleRef.current.remove();
      circleRef.current = null;
    }

    // Bring GPS fixes / external changes into view; map clicks are already visible.
    if (!map.getBounds().pad(-0.1).contains(point)) {
      map.setView(point, Math.max(map.getZoom(), PICKED_ZOOM));
    }
  }, [ready, hasPoint, lat, lon, acc, pending]);

  const recenterPort = () => mapRef.current?.setView(PORT_CENTER, PORT_ZOOM);
  const focusPin = () => hasPoint && mapRef.current?.setView([lat, lon], Math.max(mapRef.current.getZoom(), PICKED_ZOOM));

  const copyCoords = async () => {
    try {
      await navigator.clipboard.writeText(`${lat.toFixed(7)}, ${lon.toFixed(7)}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (_) { /* clipboard unavailable */ }
  };

  const accMeta = accuracyMeta(acc);
  const showStatusText = statusText && !hasPoint && !gpsLoading && statusText !== "No location tagged";

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-3 py-2">
        <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5" role="group" aria-label="Map style">
          {[
            { id: "street", label: "Street", Icon: MapIcon },
            { id: "satellite", label: "Satellite", Icon: Satellite },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setBase(id)}
              aria-pressed={base === id}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                base === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={recenterPort}
            title="Centre on Chennai Port"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:border-slate-300 hover:text-slate-900 transition-colors"
          >
            <Anchor className="h-3.5 w-3.5" /> Port
          </button>
          <button
            type="button"
            onClick={() => { setPending(null); onUseGps?.(); }}
            disabled={gpsLoading}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
              gpsLoading
                ? "cursor-wait bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
            }`}
          >
            {gpsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
            {gpsLoading ? "Locating…" : hasPoint && acc > 0 ? "Re-run GPS" : "Use my GPS"}
          </button>
        </div>
      </div>

      {/* Map */}
      <div className="relative isolate bg-slate-100" style={{ height }}>
        <div ref={containerRef} className="absolute inset-0 z-0" />

        {!ready && !loadError && (
          <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-slate-100">
            <span className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow ring-1 ring-slate-200">
              <Loader2 className="h-4 w-4 animate-spin text-blue-500" /> Loading map…
            </span>
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-slate-100 p-6 text-center">
            <p className="text-sm font-semibold text-slate-600">
              The map could not be loaded. Use <span className="text-blue-600">“Use my GPS”</span> to tag the location.
            </p>
          </div>
        )}

        {ready && !pending && (
          <div className="pointer-events-none absolute left-3 top-3 z-[1000] flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 shadow-md ring-1 ring-slate-200">
            <Crosshair className="h-3.5 w-3.5 text-red-500" />
            {hasPoint ? "Click elsewhere to change the location" : "Click the map to select the location"}
          </div>
        )}

        {/* Confirm card for a selected (unconfirmed) point */}
        {ready && pending && (
          <div
            className="absolute inset-x-3 bottom-3 z-[1000] rounded-xl bg-white/97 p-3 shadow-lg ring-1 ring-amber-200 sm:inset-x-auto sm:left-1/2 sm:w-[340px] sm:-translate-x-1/2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50">
                <MapPin className="h-4 w-4 text-amber-600" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-800">Use this location?</p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                  {pending.lat.toFixed(6)}, {pending.lon.toFixed(6)}
                </p>
                <p className="mt-0.5 text-[10.5px] text-slate-400">Drag the pin to fine-tune before confirming.</p>
              </div>
            </div>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmPending}
                className="inline-flex flex-[1.4] items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <Check className="h-3.5 w-3.5" /> Confirm location
              </button>
            </div>
          </div>
        )}

        {tileProblem && (
          <div className="absolute inset-x-3 bottom-8 z-[1000] flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800 shadow ring-1 ring-amber-200">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            Street map tiles can’t be reached on this network — try Satellite, or use GPS.
          </div>
        )}
      </div>

      {/* Coordinate footer */}
      <div className="border-t border-slate-100 px-3 py-2.5">
        {gpsLoading ? (
          <p className="flex items-center gap-2 text-xs font-semibold text-amber-700">
            <Loader2 className="h-4 w-4 animate-spin" /> {statusText || "Acquiring GPS signal…"}
          </p>
        ) : pending ? (
          <p className="flex items-center gap-2 text-xs font-semibold text-amber-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Location selected but not confirmed — press “Confirm location” on the map.
          </p>
        ) : hasPoint ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <button
              type="button"
              onClick={focusPin}
              title="Show pin"
              className="flex min-w-0 items-center gap-2 text-left"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-50">
                <MapPin className="h-4 w-4 text-red-600" />
              </span>
              <span className="font-mono text-xs font-bold text-slate-800">
                {lat.toFixed(6)}, {lon.toFixed(6)}
              </span>
            </button>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${accMeta.cls}`}>{accMeta.label}</span>
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={copyCoords}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() => { setPending(null); onClear?.(); }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <X className="h-3.5 w-3.5" /> Clear
              </button>
            </div>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Crosshair className="h-4 w-4 shrink-0 text-slate-400" />
            {showStatusText ? statusText : "No location yet — click the map and confirm, or use GPS."}
          </p>
        )}
      </div>
    </div>
  );
}
