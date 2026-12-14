"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type {
  KosLocationChangePayload,
  KosLocationMapInnerProps,
} from "./KosLocationMapInner";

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

  const valid = isValidKosCoordinate(latitude, longitude);
  const resolvedHeight = height ?? (mode === "edit" ? 260 : 320);
  const resolvedZoom = zoom ?? (mode === "edit" ? 16 : 15);

  useEffect(() => {
    if (!valid || inView) return;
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
  }, [valid, inView]);

  if (!valid) {
    return null;
  }

  return (
    <div ref={wrapperRef} className="space-y-2">
      {mode === "edit" && (
        <div className="flex items-center justify-between gap-2 text-xs text-muted px-0.5">
          <span className="inline-flex items-center gap-1.5">
            <i
              className="bi bi-arrows-move text-brand-700 shrink-0"
              aria-hidden="true"
            />
            <span>
              Geser pin atau klik peta untuk membetulkan titik kos. Alamat
              tertulis tidak akan tertimpa.
            </span>
          </span>
        </div>
      )}

      <div
        style={{ height: `${resolvedHeight}px` }}
        className="relative isolate z-0 w-full overflow-hidden rounded-[16px] border border-line bg-page"
      >
        {inView ? (
          <LazyKosLocationMapInner
            mode={mode}
            latitude={latitude}
            longitude={longitude as number}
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
