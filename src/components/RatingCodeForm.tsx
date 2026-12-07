"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { submitRatingAction } from "@/app/actions/ratings";

interface RatingCodeFormProps {
  isLoggedIn: boolean;
  nextPath: string;
  initialCode?: string;
}

export function RatingCodeForm({
  isLoggedIn,
  nextPath,
  initialCode = "",
}: RatingCodeFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [score, setScore] = useState(5);
  const [komentar, setKomentar] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successSellerId, setSuccessSellerId] = useState<string | null>(null);

  if (!isLoggedIn) {
    return (
      <div className="rounded-[16px] bg-pastel-teal/60 border border-line p-4 space-y-3">
        <p className="text-sm font-semibold text-ink">
          Punya kode transaksi dari penjual?
        </p>
        <p className="text-xs text-muted">
          Pembeli wajib masuk ke akun terlebih dahulu untuk menukarkan kode transaksi dan memberi rating penjual.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/masuk?next=${encodeURIComponent(nextPath)}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] bg-brand-600 text-white text-xs font-semibold hover:opacity-95 transition-opacity duration-150"
          >
            <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
            <span>Masuk untuk Merating</span>
          </Link>
          <Link
            href="/daftar"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-line bg-surface text-ink text-xs font-semibold hover:opacity-90 transition-opacity duration-150"
          >
            <span>Daftar Akun</span>
          </Link>
        </div>
      </div>
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessSellerId(null);

    startTransition(async () => {
      const res = await submitRatingAction({
        code,
        score,
        komentar,
      });

      if (!res.ok) {
        setError(res.error ?? "Gagal mengirim rating.");
        return;
      }

      setCode("");
      setKomentar("");
      setSuccessSellerId(res.sellerId ?? "");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 rounded-[12px] bg-danger/10 border border-danger/30 text-danger text-sm">
          {error}
        </div>
      )}

      {successSellerId !== null && (
        <div className="p-3.5 rounded-[12px] bg-pastel-green border border-accent-green/40 text-ink text-sm space-y-1.5">
          <p className="font-semibold">
            Terima kasih! Rating dan ulasan Anda berhasil disimpan.
          </p>
          {successSellerId && (
            <Link
              href={`/penjual/${successSellerId}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
            >
              <span>Lihat profil penjual</span>
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}

      <div>
        <label
          htmlFor="rating-code"
          className="block text-sm font-semibold text-ink mb-1"
        >
          Kode Transaksi
        </label>
        <input
          id="rating-code"
          type="text"
          required
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Contoh: PP-8K4M2X"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-page text-ink font-mono tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <p className="text-xs text-muted mt-1">
          Masukkan kode unik yang diberikan penjual setelah transaksi COD selesai.
        </p>
      </div>

      <div>
        <span className="block text-sm font-semibold text-ink mb-1.5">
          Skor Bintang ({score}/5)
        </span>
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setScore(star)}
              aria-label={`Beri ${star} bintang`}
              className="p-1.5 rounded-[10px] hover:scale-110 transition-transform duration-150 cursor-pointer"
            >
              <i
                className={`bi ${
                  star <= score
                    ? "bi-star-fill text-warning"
                    : "bi-star text-muted"
                } text-2xl`}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="rating-komentar"
          className="block text-sm font-semibold text-ink mb-1"
        >
          Komentar Ulasan (Opsional)
        </label>
        <textarea
          id="rating-komentar"
          rows={3}
          maxLength={500}
          value={komentar}
          onChange={(e) => setKomentar(e.target.value)}
          placeholder="Ceritakan pengalaman transaksi COD Anda dengan penjual ini..."
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-page text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="px-5 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white text-sm font-semibold transition-[transform,opacity] duration-150 cursor-pointer"
      >
        {isPending ? "Memverifikasi Kode..." : "Kirim Rating Penjual"}
      </button>
    </form>
  );
}
