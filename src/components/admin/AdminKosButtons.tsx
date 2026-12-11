"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  adminDeleteKosAction,
  adminRestoreKosAction,
  adminTakedownKosAction,
} from "@/app/actions/kos";
import type { KosStatus } from "@/lib/kos";
import { Modal } from "@/components/ui/Modal";

export function AdminKosButtons({
  kosId,
  title,
  status,
  mobileLayout = false,
}: {
  kosId: string;
  title: string;
  status: KosStatus;
  mobileLayout?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [deleteReason, setDeleteReason] = useState("");

  function handleTakedownSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await adminTakedownKosAction(kosId, reason);
      if (!res.ok) {
        setError(res.error ?? "Gagal menurunkan kos.");
        return;
      }
      setModalOpen(false);
      setReason("");
      router.refresh();
    });
  }

  function handleDeleteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await adminDeleteKosAction(kosId, deleteReason);
      if (!res.ok) {
        setError(res.error ?? "Gagal menghapus kos.");
        return;
      }
      setDeleteModalOpen(false);
      setDeleteReason("");
      router.refresh();
    });
  }

  function handleRestore() {
    setError(null);
    startTransition(async () => {
      const res = await adminRestoreKosAction(kosId);
      if (!res.ok) {
        setError(res.error ?? "Gagal memulihkan kos.");
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-1">
      <div
        className={
          mobileLayout
            ? "grid grid-cols-1 gap-2"
            : "flex flex-wrap items-center gap-1.5"
        }
      >
        {status !== "diturunkan" ? (
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setError(null);
              setModalOpen(true);
            }}
            className={`${
              mobileLayout ? "min-h-[40px] py-2 px-3" : "px-2.5 py-1"
            } rounded-[8px] bg-pastel-orange text-ink text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
          >
            Turunkan
          </button>
        ) : (
          <button
            type="button"
            disabled={isPending}
            onClick={handleRestore}
            className={`${
              mobileLayout ? "min-h-[40px] py-2 px-3" : "px-2.5 py-1"
            } rounded-[8px] bg-pastel-green text-ink text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
          >
            {isPending ? "Memulihkan..." : "Pulihkan"}
          </button>
        )}
        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            setError(null);
            setDeleteModalOpen(true);
          }}
          className={`${
            mobileLayout ? "min-h-[40px] py-2 px-3" : "px-2.5 py-1"
          } rounded-[8px] border border-danger/40 bg-danger/10 text-danger text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
        >
          Hapus
        </button>
      </div>

      {error && !modalOpen && !deleteModalOpen && (
        <p className="text-[11px] text-danger">{error}</p>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Turunkan Info Kos"
      >
        <form onSubmit={handleTakedownSubmit} className="space-y-4">
          <p className="text-xs text-muted">
            Info kos <strong className="text-ink">&ldquo;{title}&rdquo;</strong>{" "}
            akan disembunyikan dari halaman publik dan tercatat di log admin.
          </p>

          {error && (
            <div className="p-2.5 rounded-[10px] bg-danger/10 border border-danger/30 text-danger text-xs">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor={`takedown-reason-${kosId}`}
              className="block text-xs font-semibold text-ink mb-1"
            >
              Alasan Penurunan *
            </label>
            <textarea
              id={`takedown-reason-${kosId}`}
              required
              minLength={3}
              maxLength={500}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Foto tidak sesuai lokasi, duplikat, atau melanggar ketentuan..."
              className="w-full px-3 py-2 rounded-[12px] bg-page border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-[10px] border border-line text-xs font-semibold text-ink cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 rounded-[10px] bg-danger text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Memproses..." : "Ya, Turunkan"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Hapus Permanen Info Kos"
      >
        <form onSubmit={handleDeleteSubmit} className="space-y-4">
          <p className="text-xs text-muted">
            Info kos <strong className="text-ink">&ldquo;{title}&rdquo;</strong>{" "}
            akan dihapus permanen beserta fotonya dan tidak bisa dipulihkan.
            Penghapusan tercatat di log admin. Untuk menyembunyikan sementara,
            gunakan Turunkan.
          </p>

          {error && (
            <div className="p-2.5 rounded-[10px] bg-danger/10 border border-danger/30 text-danger text-xs">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor={`delete-reason-${kosId}`}
              className="block text-xs font-semibold text-ink mb-1"
            >
              Alasan Penghapusan *
            </label>
            <textarea
              id={`delete-reason-${kosId}`}
              required
              minLength={3}
              maxLength={500}
              rows={3}
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Contoh: Kos fiktif, penipuan, atau duplikat permanen..."
              className="w-full px-3 py-2 rounded-[12px] bg-page border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteModalOpen(false)}
              className="px-4 py-2 rounded-[10px] border border-line text-xs font-semibold text-ink cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 rounded-[10px] bg-danger text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Menghapus..." : "Ya, Hapus Permanen"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
