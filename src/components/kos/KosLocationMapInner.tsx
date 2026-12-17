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
  hasSelectedPoint: boolean;
  zoom: number;
  baseLayer: "peta" | "satelit";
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
  hasSelectedPoint,
  zoom,
  baseLayer,
  title,
  onChange,
}: KosLocationMapInnerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const streetLayerRef = useRef<L.TileLayer | null>(null);
  const satelliteLayerRef = useRef<L.TileLayer | null>(null);
  const baseLayerRef = useRef(baseLayer);
  baseLayerRef.current = baseLayer;
  const onChangeRef = useRef(onChange);
  const lastInternalCoordRef = useRef<{ lat: number; lng: number } | null>(null);
  const prevHasSelectedRef = useRef<boolean>(hasSelectedPoint);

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

    // scrollWheelZoom dimatikan agar gulir halaman form maupun detail tidak terjebak di peta
    const map = L.map(el, {
      center: [latitude, longitude],
      zoom,
      scrollWheelZoom: false,
      zoomControl: true,
      attributionControl: true,
    });

    const streetLayer = L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      }
    );

    // Ubin satelit gratis tanpa API key, Esri World Imagery
    const satelliteLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 19,
        maxNativeZoom: 18,
        attribution:
          'Tiles &copy; <a href="https://www.esri.com" target="_blank" rel="noopener noreferrer">Esri</a> — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
      }
    );

    streetLayerRef.current = streetLayer;
    satelliteLayerRef.current = satelliteLayer;
    (baseLayerRef.current === "satelit" ? satelliteLayer : streetLayer).addTo(
      map
    );

    const marker = L.marker([latitude, longitude], {
      icon: createTealPinIcon(),
      draggable: isEditable,
      autoPan: isEditable,
      keyboard: isEditable,
      title:
        title ||
        (isEditable
          ? "Geser peta, ketuk lokasi, atau geser penanda ke titik kos"
          : "Titik lokasi kos"),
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

      // 1. Menggeser peta: penanda ikut berada di tengah peta dan memperbarui titik saat geseran selesai
      map.on("drag", () => {
        marker.setLatLng(map.getCenter());
      });

      map.on("dragend", () => {
        const center = map.getCenter();
        marker.setLatLng(center);
        emitCoord(center.lat, center.lng);
      });

      // 2. Menggeser penanda secara langsung
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        map.panTo(pos, { animate: true });
        emitCoord(pos.lat, pos.lng);
      });

      // 3. Mengetuk / mengklik titik lain pada peta
      map.on("click", (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        map.panTo(e.latlng, { animate: true });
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
      streetLayerRef.current = null;
      satelliteLayerRef.current = null;
    };
    // Sengaja hanya dijalankan saat mount atau mode berubah; perubahan koordinat ditangani efek berikutnya
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Ganti ubin dasar saat pengguna memilih Peta atau Satelit, tanpa
  // menggeser pusat, zoom, maupun penanda yang sudah ditentukan
  useEffect(() => {
    const map = mapRef.current;
    const streetLayer = streetLayerRef.current;
    const satelliteLayer = satelliteLayerRef.current;
    if (!map || !streetLayer || !satelliteLayer) return;

    const activeLayer = baseLayer === "satelit" ? satelliteLayer : streetLayer;
    const inactiveLayer =
      baseLayer === "satelit" ? streetLayer : satelliteLayer;
    if (map.hasLayer(inactiveLayer)) {
      map.removeLayer(inactiveLayer);
    }
    if (!map.hasLayer(activeLayer)) {
      activeLayer.addTo(map);
    }
  }, [baseLayer]);

  // Sinkronkan posisi penanda & pusat peta saat koordinat diperbarui dari luar
  // (memilih saran autocomplete, Gunakan Lokasi Saya, Periksa Tautan, atau Hapus titik)
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const wasSelected = prevHasSelectedRef.current;
    prevHasSelectedRef.current = hasSelectedPoint;

    const lastInternal = lastInternalCoordRef.current;
    const isFromInternalAction =
      hasSelectedPoint &&
      lastInternal !== null &&
      Math.abs(lastInternal.lat - latitude) <= 1e-6 &&
      Math.abs(lastInternal.lng - longitude) <= 1e-6;

    if (isFromInternalAction) {
      lastInternalCoordRef.current = null;
      return;
    }

    const current = marker.getLatLng();
    const movedSignificantly =
      Math.abs(current.lat - latitude) > 1e-6 ||
      Math.abs(current.lng - longitude) > 1e-6 ||
      wasSelected !== hasSelectedPoint;

    if (movedSignificantly) {
      marker.setLatLng([latitude, longitude]);
      const targetZoom = hasSelectedPoint
        ? Math.max(map.getZoom(), zoom)
        : zoom;
      map.setView([latitude, longitude], targetZoom, { animate: true });
    }
  }, [latitude, longitude, zoom, hasSelectedPoint]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={
        title
          ? `Peta titik lokasi ${title}`
          : mode === "edit"
          ? "Peta penentuan titik lokasi kos"
          : "Peta lokasi kos"
      }
      className="h-full w-full select-none [&_.leaflet-control-attribution]:!bg-surface/90 [&_.leaflet-control-attribution]:!text-muted [&_.leaflet-control-attribution_a]:!text-brand-700 [&_.leaflet-bar_a]:!bg-surface [&_.leaflet-bar_a]:!text-ink [&_.leaflet-bar_a]:!border-line"
    />
  );
}
