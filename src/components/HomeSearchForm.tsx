"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/lib/types";
import { recordHabitSignal } from "@/lib/habitTracker";
import { CustomSelect } from "@/components/ui/CustomSelect";

export function HomeSearchForm({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState("");
  const [kategori, setKategori] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim() || kategori) {
      recordHabitSignal({
        keyword: q.trim() || undefined,
        categorySlug: kategori || undefined,
        weight: 3,
      });
    }
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (kategori) params.set("kategori", kategori);
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/jelajah?${qs}` : "/jelajah");
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface rounded-[14px] md:rounded-[16px] p-1.5 md:p-2 flex flex-row items-center gap-1.5 md:gap-2 max-w-3xl text-ink"
    >
      <div className="flex-1 flex items-center gap-2 px-2.5 md:px-3 min-w-0">
        <i className="bi bi-search text-muted shrink-0" aria-hidden="true" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari barang preloved di Padang..."
          aria-label="Kata kunci pencarian"
          className="w-full py-2 text-sm bg-transparent focus:outline-none min-w-0"
        />
      </div>

      {/* Dropdown kategori hanya di hero desktop; di mobile pindah ke section barang */}
      <CustomSelect
        value={kategori}
        onChange={setKategori}
        ariaLabel="Pilih kategori"
        className="hidden md:block w-52 shrink-0"
        options={[
          { value: "", label: "Semua Kategori", icon: "bi-grid" },
          ...categories.map((cat) => ({
            value: cat.slug,
            label: cat.nama,
            icon: cat.ikon,
          })),
        ]}
      />

      <button
        type="submit"
        disabled={isPending}
        className="px-3.5 md:px-5 py-2 md:py-2.5 rounded-[10px] md:rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 transition-[transform,opacity] duration-150 cursor-pointer"
      >
        {isPending ? "Mencari..." : "Cari Barang"}
      </button>
    </form>
  );
}
