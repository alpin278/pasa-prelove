"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteKosAction,
  setKosStatusAction,
  updateKosAvailabilityAction,
} from "@/app/actions/kos";
import type { KosStatus } from "@/lib/kos";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

interface OwnerKosActionsProps {
  kosId: string;
  slug: string;
  title: string;
  status: KosStatus;
  roomsAvailable: number | null;
  roomsTotal: number | null;
}

export function OwnerKosActions({
  kosId,
  slug,
  title,
  status,
  roomsAvailable,
  roomsTotal,
}: OwnerKosActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [availableCount, setAvailableCount] = useState<number | null>(
    roomsAvailable
  );

  const hasRoomsData = availableCount !== null;
  const maxRooms = roomsTotal ?? null;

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

  function handleStepAvailability(delta: number) {
    if (availableCount === null) return;
    const next = availableCount + delta;
    if (next < 0) return;
    if (maxRooms !== null && next > maxRooms) return;

    const previous = availableCount;
    setError(null);
    setAvailableCount(next);
    startTransition(async () => {
      const res = await updateKosAvailabilityAction(kosId, next);
      if (!res.ok) {
        setAvailableCount(previous);
        setError(res.error ?? "Gagal memperbarui sisa kamar.");
        return;
      }
      if (typeof res.roomsAvailable === "number") {
        setAvailableCount(res.roomsAvailable);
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
      {status !== "diturunkan" && hasRoomsData && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">
            Sisa kamar kosong
          </span>
          <div className="inline-flex items-center rounded-[10px] border border-line overflow-hidden">
            <button
              type="button"
              disabled={isPending || availableCount <= 0}
              onClick={() => handleStepAvailability(-1)}
              aria-label="Kurangi sisa kamar kosong"
              className="px-3 py-1.5 text-sm font-bold text-ink hover:bg-page disabled:opacity-40 cursor-pointer"
            >
              <i className="bi bi-dash" aria-hidden="true" />
            </button>
            <span className="px-3 py-1.5 text-sm font-bold text-brand-700 tabular-nums border-x border-line min-w-[3rem] text-center">
              {availableCount}
            </span>
            <button
              type="button"
              disabled={
                isPending || (maxRooms !== null && availableCount >= maxRooms)
              }
              onClick={() => handleStepAvailability(1)}
              aria-label="Tambah sisa kamar kosong"
              className="px-3 py-1.5 text-sm font-bold text-ink hover:bg-page disabled:opacity-40 cursor-pointer"
            >
              <i className="bi bi-plus" aria-hidden="true" />
            </button>
          </div>
          <span className="text-xs text-muted">
            {availableCount <= 0
              ? "Status Penuh"
              : maxRooms !== null
                ? `dari ${maxRooms} kamar`
                : "kamar tersedia"}
          </span>
        </div>
      )}

      {status !== "diturunkan" && !hasRoomsData && (
        <Link
          href={`/dashboard/kos/ubah/${kosId}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
        >
          <i className="bi bi-door-open" aria-hidden="true" />
          <span>Atur jumlah kamar</span>
        </Link>
      )}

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

        {!hasRoomsData && status === "tersedia" && (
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

        {!hasRoomsData && status === "penuh" && (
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
