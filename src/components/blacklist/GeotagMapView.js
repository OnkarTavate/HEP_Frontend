"use client";

/**
 * Read-only map for a blacklist entry's recorded location (details view).
 * Shows the pin (+ GPS accuracy circle when known), Street / Satellite toggle and recentre.
 * Uses the same tiles and pin as GeotagMapPicker.
 */

import "leaflet/dist/leaflet.css";
import React, { useEffect, useRef, useState } from "react";
import { Map as MapIcon, Satellite, LocateFixed, Loader2 } from "lucide-react";
import { STREET, STREET_FALLBACK, SATELLITE, SATELLITE_LABELS, PIN_HTML } from "./GeotagMapPicker";

const ZOOM = 17;

export default function GeotagMapView({ latitude, longitude, accuracy, height = 220 }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef({});
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [base, setBase] = useState("street");

  const lat = parseFloat(latitude);
  const lon = parseFloat(longitude);
  const acc = parseFloat(accuracy);
  const valid = Number.isFinite(lat) && Number.isFinite(lon);

  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    let resizeObserver;

    (async () => {
      let L;
      try {
        const mod = await import("leaflet");
        L = mod.default || mod;
      } catch (err) {
        console.error("Leaflet failed to load:", err);
        if (!cancelled) setFailed(true);
        return;
      }
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        zoomControl: false,
        scrollWheelZoom: false, // don't hijack scrolling inside the details modal
        minZoom: 5,
      }).setView([lat, lon], ZOOM);
      map.attributionControl.setPrefix(false);
      L.control.zoom({ position: "topright" }).addTo(map);

      const street = L.tileLayer(STREET.url, STREET.options);
      let loaded = 0;
      let errors = 0;
      street.on("tileload", () => { loaded += 1; });
      street.on("tileerror", () => {
        errors += 1;
        if (loaded === 0 && errors === 4) {
          street.options.subdomains = STREET_FALLBACK.options.subdomains;
          street.setUrl(STREET_FALLBACK.url);
        }
      });
      const satellite = L.layerGroup([
        L.tileLayer(SATELLITE.url, SATELLITE.options),
        ...SATELLITE_LABELS.map((url) => L.tileLayer(url, { maxZoom: 20, maxNativeZoom: 19 })),
      ]);
      layersRef.current = { street, satellite };
      street.addTo(map);

      L.marker([lat, lon], {
        keyboard: false,
        icon: L.divIcon({ className: "apacs-map-pin", html: PIN_HTML, iconSize: [32, 44], iconAnchor: [16, 42] }),
      }).addTo(map);
      if (Number.isFinite(acc) && acc > 0) {
        L.circle([lat, lon], {
          radius: acc, color: "#2563eb", weight: 1.5, fillColor: "#3b82f6", fillOpacity: 0.12, interactive: false,
        }).addTo(map);
      }

      resizeObserver = new ResizeObserver(() => map.invalidateSize());
      resizeObserver.observe(containerRef.current);
      mapRef.current = map;
      setReady(true);
    })();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [valid, lat, lon, acc]);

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

  if (!valid) return null;

  return (
    <div className="relative isolate overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200" style={{ height }}>
      <div ref={containerRef} className="absolute inset-0 z-0" />

      {!ready && !failed && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
        </div>
      )}
      {failed && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center p-4 text-center text-xs font-semibold text-slate-500">
          Map could not be loaded.
        </div>
      )}

      {ready && (
        <div className="absolute left-2 top-2 z-[1000] flex items-center gap-1">
          <div className="inline-flex rounded-lg bg-white/95 p-0.5 shadow ring-1 ring-slate-200">
            {[
              { id: "street", label: "Street", Icon: MapIcon },
              { id: "satellite", label: "Satellite", Icon: Satellite },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setBase(id)}
                aria-pressed={base === id}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                  base === id ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Icon className="h-3 w-3" /> {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            title="Recentre on location"
            onClick={() => mapRef.current?.setView([lat, lon], ZOOM)}
            className="rounded-lg bg-white/95 p-1.5 text-slate-600 shadow ring-1 ring-slate-200 hover:text-slate-900"
          >
            <LocateFixed className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
