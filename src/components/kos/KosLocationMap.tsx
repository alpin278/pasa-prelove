"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type {
  KosLocationChangePayload,
  KosLocationMapInnerProps,
} from "./KosLocationMapInner";

// Koordinat pusat Kota Padang (hanya untuk tampilan awal peta, TIDAK disimpan ke database sebelum pengguna menentukan titik)
export const PADANG_MAP_DEFAULT_CENTER = {
  latitude: -0.9471,
  longitude: 100.4172,
} as const;

export const PADANG_MAP_DEFAULT_ZOOM = 13;
export const KOS_SELECTED_EDIT_ZOOM = 17;
export const KOS_READONLY_ZOOM = 17;

export type KosMapBaseLayer = "peta" | "satelit";

const MAP_LAYER_STORAGE_KEY = "pasa-kos-map-layer";

function buildCoordMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

const LazyKosLocationMapInner = dynamic<KosLocationMapInnerProps>(
  () => import("./KosLocationMapInner"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center bg-page text-xs text-muted gap-2 animate-pulse">
        <i className="bi bi-map text-brand-700" aria-hidden="true" />
        <span>Memuat peta lokasi...</span>
      </div>
    ),
  }
);

export interface KosLocationMapProps {
  mode: "edit" | "readonly";
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  height?: number;
  zoom?: number;
  title?: string;
  onChange?: (next: KosLocationChangePayload) => void;
}

export function isValidKosCoordinate(
  lat: number | null | undefined,
  lng: number | null | undefined
): lat is number {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function KosLocationMap({
  mode,
  latitude,
  longitude,
  height,
  zoom,
  title,
  onChange,
}: KosLocationMapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(mode === "edit");
  const [baseLayer, setBaseLayer] = useState<KosMapBaseLayer>("peta");
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Ingat pilihan tampilan terakhir pengguna (Peta atau Satelit)
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(MAP_LAYER_STORAGE_KEY);
      if (saved === "satelit" || saved === "peta") {
        setBaseLayer(saved);
      }
    } catch {
      // localStorage tidak tersedia, pakai tampilan Peta bawaan
    }
  }, []);

  function handleBaseLayerChange(next: KosMapBaseLayer) {
    setBaseLayer(next);
    try {
      window.localStorage.setItem(MAP_LAYER_STORAGE_KEY, next);
    } catch {
      // Abaikan bila localStorage tidak tersedia
    }
  }

  function handleUseMyLocation() {
    setGeoError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Peramban Anda tidak mendukung fitur geolokasi.");
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onChange?.({
          latitude: lat,
          longitude: lng,
          googleMapsUrl: buildCoordMapsUrl(lat, lng),
        });
        setGeoLoading(false);
      },
      (err) => {
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Aktifkan izin lokasi di peramban Anda."
            : "Gagal mengambil lokasi perangkat saat ini."
        );
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  const hasSelectedPoint = isValidKosCoordinate(latitude, longitude);
  const shouldRender = mode === "edit" || hasSelectedPoint;

  // Peta form dibuat tinggi dan responsif supaya area sekitar titik terlihat
  // luas, terutama di ponsel. Halaman detail memakai tinggi tetapnya sendiri.
  const resolvedHeight =
    height !== undefined
      ? `${height}px`
      : mode === "edit"
      ? "clamp(340px, 52dvh, 440px)"
      : "320px";
  const resolvedZoom =
    zoom ??
    (mode === "edit"
      ? hasSelectedPoint
        ? KOS_SELECTED_EDIT_ZOOM
        : PADANG_MAP_DEFAULT_ZOOM
      : KOS_READONLY_ZOOM);

  const displayLatitude = hasSelectedPoint
    ? latitude
    : PADANG_MAP_DEFAULT_CENTER.latitude;
  const displayLongitude = hasSelectedPoint
    ? (longitude as number)
    : PADANG_MAP_DEFAULT_CENTER.longitude;

  useEffect(() => {
    if (!shouldRender || inView) return;
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldRender, inView]);

  if (!shouldRender) {
    return null;
  }

  return (
    <div ref={wrapperRef} className="space-y-2">
      {mode === "edit" && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-0.5">
          <span className="inline-flex items-start sm:items-center gap-1.5 text-muted">
            <i
              className="bi bi-arrows-move text-brand-700 shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <span>
              Geser peta sampai penanda tepat di lokasi kos, atau ketuk titik
              pada peta. Alamat tetap diisi manual bila tidak ada di saran.
            </span>
          </span>

          {hasSelectedPoint ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pastel-teal text-brand-700 font-semibold shrink-0">
              <i className="bi bi-check-circle-fill" aria-hidden="true" />
              <span>Titik sudah dipilih</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pastel-orange text-ink font-semibold shrink-0">
              <i className="bi bi-geo-alt" aria-hidden="true" />
              <span>Titik belum ditentukan</span>
            </span>
          )}
        </div>
      )}

      <div
        style={{ height: resolvedHeight }}
        className="relative isolate z-0 w-full overflow-hidden rounded-[16px] border border-line bg-page"
      >
        {inView ? (
          <LazyKosLocationMapInner
            mode={mode}
            latitude={displayLatitude}
            longitude={displayLongitude}
            hasSelectedPoint={hasSelectedPoint}
            zoom={resolvedZoom}
            baseLayer={baseLayer}
            title={title}
            onChange={onChange}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-page text-xs text-muted gap-2">
            <i className="bi bi-map text-brand-700" aria-hidden="true" />
            <span>Menyiapkan peta lokasi...</span>
          </div>
        )}

        {/* Pilihan tampilan Peta / Satelit di pojok kanan atas peta */}
        <div
          role="group"
          aria-label="Tampilan peta"
          className="absolute right-3 top-3 z-[600] flex rounded-full border border-line bg-surface/95 p-0.5 shadow-md backdrop-blur-sm"
        >
          <button
            type="button"
            aria-pressed={baseLayer === "peta"}
            onClick={() => handleBaseLayerChange("peta")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
              baseLayer === "peta"
                ? "bg-brand-600 text-white"
                : "text-ink hover:text-brand-700"
            }`}
          >
            <i className="bi bi-map" aria-hidden="true" />
            <span>Peta</span>
          </button>
          <button
            type="button"
            aria-pressed={baseLayer === "satelit"}
            onClick={() => handleBaseLayerChange("satelit")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
              baseLayer === "satelit"
                ? "bg-brand-600 text-white"
                : "text-ink hover:text-brand-700"
            }`}
          >
            <i className="bi bi-globe2" aria-hidden="true" />
            <span>Satelit</span>
          </button>
        </div>

        {/* Gunakan Lokasi Saya di pojok kanan bawah peta, hanya di form */}
        {mode === "edit" && (
          <button
            type="button"
            disabled={geoLoading}
            onClick={handleUseMyLocation}
            aria-label="Gunakan lokasi saya"
            title="Gunakan lokasi saya"
            className="absolute bottom-8 right-3 z-[600] inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/95 px-3 py-2 text-xs font-semibold text-ink shadow-md backdrop-blur-sm transition-colors duration-150 hover:border-brand-500 hover:text-brand-700 disabled:opacity-60 cursor-pointer"
          >
            <i
              className={`bi ${
                geoLoading ? "bi-arrow-repeat animate-spin" : "bi-crosshair"
              } text-brand-700`}
              aria-hidden="true"
            />
            <span>{geoLoading ? "Mengambil lokasi..." : "Lokasi Saya"}</span>
          </button>
        )}

        {mode === "edit" && geoError && (
          <p
            role="alert"
            className="absolute bottom-8 left-3 z-[600] max-w-[68%] rounded-[12px] border border-danger/30 bg-surface/95 px-3 py-2 text-xs font-medium text-danger shadow-md backdrop-blur-sm"
          >
            {geoError}
          </p>
        )}
      </div>
    </div>
  );
}
