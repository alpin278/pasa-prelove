"use client";

import { useState } from "react";
import { recordHabitSignal } from "@/lib/habitTracker";

interface WhatsappButtonProps {
  listingId: string;
  disabled?: boolean;
  categorySlug?: string | null;
  kecamatan?: string | null;
  judul?: string | null;
}

export function WhatsappButton({
  listingId,
  disabled,
  categorySlug,
  kecamatan,
  judul,
}: WhatsappButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (disabled || loading) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/wa-click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          listingUrl: window.location.href,
        }),
      });

      const payload = (await res.json()) as { url?: string; error?: string };

      if (!res.ok || !payload.url) {
        setError(payload.error ?? "Gagal membuka tautan WhatsApp.");
        return;
      }

      recordHabitSignal({
        categorySlug,
        kecamatan,
        keyword: judul,
        weight: 5,
      });

      window.open(payload.url, "_blank", "noopener,noreferrer");
    } catch {
      setError("Gagal terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || loading}
        className="w-full py-3 px-4 rounded-[12px] bg-whatsapp hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-2 transition-[transform,opacity] duration-150 cursor-pointer"
      >
        <i className="bi bi-whatsapp text-lg" aria-hidden="true" />
        <span>
          {loading ? "Membuka WhatsApp..." : "Hubungi Penjual via WhatsApp"}
        </span>
      </button>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
