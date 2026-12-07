import type { Metadata } from "next";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { RatingCodeForm } from "@/components/RatingCodeForm";

export const metadata: Metadata = {
  title: "Beri Rating Penjual",
};

export const dynamic = "force-dynamic";

export default async function RatingPage({
  searchParams,
}: {
  searchParams: Promise<{ kode?: string }>;
}) {
  const [{ user }, params] = await Promise.all([
    getCurrentUserAndProfile(),
    searchParams,
  ]);

  const initialCode = params.kode ?? "";
  const nextPath = initialCode
    ? `/rating?kode=${encodeURIComponent(initialCode)}`
    : "/rating";

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <div className="bg-surface border border-line rounded-[20px] p-6 sm:p-8 space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Beri Rating Penjual
          </h1>
          <p className="text-sm text-muted mt-1">
            Gunakan kode transaksi sekali pakai dari penjual setelah pembelian COD berhasil.
          </p>
        </div>

        <RatingCodeForm
          isLoggedIn={Boolean(user)}
          nextPath={nextPath}
          initialCode={initialCode}
        />
      </div>
    </div>
  );
}
