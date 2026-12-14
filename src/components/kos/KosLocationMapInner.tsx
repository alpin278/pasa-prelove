"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import L from "leaflet";

export interface KosLocationChangePayload {
  latitude: number;
  longitude: number;
  googleMapsUrl: string;
}

export interface KosLocationMapInnerProps {
  mode: "edit" | "readonly";
  latitude: number;
  longitude: number;
  zoom: number;
  height: number;
  title?: string;
  onChange?: (next: KosLocationChangePayload) => void;
}

function buildCoordMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

function createTealPinIcon(): L.DivIcon {
  return L.divIcon({
    className: "pasa-kos-leaflet-pin",
    html: `<span style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;filter:drop-shadow(0 3px 6px rgba(12,27,30,0.35));">
      <i class="bi bi-geo-alt-fill" aria-hidden="true" style="font-size:32px;line-height:1;color:#237e88;-webkit-text-stroke:1.5px #ffffff;"></i>
    </span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 34],
  });
}

export default function KosLocationMapInner({
  mode,
  latitude,
  longitude,
  zoom,
  height,
  title,
  onChange,
}: KosLocationMapInnerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const lastInternalCoordRef = useRef<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Inisialisasi peta Leaflet sekali per mount
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Pastikan kontainer bersih pada remount StrictMode / navigasi cepat
    if ((el as unknown as { _leaflet_id?: number })._leaflet_id) {
      delete (el as unknown as { _leaflet_id?: number })._leaflet_id;
    }

    const isEditable = mode === "edit";

    const map = L.map(el, {
      center: [latitude, longitude],
      zoom,
      scrollWheelZoom: isEditable,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    const marker = L.marker([latitude, longitude], {
      icon: createTealPinIcon(),
      draggable: isEditable,
      autoPan: isEditable,
      keyboard: isEditable,
      title: title || (isEditable ? "Geser pin untuk membetulkan titik kos" : "Titik lokasi kos"),
    }).addTo(map);

    if (isEditable) {
      const emitCoord = (rawLat: number, rawLng: number) => {
        const lat = Number(rawLat.toFixed(6));
        const lng = Number(rawLng.toFixed(6));
        lastInternalCoordRef.current = { lat, lng };
        onChangeRef.current?.({
          latitude: lat,
          longitude: lng,
          googleMapsUrl: buildCoordMapsUrl(lat, lng),
        });
      };

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        emitCoord(pos.lat, pos.lng);
      });

      map.on("click", (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        emitCoord(e.latlng.lat, e.latlng.lng);
      });
    }

    mapRef.current = map;
    markerRef.current = marker;

    // Pastikan ukuran tile selalu pas saat layout berubah di mobile/desktop
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ pan: false });
      });
      resizeObserver.observe(el);
    }

    const timer = window.setTimeout(() => {
      map.invalidateSize({ pan: false });
    }, 120);

    return () => {
      window.clearTimeout(timer);
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Sengaja hanya dijalankan saat mount atau mode berubah; perubahan koordinat ditangani efek berikutnya
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Sinkronkan posisi pin & tampilan peta saat koordinat diperbarui dari luar (saran alamat, tautan Maps, lokasi saya)
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const current = marker.getLatLng();
    const movedSignificantly =
      Math.abs(current.lat - latitude) > 1e-6 ||
      Math.abs(current.lng - longitude) > 1e-6;

    if (movedSignificantly) {
      marker.setLatLng([latitude, longitude]);
    }

    const lastInternal = lastInternalCoordRef.current;
    const isFromInternalAction =
      lastInternal !== null &&
      Math.abs(lastInternal.lat - latitude) <= 1e-6 &&
      Math.abs(lastInternal.lng - longitude) <= 1e-6;

    if (isFromInternalAction) {
      lastInternalCoordRef.current = null;
      return;
    }

    if (movedSignificantly) {
      map.setView([latitude, longitude], Math.max(map.getZoom(), zoom), {
        animate: true,
      });
    }
  }, [latitude, longitude, zoom]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={
        title
          ? `Peta titik lokasi ${title}`
          : mode === "edit"
          ? "Peta penyesuaian titik lokasi kos"
          : "Peta lokasi kos"
      }
      style={{ height: `${height}px` }}
      className="w-full select-none [&_.leaflet-control-attribution]:!bg-surface/90 [&_.leaflet-control-attribution]:!text-muted [&_.leaflet-control-attribution_a]:!text-brand-700 [&_.leaflet-bar_a]:!bg-surface [&_.leaflet-bar_a]:!text-ink [&_.leaflet-bar_a]:!border-line"
    />
  );
}
