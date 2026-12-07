"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/lib/types";
import { recordHabitSignal } from "@/lib/habitTracker";
import type { HomeFeedTab } from "@/lib/queries";

export function HomeMobileCategorySelect({
  categories,
  selectedSlug,
  selectedFeed = "rekomendasi",
}: {
  categories: Category[];
  selectedSlug: string;
  selectedFeed?: HomeFeedTab;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedCategory = categories.find((c) => c.slug === selectedSlug);
  const currentLabel = selectedCategory?.nama ?? "Semua Kategori";
  const currentIcon = selectedCategory?.ikon ?? "bi-grid";

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleSelect(slug: string) {
    setOpen(false);
    if (slug === selectedSlug) return;
    if (slug) {
      recordHabitSignal({ categorySlug: slug, weight: 2 });
    }
    const params = new URLSearchParams();
    if (slug) params.set("kategori", slug);
    if (selectedFeed && selectedFeed !== "rekomendasi") {
      params.set("feed", selectedFeed);
    }
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/?${qs}` : "/", { scroll: false });
    });
  }

  return (
    <div ref={containerRef} className="md:hidden mb-3 relative z-20">
      <button
        type="button"
        disabled={isPending}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Saring kategori barang"
        className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-sm font-medium text-ink flex items-center justify-between gap-2 hover:opacity-95 disabled:opacity-60 transition-opacity duration-150 cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <i
            className={`bi ${currentIcon} text-brand-700 text-sm shrink-0`}
            aria-hidden="true"
          />
          <span className="truncate">{currentLabel}</span>
        </span>
        <i
          className={`bi bi-chevron-down text-xs text-muted shrink-0 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Daftar kategori barang"
          className="absolute left-0 right-0 top-full mt-1.5 z-20 rounded-[14px] border border-line bg-surface-elevated shadow-lg py-1.5 max-h-72 overflow-y-auto animate-modal-card"
        >
          <li role="option" aria-selected={!selectedSlug}>
            <button
              type="button"
              onClick={() => handleSelect("")}
              className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-opacity duration-150 cursor-pointer ${
                !selectedSlug
                  ? "bg-pastel-teal text-brand-700 font-semibold"
                  : "text-ink hover:bg-page"
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <i className="bi bi-grid text-sm shrink-0" aria-hidden="true" />
                <span className="truncate">Semua Kategori</span>
              </span>
              {!selectedSlug && (
                <i
                  className="bi bi-check2 text-brand-700 text-base shrink-0"
                  aria-hidden="true"
                />
              )}
            </button>
          </li>

          {categories.map((cat) => {
            const isSelected = cat.slug === selectedSlug;
            return (
              <li key={cat.id} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => handleSelect(cat.slug)}
                  className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-opacity duration-150 cursor-pointer ${
                    isSelected
                      ? "bg-pastel-teal text-brand-700 font-semibold"
                      : "text-ink hover:bg-page"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <i
                      className={`bi ${cat.ikon} text-sm shrink-0`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{cat.nama}</span>
                  </span>
                  {isSelected && (
                    <i
                      className="bi bi-check2 text-brand-700 text-base shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
