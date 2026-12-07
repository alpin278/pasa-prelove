"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatTanggalId } from "@/lib/constants";
import type { FeedbackCategory, FeedbackItem, FeedbackStatus } from "@/lib/types";
import {
  adminDeleteFeedbackAction,
  adminSetFeedbackStatusAction,
} from "@/app/actions/feedback";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  saran: "Saran Fitur",
  bug: "Lapor Bug",
  pertanyaan: "Pertanyaan",
  lainnya: "Lainnya",
};

function FeedbackStatusBadge({ status }: { status: FeedbackStatus }) {
  const style =
    status === "baru"
      ? "bg-pastel-orange text-ink"
      : status === "dibaca"
      ? "bg-pastel-blue text-ink"
      : "bg-pastel-green text-ink";
  const label =
    status === "baru" ? "Baru" : status === "dibaca" ? "Dibaca" : "Selesai";

  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${style}`}>
      {label}
    </span>
  );
}

function FeedbackActions({
  item,
  mobileLayout = false,
}: {
  item: FeedbackItem;
  mobileLayout?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleStatus(nextStatus: FeedbackStatus) {
    setError(null);
    startTransition(async () => {
      const res = await adminSetFeedbackStatusAction(item.id, nextStatus);
      if (!res.ok) {
        setError(res.error ?? "Gagal memperbarui status.");
        return;
      }
      router.refresh();
    });
  }

  function confirmDelete() {
    setError(null);
    startTransition(async () => {
      const res = await adminDeleteFeedbackAction(item.id);
      setDeleteOpen(false);
      if (!res.ok) {
        setError(res.error ?? "Gagal menghapus masukan.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-1">
      <div
        className={
          mobileLayout
            ? "flex flex-wrap items-center gap-2"
            : "flex flex-wrap items-center gap-1.5"
        }
      >
        {item.status === "baru" && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleStatus("dibaca")}
            className={`${
              mobileLayout ? "flex-1 min-h-[38px] py-2 px-3" : "px-2.5 py-1"
            } rounded-[8px] bg-pastel-blue text-ink text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
          >
            Tandai Dibaca
          </button>
        )}

        {item.status !== "selesai" && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => handleStatus("selesai")}
            className={`${
              mobileLayout ? "flex-1 min-h-[38px] py-2 px-3" : "px-2.5 py-1"
            } rounded-[8px] bg-brand-600 text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
          >
            Selesai
          </button>
        )}

        <button
          type="button"
          disabled={isPending}
          onClick={() => setDeleteOpen(true)}
          className={`${
            mobileLayout ? "min-h-[38px] py-2 px-3" : "px-2.5 py-1"
          } rounded-[8px] border border-danger/40 text-danger text-xs font-semibold hover:opacity-80 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
        >
          Hapus
        </button>
      </div>
      {error && <p className="text-[11px] text-danger">{error}</p>}

      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        loading={isPending}
        variant="danger"
        title="Hapus Saran & Masukan?"
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        description={
          <p>
            Anda akan menghapus masukan dari{" "}
            <strong className="text-ink">&ldquo;{item.sender_name}&rdquo;</strong>.
            Tindakan ini tidak dapat dibatalkan.
          </p>
        }
      />
    </div>
  );
}

export function AdminFeedbackTable({
  feedbacks,
  tableMissing = false,
}: {
  feedbacks: FeedbackItem[];
  tableMissing?: boolean;
}) {
  if (tableMissing) {
    return (
      <div className="p-4 rounded-[14px] bg-pastel-orange/60 border border-line text-xs text-ink space-y-1">
        <p className="font-semibold">Tabel feedbacks belum dibuat di Supabase.</p>
        <p className="text-muted">
          Jalankan file migrasi{" "}
          <code className="px-1 py-0.5 rounded bg-surface border border-line">
            supabase/migrations/008_feedback_suggestions.sql
          </code>{" "}
          di SQL Editor Supabase agar fitur Saran &amp; Masukan aktif.
        </p>
      </div>
    );
  }

  if (feedbacks.length === 0) {
    return (
      <p className="text-sm text-muted py-4">
        Belum ada saran atau masukan masuk saat ini.
      </p>
    );
  }

  return (
    <>
      {/* Mobile (< 768px): Kartu bertumpuk */}
      <div className="md:hidden space-y-3">
        {feedbacks.map((item) => (
          <article
            key={item.id}
            className="rounded-[14px] border border-line bg-page p-3.5 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-ink break-words">
                  {item.sender_name}
                </p>
                <p className="text-xs text-muted mt-0.5 break-words">
                  {formatTanggalId(item.created_at)}
                  {item.contact ? ` • ${item.contact}` : ""}
                </p>
              </div>
              <FeedbackStatusBadge status={item.status} />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-pastel-teal text-[11px] font-semibold text-brand-700">
                {CATEGORY_LABELS[item.category] ?? item.category}
              </span>
            </div>

            <p className="text-xs text-ink leading-relaxed break-words whitespace-pre-line">
              {item.message}
            </p>

            <div className="pt-1">
              <FeedbackActions item={item} mobileLayout />
            </div>
          </article>
        ))}
      </div>

      {/* Desktop (>= 768px): Tabel */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-line text-muted text-xs uppercase">
              <th className="py-2.5 pr-4">Tanggal</th>
              <th className="py-2.5 pr-4">Pengirim</th>
              <th className="py-2.5 pr-4">Jenis</th>
              <th className="py-2.5 pr-4">Pesan</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {feedbacks.map((item) => (
              <tr key={item.id}>
                <td className="py-3 pr-4 whitespace-nowrap text-xs text-muted">
                  {formatTanggalId(item.created_at)}
                </td>
                <td className="py-3 pr-4">
                  <div className="font-semibold text-ink">
                    {item.sender_name}
                  </div>
                  {item.contact && (
                    <div className="text-xs text-muted">{item.contact}</div>
                  )}
                </td>
                <td className="py-3 pr-4 whitespace-nowrap">
                  <span className="px-2 py-0.5 rounded-full bg-pastel-teal text-xs font-semibold text-brand-700">
                    {CATEGORY_LABELS[item.category] ?? item.category}
                  </span>
                </td>
                <td className="py-3 pr-4 max-w-md">
                  <p className="text-xs text-ink whitespace-pre-line break-words">
                    {item.message}
                  </p>
                </td>
                <td className="py-3 pr-4 whitespace-nowrap">
                  <FeedbackStatusBadge status={item.status} />
                </td>
                <td className="py-3 whitespace-nowrap">
                  <FeedbackActions item={item} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
