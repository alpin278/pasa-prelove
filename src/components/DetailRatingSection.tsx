"use client";

import Link from "next/link";
import { useClientAuth } from "@/lib/useClientAuth";
import { RatingCodeForm } from "@/components/RatingCodeForm";

export function DetailRatingSection({
  sellerId,
  nextPath,
  variant = "listing",
}: {
  sellerId: string;
  nextPath: string;
  variant?: "listing" | "seller";
}) {
  const { isLoggedIn, userId } = useClientAuth();
  const isOwner = Boolean(userId && userId === sellerId);

  if (variant === "listing") {
    if (isOwner) return null;
    return (
      <div className="bg-surface border border-line rounded-[20px] p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-ink">
          Membeli barang ini? Beri rating penjual
        </h2>
        <RatingCodeForm isLoggedIn={isLoggedIn} nextPath={nextPath} />
      </div>
    );
  }

  return (
    <section className="lg:col-span-5 bg-surface border border-line rounded-[20px] p-6 space-y-3">
      <h2 className="font-display text-lg font-bold text-ink">
        Beri Rating Transaksi
      </h2>
      {isOwner ? (
        <p className="text-sm text-muted">
          Ini adalah profil Anda sendiri. Penjual tidak dapat memberi rating untuk dirinya sendiri. Bagikan kode transaksi dari{" "}
          <Link
            href="/dashboard"
            className="text-brand-700 font-semibold hover:underline"
          >
            Dashboard Penjual
          </Link>{" "}
          kepada pembeli Anda.
        </p>
      ) : (
        <RatingCodeForm isLoggedIn={isLoggedIn} nextPath={nextPath} />
      )}
    </section>
  );
}
