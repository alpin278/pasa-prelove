"use client";

import { useEffect, useId, useRef, useState } from "react";
import { parseGoogleMapsUrl } from "@/lib/kos";

interface PlaceSuggestion {
  id: string;
  name: string;
  address: string;
  needsDetails: boolean;
  latitude?: number;
  longitude?: number;
}

interface KosAddressAutocompleteProps {
  address: string;
  onAddressChange: (nextAddress: string) => void;
  latitude: number | null;
  longitude: number | null;
  googleMapsUrl: string;
  onLocationChange: (next: {
    latitude: number | null;
    longitude: number | null;
    googleMapsUrl: string;
  }) => void;
}

function generateSessionToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function buildCoordMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export function KosAddressAutocomplete({
  address,
  onAddressChange,
  latitude,
  longitude,
  googleMapsUrl,
  onLocationChange,
}: KosAddressAutocompleteProps) {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const sessionTokenRef = useRef<string>(generateSessionToken());
  const abortRef = useRef<AbortController | null>(null);

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searching, setSearching] = useState(false);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Jalan keluar manual (tautan Google Maps / geolokasi)
  const [showManual, setShowManual] = useState(
    Boolean(googleMapsUrl && (latitude === null || longitude === null))
  );
  const [geoLoading, setGeoLoading] = useState(false);
  const [manualNotice, setManualNotice] = useState<string | null>(null);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Debounce 300ms untuk pencarian alamat (minimal 3 huruf)
  useEffect(() => {
    const trimmed = query.trim();

    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }

    if (trimmed.length < 3) {
      setSuggestions([]);
      setSearching(false);
      setHasSearched(false);
      setSearchError(null);
      setActiveIndex(-1);
      return;
    }

    setSearching(true);
    setSearchError(null);

    const timer = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/kos/places/autocomplete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            input: trimmed,
            sessionToken: sessionTokenRef.current,
          }),
          signal: controller.signal,
        });

        const data = (await res.json()) as {
          suggestions?: PlaceSuggestion[];
          error?: string;
          fallbackManual?: boolean;
        };

        if (!res.ok) {
          setSuggestions([]);
          setHasSearched(true);
          setSearchError(
            data.error ??
              "Pencarian alamat sedang tidak tersedia. Silakan isi alamat secara manual di bawah."
          );
          if (data.fallbackManual) {
            setShowManual(true);
          }
          setDropdownOpen(true);
          return;
        }

        const list = Array.isArray(data.suggestions) ? data.suggestions : [];
        setSuggestions(list);
        setHasSearched(true);
        setActiveIndex(list.length > 0 ? 0 : -1);
        setDropdownOpen(true);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") {
          return;
        }
        setSuggestions([]);
        setHasSearched(true);
        setSearchError(
          "Koneksi pencarian alamat gagal. Anda tetap bisa mengisi alamat dan tautan Google Maps secara manual."
        );
        setShowManual(true);
        setDropdownOpen(true);
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setSearching(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [query]);

  async function handleSelectSuggestion(item: PlaceSuggestion) {
    setSearchError(null);
    setStatusNotice(null);
    setManualNotice(null);

    // Jika saran sudah membawa koordinat (mis. dari fallback Photon), langsung terapkan
    if (
      !item.needsDetails &&
      typeof item.latitude === "number" &&
      typeof item.longitude === "number"
    ) {
      const lat = Number(item.latitude.toFixed(6));
      const lng = Number(item.longitude.toFixed(6));
      onAddressChange(item.address || item.name);
      onLocationChange({
        latitude: lat,
        longitude: lng,
        googleMapsUrl: buildCoordMapsUrl(lat, lng),
      });
      setQuery("");
      setSuggestions([]);
      setDropdownOpen(false);
      setActiveIndex(-1);
      setStatusNotice(
        "Alamat dan titik lokasi berhasil diisi. Anda tetap bisa melengkapi detail nomor rumah atau patokan di kolom Alamat Lengkap."
      );
      sessionTokenRef.current = generateSessionToken();
      return;
    }

    // Panggil Place Details (New) dengan session token yang sama
    setSelectingId(item.id);
    try {
      const res = await fetch("/api/kos/places/details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placeId: item.id,
          sessionToken: sessionTokenRef.current,
        }),
      });

      const data = (await res.json()) as {
        formattedAddress?: string;
        latitude?: number;
        longitude?: number;
        googleMapsUrl?: string;
        error?: string;
        fallbackManual?: boolean;
      };

      if (
        !res.ok ||
        typeof data.latitude !== "number" ||
        typeof data.longitude !== "number"
      ) {
        setSearchError(
          data.error ??
            "Gagal mengambil koordinat tempat. Anda bisa mengetik alamat manual atau menempel tautan Google Maps."
        );
        setShowManual(true);
        return;
      }

      onAddressChange(data.formattedAddress || item.address || item.name);
      onLocationChange({
        latitude: data.latitude,
        longitude: data.longitude,
        googleMapsUrl:
          data.googleMapsUrl || buildCoordMapsUrl(data.latitude, data.longitude),
      });
      setQuery("");
      setSuggestions([]);
      setDropdownOpen(false);
      setActiveIndex(-1);
      setStatusNotice(
        "Alamat dan titik lokasi berhasil diisi. Anda tetap bisa mengedit kolom Alamat Lengkap tanpa menghapus koordinat."
      );
    } catch {
      setSearchError(
        "Gagal menghubungi server lokasi. Anda tetap bisa mengisi alamat dan tautan Google Maps secara manual."
      );
      setShowManual(true);
    } finally {
      // Ganti session token baru setelah memilih saran agar penagihan sesi tetap hemat
      sessionTokenRef.current = generateSessionToken();
      setSelectingId(null);
    }
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!dropdownOpen) {
      if (e.key === "ArrowDown" && suggestions.length > 0) {
        e.preventDefault();
        setDropdownOpen(true);
        setActiveIndex(0);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (suggestions.length > 0) {
        setActiveIndex((prev) =>
          prev <= 0 ? suggestions.length - 1 : prev - 1
        );
      }
    } else if (e.key === "Enter") {
      if (suggestions.length > 0 && activeIndex >= 0 && activeIndex < suggestions.length) {
        e.preventDefault();
        void handleSelectSuggestion(suggestions[activeIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setDropdownOpen(false);
      setActiveIndex(-1);
    }
  }

  function handleCheckManualMapsUrl() {
    setManualNotice(null);
    const trimmed = googleMapsUrl.trim();
    if (!trimmed) {
      setManualNotice("Tempelkan tautan Google Maps terlebih dahulu.");
      return;
    }

    const parsed = parseGoogleMapsUrl(trimmed);
    if (parsed) {
      const lat = Number(parsed.lat.toFixed(6));
      const lng = Number(parsed.lng.toFixed(6));
      onLocationChange({
        latitude: lat,
        longitude: lng,
        googleMapsUrl: trimmed,
      });
      setManualNotice(`Koordinat berhasil terbaca: ${lat}, ${lng}`);
    } else {
      setManualNotice(
        "Koordinat tidak terbaca dari tautan tersebut. Tautan tetap disimpan, atau pakai tombol Gunakan Lokasi Saya."
      );
    }
  }

  function handleUseMyLocation() {
    setManualNotice(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setManualNotice("Peramban Anda tidak mendukung fitur geolokasi.");
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onLocationChange({
          latitude: lat,
          longitude: lng,
          googleMapsUrl: buildCoordMapsUrl(lat, lng),
        });
        setManualNotice(`Lokasi perangkat berhasil diambil: ${lat}, ${lng}`);
        setGeoLoading(false);
      },
      (err) => {
        setManualNotice(
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Aktifkan izin lokasi di peramban Anda."
            : "Gagal mengambil lokasi perangkat saat ini."
        );
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  const hasCoordinates = latitude !== null && longitude !== null;

  return (
    <div className="rounded-[16px] bg-page border border-line p-4 space-y-4">
      {/* 1. Pencarian Alamat ala Shopee */}
      <div ref={containerRef} className="relative">
        <label
          htmlFor="kos-place-search"
          className="block text-sm font-semibold text-ink mb-1"
        >
          Cari Lokasi / Alamat Kos di Padang
        </label>
        <p className="text-xs text-muted mb-2">
          Ketik nama kos, nama jalan, atau patokan (minimal 3 huruf), lalu pilih
          dari daftar saran agar alamat dan titik peta terisi otomatis.
        </p>

        <div className="relative">
          <i
            className="bi bi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-sm pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="kos-place-search"
            type="text"
            role="combobox"
            autoComplete="off"
            aria-expanded={dropdownOpen}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={
              activeIndex >= 0 && suggestions[activeIndex]
                ? `${listboxId}-opt-${activeIndex}`
                : undefined
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim().length >= 3) {
                setDropdownOpen(true);
              } else {
                setDropdownOpen(false);
              }
            }}
            onFocus={() => {
              if (
                query.trim().length >= 3 &&
                (suggestions.length > 0 || hasSearched || searchError)
              ) {
                setDropdownOpen(true);
              }
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder="Contoh: Jl. Prof. Dr. Hamka Air Tawar, Kos Putri UNP, Pasar Baru Pauh..."
            className="w-full pl-10 pr-10 py-2.5 rounded-[12px] bg-surface border border-line text-base md:text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
          />

          {(searching || selectingId) && (
            <span
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-brand-700"
              aria-label="Mencari lokasi"
            >
              <i className="bi bi-arrow-repeat animate-spin text-sm block" aria-hidden="true" />
            </span>
          )}

          {!searching && !selectingId && query.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSuggestions([]);
                setDropdownOpen(false);
                setHasSearched(false);
                setSearchError(null);
              }}
              aria-label="Bersihkan pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full text-muted hover:text-ink inline-flex items-center justify-center cursor-pointer"
            >
              <i className="bi bi-x-lg text-xs" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Dropdown Saran Alamat */}
        {dropdownOpen && (
          <div
            id={listboxId}
            role="listbox"
            aria-label="Saran alamat kos"
            className="absolute left-0 right-0 mt-1.5 z-30 rounded-[14px] bg-surface border border-line shadow-lg overflow-hidden max-h-72 overflow-y-auto"
          >
            {searching && suggestions.length === 0 ? (
              <div className="px-4 py-3 text-xs text-muted flex items-center gap-2">
                <i
                  className="bi bi-arrow-repeat animate-spin text-brand-700"
                  aria-hidden="true"
                />
                <span>Mencari lokasi di sekitar Kota Padang...</span>
              </div>
            ) : searchError ? (
              <div className="px-4 py-3 text-xs text-muted space-y-1.5">
                <p className="text-ink font-medium flex items-center gap-1.5">
                  <i
                    className="bi bi-info-circle text-brand-700 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{searchError}</span>
                </p>
              </div>
            ) : suggestions.length > 0 ? (
              <ul className="divide-y divide-line/60">
                {suggestions.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const isSelecting = selectingId === item.id;
                  return (
                    <li
                      key={item.id}
                      id={`${listboxId}-opt-${idx}`}
                      role="option"
                      aria-selected={isActive}
                    >
                      <button
                        type="button"
                        disabled={Boolean(selectingId)}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onMouseDown={(e) => {
                          // Mencegah blur sebelum klik selesai di desktop/mobile
                          e.preventDefault();
                        }}
                        onClick={() => void handleSelectSuggestion(item)}
                        className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors duration-100 cursor-pointer disabled:opacity-60 ${
                          isActive
                            ? "bg-pastel-teal/60 text-ink"
                            : "bg-surface text-ink hover:bg-page"
                        }`}
                      >
                        <span className="w-7 h-7 rounded-full bg-pastel-teal text-brand-700 inline-flex items-center justify-center shrink-0 mt-0.5">
                          <i
                            className={`bi ${
                              isSelecting
                                ? "bi-arrow-repeat animate-spin"
                                : "bi-geo-alt"
                            } text-xs`}
                            aria-hidden="true"
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-ink truncate">
                            {item.name}
                          </span>
                          <span className="block text-xs text-muted line-clamp-2 leading-snug mt-0.5">
                            {item.address}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : hasSearched ? (
              <div className="px-4 py-3 text-xs text-muted flex items-start gap-2">
                <i
                  className="bi bi-geo-alt text-muted shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Tempat tidak ditemukan. Anda tetap bisa menulis alamat di
                  bawah dan menempel tautan Google Maps secara manual.
                </span>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* 2. Kolom Alamat Lengkap (tetap bisa diedit manual tanpa menghapus koordinat) */}
      <div>
        <label
          htmlFor="kos-address"
          className="block text-sm font-semibold text-ink mb-1"
        >
          Alamat Lengkap *
        </label>
        <input
          id="kos-address"
          type="text"
          required
          minLength={5}
          value={address}
          onChange={(e) => onAddressChange(e.target.value)}
          placeholder="Contoh: Jl. Prof. Dr. Hamka Gang Melati No. 12, Air Tawar Barat (dekat pagar biru)"
          className="w-full px-3.5 py-2.5 rounded-[12px] bg-surface border border-line text-base md:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <p className="text-[11px] text-muted mt-1">
          Anda dapat menambahkan nomor rumah, gang, atau patokan di sini tanpa
          mengubah titik koordinat peta.
        </p>
      </div>

      {/* 3. Ringkasan Koordinat Tersimpan */}
      {hasCoordinates && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[12px] bg-pastel-teal/70 border border-brand-500/30">
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-700 min-w-0">
            <i className="bi bi-geo-alt-fill shrink-0" aria-hidden="true" />
            <span className="tabular-nums truncate">
              Titik peta tersimpan: {latitude.toFixed(6)},{" "}
              {longitude.toFixed(6)}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {googleMapsUrl && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-brand-700 hover:underline inline-flex items-center gap-1"
              >
                <i className="bi bi-box-arrow-up-right text-[11px]" aria-hidden="true" />
                <span>Cek di Maps</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                onLocationChange({
                  latitude: null,
                  longitude: null,
                  googleMapsUrl: "",
                });
                setStatusNotice(null);
                setManualNotice(null);
              }}
              aria-label="Hapus titik koordinat"
              className="text-xs font-semibold text-muted hover:text-danger cursor-pointer inline-flex items-center gap-1"
            >
              <i className="bi bi-x-lg text-[10px]" aria-hidden="true" />
              <span>Hapus</span>
            </button>
          </div>
        </div>
      )}

      {statusNotice && (
        <p className="text-xs text-brand-700 flex items-start gap-1.5">
          <i className="bi bi-check-circle shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusNotice}</span>
        </p>
      )}

      {/* 4. Jalan Keluar Manual (Tautan Google Maps / Lokasi Saya) */}
      <div className="pt-1 border-t border-line/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowManual((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
          >
            <i
              className={`bi ${showManual ? "bi-chevron-up" : "bi-chevron-down"}`}
              aria-hidden="true"
            />
            <span>
              {showManual
                ? "Sembunyikan opsi tautan Google Maps manual"
                : "Tempat tidak ketemu? Isi tautan Google Maps manual atau gunakan lokasi saya"}
            </span>
          </button>

          <button
            type="button"
            disabled={geoLoading}
            onClick={handleUseMyLocation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-surface border border-line text-xs font-semibold text-ink hover:border-brand-500 disabled:opacity-50 cursor-pointer"
          >
            <i className="bi bi-crosshair text-brand-700" aria-hidden="true" />
            <span>
              {geoLoading ? "Mengambil lokasi..." : "Gunakan Lokasi Saya"}
            </span>
          </button>
        </div>

        {showManual && (
          <div className="space-y-2">
            <label
              htmlFor="kos-maps-url"
              className="block text-xs font-semibold text-ink"
            >
              Tautan Google Maps Manual (Opsional)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="kos-maps-url"
                type="url"
                value={googleMapsUrl}
                onChange={(e) => {
                  const nextUrl = e.target.value;
                  const parsed = parseGoogleMapsUrl(nextUrl);
                  if (parsed) {
                    onLocationChange({
                      latitude: Number(parsed.lat.toFixed(6)),
                      longitude: Number(parsed.lng.toFixed(6)),
                      googleMapsUrl: nextUrl,
                    });
                  } else {
                    onLocationChange({
                      latitude,
                      longitude,
                      googleMapsUrl: nextUrl,
                    });
                  }
                }}
                placeholder="https://www.google.com/maps/@-0.8975,100.3504,17z"
                className="flex-1 px-3.5 py-2 rounded-[12px] bg-surface border border-line text-base md:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                type="button"
                onClick={handleCheckManualMapsUrl}
                className="px-4 py-2 rounded-[12px] border border-brand-500 text-brand-700 text-xs sm:text-sm font-semibold hover:bg-pastel-teal/50 shrink-0 cursor-pointer"
              >
                <i className="bi bi-search mr-1.5" aria-hidden="true" />
                Periksa Tautan
              </button>
            </div>
          </div>
        )}

        {manualNotice && <p className="text-xs text-muted">{manualNotice}</p>}
      </div>
    </div>
  );
}
