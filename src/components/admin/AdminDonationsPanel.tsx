"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah, formatTanggalId } from "@/lib/constants";
import type { Donation } from "@/lib/types";
import {
  adminBulkImportDonationsAction,
  adminDeleteDonationAction,
  adminQuickAddDonationAction,
  adminSetDonationStatusAction,
} from "@/app/actions/donations";
import { CurrencyInput } from "@/components/CurrencyInput";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { CustomSelect } from "@/components/ui/CustomSelect";

function PendingDonationActions({
  donation,
  mobileLayout = false,
}: {
  donation: Donation;
  mobileLayout?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleStatus(nextStatus: "verified" | "rejected") {
    setError(null);
    startTransition(async () => {
      const res = await adminSetDonationStatusAction(donation.id, nextStatus);
      if (!res.ok) {
        setError(res.error ?? "Gagal mengubah status donasi.");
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
            ? "grid grid-cols-2 gap-2"
            : "flex flex-wrap items-center gap-1.5"
        }
      >
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleStatus("verified")}
          className={`${
            mobileLayout ? "min-h-[40px] py-2 px-3" : "px-3 py-1.5"
          } rounded-[8px] bg-brand-600 text-white text-xs font-semibold hover:opacity-95 active:scale-[0.99] disabled:opacity-50 transition-[transform,opacity] duration-150 cursor-pointer`}
        >
          Verifikasi
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleStatus("rejected")}
          className={`${
            mobileLayout ? "min-h-[40px] py-2 px-3" : "px-3 py-1.5"
          } rounded-[8px] border border-danger/40 text-danger text-xs font-semibold hover:opacity-80 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
        >
          Tolak
        </button>
      </div>
      {error && <p className="text-[11px] text-danger">{error}</p>}
    </div>
  );
}

function HistoryDonationDeleteButton({
  donation,
  mobileLayout = false,
}: {
  donation: Donation;
  mobileLayout?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [modalOpen, setModalOpen] = useState(false);

  function confirmDelete() {
    startTransition(async () => {
      await adminDeleteDonationAction(donation.id);
      setModalOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        disabled={isPending}
        onClick={() => setModalOpen(true)}
        className={`${
          mobileLayout ? "w-full min-h-[40px] py-2 px-3" : "px-2.5 py-1"
        } rounded-[8px] border border-danger/40 text-danger text-xs font-semibold hover:opacity-80 disabled:opacity-50 transition-opacity duration-150 cursor-pointer`}
      >
        Hapus
      </button>
      <ConfirmModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={confirmDelete}
        loading={isPending}
        variant="danger"
        title="Hapus Data Donasi?"
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        description={
          <p>
            Anda akan menghapus data donasi dari{" "}
            <strong className="text-ink">
              &ldquo;{donation.donor_name}&rdquo;
            </strong>{" "}
            sebesar{" "}
            <strong className="text-ink">
              {formatRupiah(Number(donation.amount))}
            </strong>
            . Tindakan ini tidak dapat dibatalkan.
          </p>
        }
      />
    </>
  );
}

function StatusBadge({ status }: { status: Donation["status"] }) {
  const label =
    status === "verified"
      ? "Terverifikasi"
      : status === "rejected"
      ? "Ditolak"
      : "Pending";
  const style =
    status === "verified"
      ? "bg-pastel-green text-ink"
      : status === "rejected"
      ? "bg-danger/15 text-danger"
      : "bg-pastel-orange text-ink";

  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${style}`}>
      {label}
    </span>
  );
}

export function AdminDonationsTable({ donations }: { donations: Donation[] }) {
  if (donations.length === 0) {
    return (
      <p className="text-sm text-muted py-4">
        Belum ada data donasi tercatat saat ini.
      </p>
    );
  }

  return (
    <>
      {/* Mobile (< 768px): Kartu bertumpuk */}
      <div className="md:hidden space-y-3">
        {donations.map((d) => (
          <article
            key={d.id}
            className="rounded-[14px] border border-line bg-page p-3.5 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-ink break-words">
                  {d.donor_name}
                </p>
                <p className="text-xs text-muted mt-0.5 uppercase">
                  {d.source} • {formatTanggalId(d.created_at)}
                </p>
              </div>
              <StatusBadge status={d.status} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-base font-bold text-brand-700 tabular-nums">
                {formatRupiah(Number(d.amount))}
              </span>
              {d.is_anonymous && (
                <span className="px-2 py-0.5 rounded-full bg-pastel-teal text-[11px] font-semibold text-brand-700">
                  Tampil Anonim
                </span>
              )}
            </div>

            {d.message && (
              <p className="text-xs text-muted break-words">
                &ldquo;{d.message}&rdquo;
              </p>
            )}

            {d.status === "verified" && d.verified_by && (
              <p className="text-[11px] text-muted break-words">
                Diverifikasi oleh <strong className="text-ink">{d.verified_by}</strong>
              </p>
            )}

            <div className="pt-1">
              {d.status === "pending" ? (
                <PendingDonationActions donation={d} mobileLayout />
              ) : (
                <HistoryDonationDeleteButton donation={d} mobileLayout />
              )}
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
              <th className="py-2.5 pr-4">Donatur &amp; Pesan</th>
              <th className="py-2.5 pr-4">Sumber</th>
              <th className="py-2.5 pr-4">Nominal</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {donations.map((d) => (
              <tr key={d.id}>
                <td className="py-3 pr-4 whitespace-nowrap text-xs text-muted">
                  {formatTanggalId(d.created_at)}
                </td>
                <td className="py-3 pr-4">
                  <div className="font-semibold text-ink flex flex-wrap items-center gap-1.5">
                    <span>{d.donor_name}</span>
                    {d.is_anonymous && (
                      <span className="px-2 py-0.5 rounded-full bg-pastel-teal text-[10px] font-semibold text-brand-700">
                        Tampil Anonim
                      </span>
                    )}
                  </div>
                  {d.message && (
                    <p className="text-xs text-muted mt-0.5 line-clamp-2">
                      &ldquo;{d.message}&rdquo;
                    </p>
                  )}
                </td>
                <td className="py-3 pr-4 whitespace-nowrap">
                  <span className="px-2 py-0.5 rounded-full bg-pastel-blue text-xs font-semibold uppercase text-ink">
                    {d.source}
                  </span>
                </td>
                <td className="py-3 pr-4 whitespace-nowrap font-bold text-brand-700 tabular-nums">
                  {formatRupiah(Number(d.amount))}
                </td>
                <td className="py-3 pr-4 whitespace-nowrap">
                  <StatusBadge status={d.status} />
                  {d.status === "verified" && d.verified_by && (
                    <div className="text-[11px] text-muted mt-0.5 max-w-[140px] truncate">
                      oleh {d.verified_by}
                    </div>
                  )}
                </td>
                <td className="py-3 whitespace-nowrap">
                  {d.status === "pending" ? (
                    <PendingDonationActions donation={d} />
                  ) : (
                    <HistoryDonationDeleteButton donation={d} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function AdminDonationTools() {
  const router = useRouter();
  const [isQuickPending, startQuickTransition] = useTransition();
  const [isBulkPending, startBulkTransition] = useTransition();

  const [quickName, setQuickName] = useState("");
  const [quickAmount, setQuickAmount] = useState("");
  const [quickSource, setQuickSource] = useState("qris");
  const [quickMessage, setQuickMessage] = useState("");
  const [quickAnon, setQuickAnon] = useState(false);
  const [quickNotice, setQuickNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [bulkText, setBulkText] = useState("");
  const [bulkNotice, setBulkNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    setQuickNotice(null);

    startQuickTransition(async () => {
      const res = await adminQuickAddDonationAction({
        donorName: quickName,
        amount: quickAmount,
        message: quickMessage,
        source: quickSource,
        isAnonymous: quickAnon,
      });

      if (!res.ok) {
        setQuickNotice({
          type: "err",
          text: res.error ?? "Gagal menambah donasi.",
        });
        return;
      }

      setQuickName("");
      setQuickAmount("");
      setQuickMessage("");
      setQuickAnon(false);
      setQuickNotice({
        type: "ok",
        text: "Donasi berhasil ditambahkan sebagai terverifikasi.",
      });
      router.refresh();
    });
  }

  function handleBulkImport(e: React.FormEvent) {
    e.preventDefault();
    setBulkNotice(null);

    startBulkTransition(async () => {
      const res = await adminBulkImportDonationsAction(bulkText);
      if (!res.ok) {
        setBulkNotice({
          type: "err",
          text: res.error ?? "Gagal mengimpor donasi.",
        });
        return;
      }

      setBulkText("");
      setBulkNotice({
        type: "ok",
        text: `${res.importedCount ?? 0} donasi berhasil diimpor dan diverifikasi.`,
      });
      router.refresh();
    });
  }

  return (
    <section className="bg-surface border border-line rounded-[20px] p-4 sm:p-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Form Tambah Manual Cepat */}
        <form
          onSubmit={handleQuickAdd}
          className="rounded-[16px] bg-page border border-line p-4 space-y-3"
        >
          <h3 className="font-display text-base font-bold text-ink">
            Tambah Manual Cepat
          </h3>

          {quickNotice && (
            <div
              className={`p-2.5 rounded-[10px] text-xs ${
                quickNotice.type === "ok"
                  ? "bg-pastel-green text-ink"
                  : "bg-danger/10 text-danger"
              }`}
            >
              {quickNotice.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="quick-donor-name"
                className="block text-xs font-semibold text-muted mb-1"
              >
                Nama Donatur
              </label>
              <input
                id="quick-donor-name"
                type="text"
                required={!quickAnon}
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder="Contoh: Uda Rizki"
                className="w-full px-3 py-2 rounded-[12px] border border-line bg-surface text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label
                htmlFor="quick-donor-amount"
                className="block text-xs font-semibold text-muted mb-1"
              >
                Nominal
              </label>
              <CurrencyInput
                id="quick-donor-amount"
                value={quickAmount}
                onChange={setQuickAmount}
                placeholder="50.000"
                compact
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="quick-donor-source"
                className="block text-xs font-semibold text-muted mb-1"
              >
                Sumber
              </label>
              <CustomSelect
                id="quick-donor-source"
                value={quickSource}
                onChange={setQuickSource}
                triggerBg="surface"
                ariaLabel="Sumber donasi"
                options={[
                  { value: "qris", label: "QRIS", icon: "bi-qr-code" },
                  { value: "saweria", label: "Saweria", icon: "bi-cup-hot" },
                  { value: "sociabuzz", label: "Sociabuzz", icon: "bi-stars" },
                  { value: "lainnya", label: "Lainnya", icon: "bi-wallet2" },
                ]}
              />
            </div>

            <div>
              <label
                htmlFor="quick-donor-msg"
                className="block text-xs font-semibold text-muted mb-1"
              >
                Pesan (Opsional)
              </label>
              <input
                id="quick-donor-msg"
                type="text"
                maxLength={200}
                value={quickMessage}
                onChange={(e) => setQuickMessage(e.target.value)}
                placeholder="Pesan singkat..."
                className="w-full px-3 py-2 rounded-[12px] border border-line bg-surface text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={quickAnon}
                onChange={(e) => setQuickAnon(e.target.checked)}
                className="w-4 h-4 accent-brand-600 rounded"
              />
              <span>Tampilkan sebagai Anonim</span>
            </label>

            <button
              type="submit"
              disabled={isQuickPending}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white text-xs font-semibold transition-[transform,opacity] duration-150 cursor-pointer"
            >
              {isQuickPending ? "Menyimpan..." : "Tambah & Verifikasi"}
            </button>
          </div>
        </form>

        {/* Kotak Impor Massal */}
        <form
          onSubmit={handleBulkImport}
          className="rounded-[16px] bg-page border border-line p-4 space-y-3 flex flex-col justify-between"
        >
          <div className="space-y-2">
            <h3 className="font-display text-base font-bold text-ink">
              Impor Massal Donasi
            </h3>
            <p className="text-xs text-muted break-words">
              Satu donasi per baris dengan format:{" "}
              <code className="px-1.5 py-0.5 rounded bg-surface border border-line text-ink">
                nama; nominal; pesan; sumber
              </code>
            </p>

            {bulkNotice && (
              <div
                className={`p-2.5 rounded-[10px] text-xs ${
                  bulkNotice.type === "ok"
                    ? "bg-pastel-green text-ink"
                    : "bg-danger/10 text-danger"
                }`}
              >
                {bulkNotice.text}
              </div>
            )}

            <textarea
              rows={4}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={
                "Budi Santoso; 50000; Semangat terus Pasa Prelove!; saweria\nAnonim; 25000; Semoga berkah; qris"
              }
              aria-label="Kotak teks impor massal donasi"
              className="w-full px-3 py-2 rounded-[12px] border border-line bg-surface text-xs font-mono text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isBulkPending}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white text-xs font-semibold transition-[transform,opacity] duration-150 cursor-pointer"
            >
              {isBulkPending ? "Mengimpor..." : "Impor & Verifikasi Semua"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
