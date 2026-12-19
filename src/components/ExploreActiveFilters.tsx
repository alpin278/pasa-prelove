"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah, getMobileCategoryLabel } from "@/lib/constants";
import type { Category } from "@/lib/types";
import type { ExploreFilterValues } from "@/components/ExploreFilterForm";
import { usePreserveScrollOnChange } from "@/components/usePreserveScroll";

interface ExploreActiveFiltersProps {
  categories: Category[];
  filters: ExploreFilterValues;
}

interface ActiveChip {
  key: string;
  label: string;
  removeKeys: Array<keyof ExploreFilterValues>;
}

const KONDISI_DISPLAY: Record<string, string> = {
  "Bekas Ada Minus": "Bekas Layak",
};

const URUTAN_DISPLAY: Record<string, string> = {
  termurah: "Harga Termurah",
  termahal: "Harga Termahal",
};

export function ExploreActiveFilters({
  categories,
  filters,
}: ExploreActiveFiltersProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const captureScroll = usePreserveScrollOnChange(JSON.stringify(filters));

  const chips: ActiveChip[] = [];

  if (filters.q?.trim()) {
    chips.push({
      key: "q",
      label: `Cari: "${filters.q.trim()}"`,
      removeKeys: ["q"],
    });
  }

  if (filters.kategori) {
    const matched = categories.find((c) => c.slug === filters.kategori);
    const catLabel = matched
      ? getMobileCategoryLabel(matched.slug, matched.nama)
      : filters.kategori;
    chips.push({
      key: "kategori",
      label: catLabel,
      removeKeys: ["kategori"],
    });
  }

  if (filters.minHarga || filters.maxHarga) {
    const minNum = filters.minHarga ? Number(filters.minHarga) : null;
    const maxNum = filters.maxHarga ? Number(filters.maxHarga) : null;
    let priceLabel = "Harga";
    if (minNum && maxNum) {
      priceLabel = `${formatRupiah(minNum)} – ${formatRupiah(maxNum)}`;
    } else if (minNum) {
      priceLabel = `≥ ${formatRupiah(minNum)}`;
    } else if (maxNum) {
      priceLabel = `≤ ${formatRupiah(maxNum)}`;
    }
    chips.push({
      key: "harga",
      label: priceLabel,
      removeKeys: ["minHarga", "maxHarga"],
    });
  }

  if (filters.kondisi) {
    chips.push({
      key: "kondisi",
      label: KONDISI_DISPLAY[filters.kondisi] ?? filters.kondisi,
      removeKeys: ["kondisi"],
    });
  }

  if (filters.kecamatan) {
    chips.push({
      key: "kecamatan",
      label: filters.kecamatan,
      // Menghapus kecamatan ikut menghapus kelurahan di bawahnya
      removeKeys: ["kecamatan", "kelurahan"],
    });
  }

  if (filters.kelurahan) {
    chips.push({
      key: "kelurahan",
      label: filters.kelurahan,
      removeKeys: ["kelurahan"],
    });
  }

  if (filters.nego === "1") {
    chips.push({
      key: "nego",
      label: "Bisa Nego",
      removeKeys: ["nego"],
    });
  }

  if (filters.urutan && filters.urutan !== "terbaru") {
    chips.push({
      key: "urutan",
      label: URUTAN_DISPLAY[filters.urutan] ?? filters.urutan,
      removeKeys: ["urutan"],
    });
  }

  if (chips.length === 0) return null;

  function removeFilterKeys(keysToRemove: Array<keyof ExploreFilterValues>) {
    const params = new URLSearchParams();
    const entries: Array<[keyof ExploreFilterValues, string | undefined]> = [
      ["q", filters.q],
      ["kategori", filters.kategori],
      ["minHarga", filters.minHarga],
      ["maxHarga", filters.maxHarga],
      ["kondisi", filters.kondisi],
      ["kecamatan", filters.kecamatan],
      ["kelurahan", filters.kelurahan],
      ["nego", filters.nego],
      ["urutan", filters.urutan],
    ];

    for (const [k, v] of entries) {
      if (!v || keysToRemove.includes(k)) continue;
      if (k === "urutan" && v === "terbaru") continue;
      params.set(k, v);
    }

    const qs = params.toString();
    captureScroll();
    startTransition(() => {
      router.push(qs ? `/jelajah?${qs}` : "/jelajah", { scroll: false });
    });
  }

  function handleClearAll() {
    captureScroll();
    startTransition(() => {
      router.push("/jelajah", { scroll: false });
    });
  }

  return (
    <div
      aria-label="Filter aktif"
      className="flex flex-wrap items-center gap-1.5"
    >
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full bg-pastel-teal border border-brand-300/60 text-brand-700 text-xs font-semibold"
        >
          <span className="max-w-[180px] truncate">{chip.label}</span>
          <button
            type="button"
            disabled={isPending}
            onClick={() => removeFilterKeys(chip.removeKeys)}
            aria-label={`Hapus filter ${chip.label}`}
            className="w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-brand-600 hover:text-white disabled:opacity-50 transition-opacity duration-150 cursor-pointer"
          >
            <i className="bi bi-x text-sm leading-none" aria-hidden="true" />
          </button>
        </span>
      ))}

      <button
        type="button"
        disabled={isPending}
        onClick={handleClearAll}
        className="px-2 py-1 text-xs font-semibold text-muted hover:text-danger disabled:opacity-50 transition-opacity duration-150 cursor-pointer"
      >
        Hapus semua
      </button>
    </div>
  );
}
