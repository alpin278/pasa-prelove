"use client";

import { triggerOpenSupportModal } from "@/components/SupportExperience";

export function SupportNavButton() {
  return (
    <button
      type="button"
      onClick={triggerOpenSupportModal}
      aria-label="Dukung Pasa Prelove"
      className="inline-flex items-center gap-1 md:gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5 md:px-3.5 md:py-2 rounded-full bg-accent-pink hover:opacity-95 active:scale-[0.98] text-white text-[11px] sm:text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 shadow-sm transition-[transform,opacity] duration-150 cursor-pointer"
    >
      <i className="bi bi-heart-fill text-[10px] sm:text-[11px] md:text-xs" aria-hidden="true" />
      <span>Dukung</span>
    </button>
  );
}
