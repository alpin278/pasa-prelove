"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  getKelurahanByKecamatan,
  getMobileCategoryLabel,
} from "@/lib/constants";
import type { Category, KecamatanItem } from "@/lib/types";
import { CurrencyInput } from "@/components/CurrencyInput";
import { recordHabitSignal } from "@/lib/habitTracker";
import { usePreserveScrollOnChange } from "@/components/usePreserveScroll";

export interface ExploreFilterValues {
  q?: string;
  kategori?: string;
  minHarga?: string;
  maxHarga?: string;
  kondisi?: string;
  kecamatan?: string;
  kelurahan?: string;
  nego?: string;
  urutan?: string;
}

interface ExploreFilterFormProps {
  categories: Category[];
  kecamatanList: KecamatanItem[];
  initialFilters: ExploreFilterValues;
  initialTotalCount: number;
}

const PRICE_PRESETS: Array<{
  label: string;
  min: string;
  max: string;
}> = [
  { label: "Di bawah 100rb", min: "", max: "100000" },
  { label: "100rb - 500rb", min: "100000", max: "500000" },
  { label: "500rb - 1jt", min: "500000", max: "1000000" },
  { label: "Di atas 1jt", min: "1000000", max: "" },
];

const KONDISI_CHIPS: Array<{ label: string; value: string }> = [
  { label: "Semua", value: "" },
  { label: "Seperti Baru", value: "Seperti Baru" },
  { label: "Bekas Baik", value: "Bekas Baik" },
  { label: "Bekas Layak", value: "Bekas Ada Minus" },
  { label: "Baru", value: "Baru" },
];

const URUTAN_CHIPS: Array<{ label: string; value: string }> = [
  { label: "Terbaru", value: "terbaru" },
  { label: "Harga Termurah", value: "termurah" },
  { label: "Harga Termahal", value: "termahal" },
];

function buildFilterUrl(vals: {
  q: string;
  kategori: string;
  minHarga: string;
  maxHarga: string;
  kondisi: string;
  kecamatan: string;
  kelurahan: string;
  nego: boolean;
  urutan: string;
}) {
  const params = new URLSearchParams();
  if (vals.q.trim()) params.set("q", vals.q.trim());
  if (vals.kategori) params.set("kategori", vals.kategori);
  if (vals.minHarga) params.set("minHarga", vals.minHarga);
  if (vals.maxHarga) params.set("maxHarga", vals.maxHarga);
  if (vals.kondisi) params.set("kondisi", vals.kondisi);
  if (vals.kecamatan) params.set("kecamatan", vals.kecamatan);
  if (vals.kelurahan) params.set("kelurahan", vals.kelurahan);
  if (vals.nego) params.set("nego", "1");
  if (vals.urutan && vals.urutan !== "terbaru") params.set("urutan", vals.urutan);
  const qs = params.toString();
  return qs ? `/jelajah?${qs}` : "/jelajah";
}

function buildCountQueryString(vals: {
  q: string;
  kategori: string;
  minHarga: string;
  maxHarga: string;
  kondisi: string;
  kecamatan: string;
  kelurahan: string;
  nego: boolean;
}) {
  const params = new URLSearchParams();
  if (vals.q.trim()) params.set("q", vals.q.trim());
  if (vals.kategori) params.set("kategori", vals.kategori);
  if (vals.minHarga) params.set("minHarga", vals.minHarga);
  if (vals.maxHarga) params.set("maxHarga", vals.maxHarga);
  if (vals.kondisi) params.set("kondisi", vals.kondisi);
  if (vals.kecamatan) params.set("kecamatan", vals.kecamatan);
  if (vals.kelurahan) params.set("kelurahan", vals.kelurahan);
  if (vals.nego) params.set("nego", "1");
  return params.toString();
}

export function ExploreFilterForm({
  categories,
  kecamatanList,
  initialFilters,
  initialTotalCount,
}: ExploreFilterFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const captureScroll = usePreserveScrollOnChange(
    JSON.stringify(initialFilters)
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [q, setQ] = useState(initialFilters.q ?? "");
  const [kategori, setKategori] = useState(initialFilters.kategori ?? "");
  const [minHarga, setMinHarga] = useState(initialFilters.minHarga ?? "");
  const [maxHarga, setMaxHarga] = useState(initialFilters.maxHarga ?? "");
  const [kondisi, setKondisi] = useState(initialFilters.kondisi ?? "");
  const [kecamatan, setKecamatan] = useState(initialFilters.kecamatan ?? "");
  const [kelurahan, setKelurahan] = useState(initialFilters.kelurahan ?? "");
  const kelurahanOptions = getKelurahanByKecamatan(kecamatan);
  const [nego, setNego] = useState(initialFilters.nego === "1");
  const [urutan, setUrutan] = useState(initialFilters.urutan ?? "terbaru");

  const [liveCount, setLiveCount] = useState<number>(initialTotalCount);
  const [counting, setCounting] = useState(false);

  // Touch drag-to-close on mobile bottom sheet handle
  const touchStartYRef = useRef<number | null>(null);
  const lastFetchedQueryRef = useRef<string | null>(null);
  const lastNavigatedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sinkronkan state ketika URL searchParams berubah (misal lewat klik chip X / Reset)
  useEffect(() => {
    setQ(initialFilters.q ?? "");
    setKategori(initialFilters.kategori ?? "");
    setMinHarga(initialFilters.minHarga ?? "");
    setMaxHarga(initialFilters.maxHarga ?? "");
    setKondisi(initialFilters.kondisi ?? "");
    setKecamatan(initialFilters.kecamatan ?? "");
    setKelurahan(initialFilters.kelurahan ?? "");
    setNego(initialFilters.nego === "1");
    setUrutan(initialFilters.urutan ?? "terbaru");
    setLiveCount(initialTotalCount);
    lastFetchedQueryRef.current = buildCountQueryString({
      q: initialFilters.q ?? "",
      kategori: initialFilters.kategori ?? "",
      minHarga: initialFilters.minHarga ?? "",
      maxHarga: initialFilters.maxHarga ?? "",
      kondisi: initialFilters.kondisi ?? "",
      kecamatan: initialFilters.kecamatan ?? "",
      kelurahan: initialFilters.kelurahan ?? "",
      nego: initialFilters.nego === "1",
    });
  }, [
    initialFilters.q,
    initialFilters.kategori,
    initialFilters.minHarga,
    initialFilters.maxHarga,
    initialFilters.kondisi,
    initialFilters.kecamatan,
    initialFilters.kelurahan,
    initialFilters.nego,
    initialFilters.urutan,
    initialTotalCount,
  ]);

  // Kunci scroll latar & tangani tombol Escape saat bottom sheet terbuka
  useEffect(() => {
    if (!sheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSheetOpen(false);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sheetOpen]);

  // Hitung ulang jumlah barang langsung setiap kali filter berubah
  useEffect(() => {
    const countQs = buildCountQueryString({
      q,
      kategori,
      minHarga,
      maxHarga,
      kondisi,
      kecamatan,
      kelurahan,
      nego,
    });

    if (lastFetchedQueryRef.current === countQs) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setCounting(true);
      try {
        const res = await fetch(
          countQs ? `/api/listings/count?${countQs}` : "/api/listings/count",
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const json = (await res.json()) as { count?: number };
        if (typeof json.count === "number") {
          setLiveCount(json.count);
          lastFetchedQueryRef.current = countQs;
        }
      } catch {
        // Abaikan jika request dibatalkan oleh perubahan filter berikutnya
      } finally {
        if (!controller.signal.aborted) {
          setCounting(false);
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q, kategori, minHarga, maxHarga, kondisi, kecamatan, kelurahan, nego]);

  // Ketikan kata kunci dan harga manual berlaku sendiri sesudah berhenti
  // mengetik sebentar, tanpa tombol Terapkan. Enter tetap langsung.
  useEffect(() => {
    const appliedQ = initialFilters.q ?? "";
    const appliedMin = initialFilters.minHarga ?? "";
    const appliedMax = initialFilters.maxHarga ?? "";
    if (q === appliedQ && minHarga === appliedMin && maxHarga === appliedMax) {
      return;
    }
    const timer = window.setTimeout(() => {
      navigateWith({
        q,
        kategori,
        minHarga,
        maxHarga,
        kondisi,
        kecamatan,
        kelurahan,
        nego,
        urutan,
      });
    }, 500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, minHarga, maxHarga]);

  // Jumlah filter aktif pada URL saat ini (untuk badge di tombol Saring mobile)
  const activeSheetFilterCount = [
    Boolean(initialFilters.kategori),
    Boolean(initialFilters.minHarga || initialFilters.maxHarga),
    Boolean(initialFilters.kondisi),
    Boolean(initialFilters.kecamatan),
    Boolean(initialFilters.kelurahan),
    initialFilters.nego === "1",
    Boolean(initialFilters.urutan && initialFilters.urutan !== "terbaru"),
  ].filter(Boolean).length;

  type FilterState = {
    q: string;
    kategori: string;
    minHarga: string;
    maxHarga: string;
    kondisi: string;
    kecamatan: string;
    kelurahan: string;
    nego: boolean;
    urutan: string;
  };

  function currentState(): FilterState {
    return {
      q,
      kategori,
      minHarga,
      maxHarga,
      kondisi,
      kecamatan,
      kelurahan,
      nego,
      urutan,
    };
  }

  function navigateWith(vals: FilterState, closeAfter = false) {
    if (vals.q.trim() || vals.kategori || vals.kecamatan) {
      recordHabitSignal({
        keyword: vals.q.trim() || undefined,
        categorySlug: vals.kategori || undefined,
        kecamatan: vals.kecamatan || undefined,
        weight: 3,
      });
    }
    if (closeAfter) setSheetOpen(false);
    const url = buildFilterUrl(vals);
    if (lastNavigatedUrlRef.current === url) return;
    lastNavigatedUrlRef.current = url;
    captureScroll();
    startTransition(() => {
      router.push(url, { scroll: false });
    });
  }

  // Tombol Terapkan dan Enter, untuk ketikan kata kunci dan harga manual.
  function applyFilters(closeAfter = false) {
    navigateWith(currentState(), closeAfter);
  }

  // Chip dan saklar langsung berlaku begitu ditekan, tanpa menunggu Terapkan.
  // Di bottom sheet mobile sheet tetap terbuka supaya bisa memilih beberapa
  // chip berurutan, hasilnya sudah berubah di belakang sheet.
  function applyInstant(overrides: Partial<FilterState>) {
    navigateWith({ ...currentState(), ...overrides });
  }

  function handleResetDraft() {
    setKategori("");
    setMinHarga("");
    setMaxHarga("");
    setKondisi("");
    setKecamatan("");
    setKelurahan("");
    setNego(false);
    setUrutan("terbaru");
    applyInstant({
      kategori: "",
      minHarga: "",
      maxHarga: "",
      kondisi: "",
      kecamatan: "",
      kelurahan: "",
      nego: false,
      urutan: "terbaru",
    });
  }

  function handleResetAllAndNavigate() {
    setQ("");
    handleResetDraft();
    setSheetOpen(false);
    captureScroll();
    startTransition(() => {
      router.push("/jelajah", { scroll: false });
    });
  }

  function handlePricePreset(min: string, max: string) {
    const isSame = minHarga === min && maxHarga === max;
    const nextMin = isSame ? "" : min;
    const nextMax = isSame ? "" : max;
    setMinHarga(nextMin);
    setMaxHarga(nextMax);
    applyInstant({ minHarga: nextMin, maxHarga: nextMax });
  }

  function handleMobileSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyFilters(false);
  }

  function handleSheetTouchStart(e: React.TouchEvent) {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  }

  function handleSheetTouchEnd(e: React.TouchEvent) {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    if (endY - touchStartYRef.current > 65) {
      setSheetOpen(false);
    }
    touchStartYRef.current = null;
  }

  const sheetButtonLabel = isPending
    ? "Memuat..."
    : `Lihat hasil (${liveCount.toLocaleString("id-ID")} barang)`;

  const chipControls = (
    <div className="space-y-2.5">
      {/* 1. Kategori: wrap chips, "Semua" di awal */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
          Kategori
        </span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => { setKategori(""); applyInstant({ kategori: "" }); }}
            className={`px-2.5 py-2 min-h-[38px] rounded-full border text-xs font-semibold transition-[transform,opacity] duration-150 active:scale-[0.97] cursor-pointer ${
              kategori === ""
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-page text-ink border-line hover:opacity-85"
            }`}
          >
            Semua
          </button>
          {categories.map((cat) => {
            const active = kategori === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => { const next = active ? "" : cat.slug; setKategori(next); applyInstant({ kategori: next }); }}
                className={`px-2.5 py-2 min-h-[38px] rounded-full border text-xs font-semibold transition-[transform,opacity] duration-150 active:scale-[0.97] cursor-pointer ${
                  active
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-page text-ink border-line hover:opacity-85"
                }`}
              >
                {getMobileCategoryLabel(cat.slug, cat.nama)}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Rentang Harga: 2 input sejajar + chips rentang cepat */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
          Rentang Harga
        </span>
        <div className="grid grid-cols-2 gap-2">
          <CurrencyInput
            value={minHarga}
            onChange={setMinHarga}
            placeholder="Minimum"
            ariaLabel="Harga minimum"
            compact
          />
          <CurrencyInput
            value={maxHarga}
            onChange={setMaxHarga}
            placeholder="Maksimum"
            ariaLabel="Harga maksimum"
            compact
          />
        </div>
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {PRICE_PRESETS.map((preset) => {
            const active = minHarga === preset.min && maxHarga === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => handlePricePreset(preset.min, preset.max)}
                className={`px-2.5 py-2 min-h-[38px] rounded-full border text-[11px] font-semibold transition-[transform,opacity] duration-150 active:scale-[0.97] cursor-pointer ${
                  active
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-page text-ink border-line hover:opacity-85"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Kondisi: chips membungkus ke baris berikutnya */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
          Kondisi
        </span>
        <div className="flex flex-wrap gap-1.5">
          {KONDISI_CHIPS.map((opt) => {
            const active = kondisi === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => { setKondisi(opt.value); applyInstant({ kondisi: opt.value }); }}
                className={`px-2.5 py-2 min-h-[38px] rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 max-w-full transition-[transform,opacity] duration-150 active:scale-[0.97] cursor-pointer ${
                  active
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-page text-ink border-line hover:opacity-85"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Kecamatan: chips membungkus, nama panjang tampil utuh */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
          Kecamatan
        </span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setKecamatan("");
              setKelurahan("");
              applyInstant({ kecamatan: "", kelurahan: "" });
            }}
            className={`px-2.5 py-2 min-h-[38px] rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 max-w-full transition-[transform,opacity] duration-150 active:scale-[0.97] cursor-pointer ${
              kecamatan === ""
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-page text-ink border-line hover:opacity-85"
            }`}
          >
            Semua Kecamatan
          </button>
          {kecamatanList.map((kec) => {
            const active = kecamatan === kec.nama;
            return (
              <button
                key={kec.slug}
                type="button"
                onClick={() => {
                  const next = active ? "" : kec.nama;
                  setKecamatan(next);
                  setKelurahan("");
                  applyInstant({ kecamatan: next, kelurahan: "" });
                }}
                className={`px-2.5 py-2 min-h-[38px] rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 max-w-full transition-[transform,opacity] duration-150 active:scale-[0.97] cursor-pointer ${
                  active
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-page text-ink border-line hover:opacity-85"
                }`}
              >
                {kec.nama}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Kelurahan: mengikuti kecamatan terpilih, kosong bila belum dipilih */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
          Kelurahan
        </span>
        {kecamatan ? (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => { setKelurahan(""); applyInstant({ kelurahan: "" }); }}
              className={`px-2.5 py-2 min-h-[38px] rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 max-w-full transition-[transform,opacity] duration-150 active:scale-[0.97] cursor-pointer ${
                kelurahan === ""
                  ? "bg-brand-600 text-white border-brand-600"
                  : "bg-page text-ink border-line hover:opacity-85"
              }`}
            >
              Semua Kelurahan
            </button>
            {kelurahanOptions.map((nama) => {
              const active = kelurahan === nama;
              return (
                <button
                  key={nama}
                  type="button"
                  onClick={() => { const next = active ? "" : nama; setKelurahan(next); applyInstant({ kelurahan: next }); }}
                  className={`px-2.5 py-2 min-h-[38px] rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 max-w-full transition-[transform,opacity] duration-150 active:scale-[0.97] cursor-pointer ${
                    active
                      ? "bg-brand-600 text-white border-brand-600"
                      : "bg-page text-ink border-line hover:opacity-85"
                  }`}
                >
                  {nama}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-muted">Pilih kecamatan dulu</p>
        )}
      </div>

      {/* 6. Urutkan: chips membungkus ke baris berikutnya */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
          Urutkan
        </span>
        <div className="flex flex-wrap gap-1.5">
          {URUTAN_CHIPS.map((opt) => {
            const active = urutan === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => { setUrutan(opt.value); applyInstant({ urutan: opt.value }); }}
                className={`px-2.5 py-2 min-h-[38px] rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 max-w-full transition-[transform,opacity] duration-150 active:scale-[0.97] cursor-pointer ${
                  active
                    ? "bg-brand-600 text-white border-brand-600"
                    : "bg-page text-ink border-line hover:opacity-85"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 7. Hanya yang bisa nego: toggle switch satu baris */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-xs sm:text-sm font-semibold text-ink">
          Hanya yang bisa nego
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={nego}
          aria-label="Hanya yang bisa nego"
          onClick={() => { const next = !nego; setNego(next); applyInstant({ nego: next }); }}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-opacity duration-150 cursor-pointer ${
            nego
              ? "bg-brand-600 border-brand-600"
              : "bg-line border-line"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
              nego ? "translate-x-5" : "translate-x-1"
            }`}
          />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile (< 768px): Bar pencarian ringkas + tombol buka Bottom Sheet Saring Barang */}
      <div className="md:hidden w-full flex items-center gap-2">
        <form onSubmit={handleMobileSearchSubmit} className="flex-1 min-w-0 relative">
          <i
            className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-muted text-xs pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari barang di Padang..."
            aria-label="Cari barang di Padang"
            className="w-full pl-8 pr-3 py-2.5 rounded-[12px] border border-line bg-surface text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </form>

        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-sm font-semibold text-ink hover:opacity-90 active:scale-[0.98] transition-[transform,opacity] duration-150 shrink-0 cursor-pointer"
        >
          <i className="bi bi-sliders text-brand-700 text-sm" aria-hidden="true" />
          <span>Saring</span>
          {activeSheetFilterCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-brand-600 text-white text-[10px] font-bold tabular-nums">
              {activeSheetFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Desktop (>= 768px): Sidebar Saringan Kiri */}
      <aside className="hidden md:block w-72 shrink-0 self-start sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto no-scrollbar bg-surface border border-line rounded-[20px] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <i className="bi bi-sliders text-brand-700" aria-hidden="true" />
            <span>Saring Barang</span>
          </h2>
          <button
            type="button"
            onClick={handleResetAllAndNavigate}
            className="text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
          >
            Reset
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters(false);
          }}
          className="space-y-3.5"
        >
          <div>
            <label
              htmlFor="desktop-filter-q"
              className="block text-[11px] font-bold uppercase tracking-wider text-muted mb-1"
            >
              Kata Kunci
            </label>
            <input
              id="desktop-filter-q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari judul atau deskripsi..."
              className="w-full px-3 py-2 rounded-[12px] border border-line bg-page text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {chipControls}

          <p className="text-[11px] text-muted tabular-nums" aria-live="polite">
            {isPending || counting
              ? "Memperbarui hasil..."
              : `${liveCount.toLocaleString("id-ID")} barang cocok, filter langsung berlaku`}
          </p>
        </form>
      </aside>

      {/* Bottom Sheet (Mobile < 768px) / Modal Tengah (Desktop >= 768px) */}
      {mounted &&
        sheetOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-sheet-title"
            className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          >
            {/* Overlay gelap blur tipis */}
            <div
              onClick={() => setSheetOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 bg-black/55 backdrop-blur-[3px] animate-modal-overlay"
            />

            {/* Kontainer Bottom Sheet (max 90% layar di mobile, modal tengah di desktop) */}
            <div className="relative z-10 w-full md:max-w-lg max-h-[90dvh] rounded-t-[24px] md:rounded-[24px] bg-surface border-t md:border border-line shadow-2xl flex flex-col overflow-hidden animate-sheet-up md:animate-modal-card">
              {/* Drag Handle + Header Sheet */}
              <div
                onTouchStart={handleSheetTouchStart}
                onTouchEnd={handleSheetTouchEnd}
                className="shrink-0 px-4 pt-2 pb-2.5 border-b border-line"
              >
                <div
                  aria-hidden="true"
                  className="md:hidden w-10 h-1 rounded-full bg-line mx-auto mb-2"
                />
                <div className="flex items-center justify-between gap-2">
                  <h2
                    id="filter-sheet-title"
                    className="font-display text-base font-bold text-ink flex items-center gap-2"
                  >
                    <i
                      className="bi bi-sliders text-brand-700 text-sm"
                      aria-hidden="true"
                    />
                    <span>Saring Barang</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    aria-label="Tutup saringan"
                    className="w-10 h-10 rounded-full border border-line bg-page text-muted hover:text-ink inline-flex items-center justify-center transition-opacity duration-150 cursor-pointer"
                  >
                    <i className="bi bi-x-lg text-xs" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Isi Saringan Padat (muat 1 layar 844px tanpa scroll internal) */}
              <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-2.5">
                {chipControls}
              </div>

              {/* Tombol Aksi Sticky di Bawah Sheet */}
              <div className="shrink-0 border-t border-line bg-surface px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="px-4 py-2.5 rounded-[12px] border border-line bg-page text-sm font-semibold text-ink hover:opacity-85 active:scale-[0.98] transition-[transform,opacity] duration-150 cursor-pointer"
                >
                  Reset
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => applyFilters(true)}
                  className="flex-1 py-2.5 px-4 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white text-sm font-semibold tabular-nums transition-[transform,opacity] duration-150 cursor-pointer"
                >
                  {sheetButtonLabel}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
