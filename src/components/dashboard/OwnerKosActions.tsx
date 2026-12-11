"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteKosAction, setKosStatusAction } from "@/app/actions/kos";
import type { KosStatus } from "@/lib/kos";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

interface OwnerKosActionsProps {
  kosId: string;
  slug: string;
  title: string;
  status: KosStatus;
}

export function OwnerKosActions({
  kosId,
  slug,
  title,
  status,
}: OwnerKosActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  function handleToggleStatus(nextStatus: "tersedia" | "penuh") {
    setError(null);
    startTransition(async () => {
      const res = await setKosStatusAction(kosId, nextStatus);
      if (!res.ok) {
        setError(res.error ?? "Gagal mengubah status kos.");
      }
      router.refresh();
    });
  }

  function confirmDelete() {
    setError(null);
    startTransition(async () => {
      const res = await deleteKosAction(kosId);
      setDeleteOpen(false);
      if (!res.ok) {
        setError(res.error ?? "Gagal menghapus kos.");
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-2 pt-1">
      <div className="flex flex-wrap items-center gap-2">
        {status !== "diturunkan" && (
          <Link
            href={`/kos/${slug}`}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] border border-line text-xs font-semibold text-ink hover:border-brand-500"
          >
            <i className="bi bi-eye" aria-hidden="true" />
            <span>Lihat</span>
          </Link>
        )}

        {status !== "diturunkan" && (
          <Link
            href={`/dashboard/kos/ubah/${kosId}`}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] border border-line text-xs font-semibold text-ink hover:border-brand-500"
          >
            <i className="bi bi-pencil" aria-hidden="true" />
            <span>Ubah</span>
          </Link>
        )}

        {status === "tersedia" && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleToggleStatus("penuh")}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] bg-pastel-orange text-ink text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <i className="bi bi-door-closed" aria-hidden="true" />
            <span>Tandai Penuh</span>
          </button>
        )}

        {status === "penuh" && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleToggleStatus("tersedia")}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] bg-pastel-green text-ink text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <i className="bi bi-check-circle" aria-hidden="true" />
            <span>Tandai Tersedia</span>
          </button>
        )}

        <button
          type="button"
          disabled={isPending}
          onClick={() => setDeleteOpen(true)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] border border-danger/40 text-danger text-xs font-semibold hover:opacity-80 disabled:opacity-50 cursor-pointer"
        >
          <i className="bi bi-trash" aria-hidden="true" />
          <span>Hapus</span>
        </button>
      </div>

      {error && <p className="text-xs text-danger">{error}</p>}

      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        loading={isPending}
        variant="danger"
        title="Hapus Info Kos?"
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        description={
          <p>
            Info kos <strong className="text-ink">&ldquo;{title}&rdquo;</strong>{" "}
            beserta fotonya akan dihapus permanen. Tindakan ini tidak dapat
            dibatalkan.
          </p>
        }
      />
    </div>
  );
}
