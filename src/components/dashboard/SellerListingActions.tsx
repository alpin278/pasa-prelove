"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deleteListingAction,
  markListingSoldAction,
  renewListingAction,
} from "@/app/actions/listings";
import type { ListingStatus } from "@/lib/constants";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

interface SellerListingActionsProps {
  listingId: string;
  slug: string;
  judul: string;
  effectiveStatus: ListingStatus;
  remainingDays: number;
  transactionCode?: string | null;
  transactionCodeUsed?: boolean;
}

export function SellerListingActions({
  listingId,
  slug,
  judul,
  effectiveStatus,
  remainingDays,
  transactionCode,
  transactionCodeUsed = false,
}: SellerListingActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [generatedCode, setGeneratedCode] = useState<string | null>(
    transactionCode ?? null
  );
  const [copiedType, setCopiedType] = useState<"code" | "wa" | null>(null);
  const [activeModal, setActiveModal] = useState<"sold" | "delete" | null>(
    null
  );

  function confirmMarkSold() {
    setError(null);
    startTransition(async () => {
      const res = await markListingSoldAction(listingId);
      setActiveModal(null);
      if (!res.ok) {
        setError(res.error ?? "Gagal menandai terjual.");
        return;
      }
      if (res.transactionCode) {
        setGeneratedCode(res.transactionCode);
      }
      router.refresh();
    });
  }

  function handleRenew() {
    setError(null);
    startTransition(async () => {
      const res = await renewListingAction(listingId);
      if (!res.ok) setError(res.error ?? "Gagal memperbarui masa tayang.");
      router.refresh();
    });
  }

  function confirmDelete() {
    setError(null);
    startTransition(async () => {
      const res = await deleteListingAction(listingId);
      setActiveModal(null);
      if (!res.ok) {
        setError(res.error ?? "Gagal menghapus listing.");
        return;
      }
      router.refresh();
    });
  }

  async function copyCodeOnly(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedType("code");
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Abaikan bila clipboard ditolak
    }
  }

  async function copyWaTemplate(code: string) {
    try {
      const ratingUrl = `${window.location.origin}/rating?kode=${encodeURIComponent(
        code
      )}`;
      const msg = `Terima kasih sudah membeli "${judul}" di Pasa Prelove! Silakan beri rating penjual memakai kode transaksi: ${code}\n\nBuka tautan berikut: ${ratingUrl}`;
      await navigator.clipboard.writeText(msg);
      setCopiedType("wa");
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Abaikan bila clipboard ditolak
    }
  }

  const activeCode = generatedCode ?? transactionCode ?? null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {(effectiveStatus === "aktif" || effectiveStatus === "terjual") && (
          <Link
            href={`/barang/${slug}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] border border-line text-xs font-medium text-ink hover:opacity-80 transition-opacity duration-150"
          >
            <i className="bi bi-eye" aria-hidden="true" />
            <span>Lihat</span>
          </Link>
        )}

        {effectiveStatus !== "diturunkan" && (
          <Link
            href={`/dashboard/ubah/${listingId}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] border border-line text-xs font-medium text-ink hover:opacity-80 transition-opacity duration-150"
          >
            <i className="bi bi-pencil" aria-hidden="true" />
            <span>Ubah</span>
          </Link>
        )}

        {effectiveStatus === "aktif" && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => setActiveModal("sold")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-pastel-green text-xs font-semibold text-ink hover:opacity-90 disabled:opacity-50 transition-opacity duration-150 cursor-pointer"
          >
            <i className="bi bi-check-circle" aria-hidden="true" />
            <span>Tandai Terjual</span>
          </button>
        )}

        {(effectiveStatus === "kedaluwarsa" ||
          (effectiveStatus === "aktif" && remainingDays <= 3)) && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleRenew}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-brand-600 text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity duration-150 cursor-pointer"
          >
            <i className="bi bi-arrow-clockwise" aria-hidden="true" />
            <span>Perbarui 30 Hari</span>
          </button>
        )}

        <button
          type="button"
          disabled={isPending}
          onClick={() => setActiveModal("delete")}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] border border-danger/40 text-danger text-xs font-medium hover:opacity-80 disabled:opacity-50 transition-opacity duration-150 cursor-pointer"
        >
          <i className="bi bi-trash" aria-hidden="true" />
          <span>Hapus</span>
        </button>
      </div>

      {/* Kotak Kode Transaksi untuk dikirim ke pembeli via WhatsApp */}
      {activeCode && (
        <div className="p-3 rounded-[12px] bg-pastel-teal/60 border border-brand-400/50 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink">
                Kode Transaksi Pembeli:
              </span>
              <code className="px-2 py-0.5 rounded bg-surface border border-line font-mono text-sm font-bold text-brand-700 tracking-wider">
                {activeCode}
              </code>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  transactionCodeUsed
                    ? "bg-pastel-green text-ink"
                    : "bg-pastel-orange text-ink"
                }`}
              >
                {transactionCodeUsed ? "Sudah dirating" : "Belum dipakai"}
              </span>
            </div>

            {!transactionCodeUsed && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyCodeOnly(activeCode)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-surface border border-line text-xs font-medium text-ink hover:opacity-85 transition-opacity duration-150 cursor-pointer"
                >
                  <i className="bi bi-clipboard" aria-hidden="true" />
                  <span>
                    {copiedType === "code" ? "Tersalin!" : "Salin Kode"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => copyWaTemplate(activeCode)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-whatsapp text-white text-xs font-semibold hover:opacity-95 transition-opacity duration-150 cursor-pointer"
                >
                  <i className="bi bi-whatsapp" aria-hidden="true" />
                  <span>
                    {copiedType === "wa"
                      ? "Pesan WA Tersalin!"
                      : "Salin Pesan WA ke Pembeli"}
                  </span>
                </button>
              </div>
            )}
          </div>
          {!transactionCodeUsed && (
            <p className="text-[11px] text-muted">
              Kirim kode ini kepada pembeli di WhatsApp agar pembeli dapat memberi rating ulasan di Pasa Prelove.
            </p>
          )}
        </div>
      )}

      {error && <p className="text-xs text-danger">{error}</p>}

      {/* Modal Konfirmasi Tandai Terjual */}
      <ConfirmModal
        open={activeModal === "sold"}
        onClose={() => setActiveModal(null)}
        onConfirm={confirmMarkSold}
        loading={isPending}
        variant="primary"
        title="Tandai Barang Terjual?"
        confirmLabel="Ya, Tandai Terjual"
        cancelLabel="Batal"
        description={
          <p>
            Barang <strong className="text-ink">&ldquo;{judul}&rdquo;</strong>{" "}
            akan dipindahkan ke status terjual dan sistem akan membuat satu kode
            transaksi unik untuk dikirim ke pembeli via WhatsApp.
          </p>
        }
      />

      {/* Modal Bahaya Hapus Barang */}
      <ConfirmModal
        open={activeModal === "delete"}
        onClose={() => setActiveModal(null)}
        onConfirm={confirmDelete}
        loading={isPending}
        variant="danger"
        title="Hapus Barang Permanen?"
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        description={
          <p>
            Anda akan menghapus barang{" "}
            <strong className="text-ink">&ldquo;{judul}&rdquo;</strong> beserta
            seluruh fotonya secara permanen. Tindakan ini tidak dapat dibatalkan.
          </p>
        }
      />
    </div>
  );
}
