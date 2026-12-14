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
export const KOS_SELECTED_EDIT_ZOOM = 16;
export const KOS_READONLY_ZOOM = 15;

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

  const hasSelectedPoint = isValidKosCoordinate(latitude, longitude);
  const shouldRender = mode === "edit" || hasSelectedPoint;

  const resolvedHeight = height ?? (mode === "edit" ? 260 : 320);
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
        style={{ height: `${resolvedHeight}px` }}
        className="relative isolate z-0 w-full overflow-hidden rounded-[16px] border border-line bg-page"
      >
        {inView ? (
          <LazyKosLocationMapInner
            mode={mode}
            latitude={displayLatitude}
            longitude={displayLongitude}
            hasSelectedPoint={hasSelectedPoint}
            zoom={resolvedZoom}
            height={resolvedHeight}
            title={title}
            onChange={onChange}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-page text-xs text-muted gap-2">
            <i className="bi bi-map text-brand-700" aria-hidden="true" />
            <span>Menyiapkan peta lokasi...</span>
          </div>
        )}
      </div>
    </div>
  );
}
