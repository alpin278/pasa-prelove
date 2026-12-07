"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { SUPPORT_LINKS, formatRupiah } from "@/lib/constants";
import type { LeaderboardEntry } from "@/lib/types";
import { submitPublicDonationAction } from "@/app/actions/donations";
import { Modal } from "@/components/ui/Modal";
import { CurrencyInput } from "@/components/CurrencyInput";

export const OPEN_SUPPORT_MODAL_EVENT = "pasa:open-support-modal";
export const OPEN_QRIS_MODAL_EVENT = "pasa:open-qris-modal";
export const OPEN_DONATION_CONFIRM_EVENT = "pasa:open-donation-confirm-modal";

export function triggerOpenSupportModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_SUPPORT_MODAL_EVENT));
  }
}

export function triggerOpenQrisModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_QRIS_MODAL_EVENT));
  }
}

export function triggerOpenDonationConfirmModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_DONATION_CONFIRM_EVENT));
  }
}

export function QrisZoomModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleOpen() {
      setOpen(true);
    }
    window.addEventListener(OPEN_QRIS_MODAL_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_QRIS_MODAL_EVENT, handleOpen);
  }, []);

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Pindai QRIS Dukungan"
      maxWidthClass="max-w-md"
      icon={
        <span className="w-10 h-10 rounded-[12px] bg-pastel-teal text-brand-700 inline-flex items-center justify-center">
          <i className="bi bi-qr-code-scan text-lg" aria-hidden="true" />
        </span>
      }
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              triggerOpenDonationConfirmModal();
            }}
            className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] bg-brand-600 text-white text-sm font-semibold hover:opacity-95 active:scale-[0.99] transition-[transform,opacity] duration-150 cursor-pointer"
          >
            Saya Sudah Donasi
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] border border-line bg-surface text-sm font-semibold text-ink hover:opacity-80 transition-opacity duration-150 cursor-pointer"
          >
            Tutup
          </button>
        </>
      }
    >
      <div className="space-y-3 text-center">
        <p className="text-xs text-muted">
          Pindai kode QRIS berikut melalui aplikasi mobile banking atau dompet digital Anda, lalu klik <strong>Saya Sudah Donasi</strong> untuk masuk ke Papan Dukungan.
        </p>
        <div className="relative mx-auto w-full max-w-[380px] aspect-square rounded-[16px] overflow-hidden border border-line bg-white p-3">
          <Image
            src={SUPPORT_LINKS.qrisImage}
            alt="QRIS Dukungan Pasa Prelove"
            fill
            sizes="(max-width: 480px) 90vw, 380px"
            className="object-contain p-2"
          />
        </div>
      </div>
    </Modal>
  );
}

export function GlobalDonationConfirmModal() {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [donorName, setDonorName] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    function handleOpen() {
      setError(null);
      setSubmitted(false);
      setOpen(true);
    }
    window.addEventListener(OPEN_DONATION_CONFIRM_EVENT, handleOpen);
    return () =>
      window.removeEventListener(OPEN_DONATION_CONFIRM_EVENT, handleOpen);
  }, []);

  function handleResetAndClose() {
    setError(null);
    setSubmitted(false);
    setOpen(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await submitPublicDonationAction({
        donorName,
        amount,
        message,
        isAnonymous,
      });

      if (!res.ok) {
        setError(res.error ?? "Gagal mengirim konfirmasi donasi.");
        return;
      }

      setDonorName("");
      setAmount("");
      setMessage("");
      setIsAnonymous(false);
      setSubmitted(true);
    });
  }

  return (
    <Modal
      open={open}
      onClose={handleResetAndClose}
      closeDisabled={isPending}
      title="Konfirmasi Donasi QRIS"
      maxWidthClass="max-w-md"
      icon={
        <span className="w-10 h-10 rounded-[12px] bg-pastel-green text-ink inline-flex items-center justify-center">
          <i className="bi bi-heart-fill text-accent-pink text-lg" aria-hidden="true" />
        </span>
      }
    >
      {submitted ? (
        <div className="space-y-4">
          <div className="p-4 rounded-[14px] bg-pastel-green border border-accent-green/40 text-ink text-sm space-y-1">
            <p className="font-semibold">
              Terima kasih banyak atas dukungan Anda!
            </p>
            <p className="text-xs text-muted">
              Konfirmasi donasi Anda sudah diterima dengan status menunggu verifikasi admin, dan akan tampil di Papan Dukungan sesudah diverifikasi.
            </p>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleResetAndClose}
              className="px-5 py-2.5 rounded-[12px] bg-brand-600 text-white text-sm font-semibold hover:opacity-95 transition-opacity duration-150 cursor-pointer"
            >
              Selesai
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-xs text-muted">
            Sudah berdonasi lewat QRIS? Isi data singkat di bawah agar admin dapat memverifikasi dan menampilkannya di Papan Dukungan.
          </p>

          {error && (
            <div className="p-3 rounded-[12px] bg-danger/10 border border-danger/30 text-danger text-xs">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="global-donor-name"
              className="block text-sm font-semibold text-ink mb-1"
            >
              Nama Pengirim / Donatur
            </label>
            <input
              id="global-donor-name"
              type="text"
              required={!isAnonymous}
              maxLength={60}
              value={donorName}
              onChange={(e) => setDonorName(e.target.value)}
              placeholder={
                isAnonymous
                  ? "Opsional (untuk pencocokan mutasi oleh admin)"
                  : "Contoh: Uni Rina / Uda Fajar"
              }
              className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-page text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              id="global-donor-anon"
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="w-4 h-4 accent-brand-600 rounded"
            />
            <label
              htmlFor="global-donor-anon"
              className="text-xs font-medium text-ink"
            >
              Tampilkan sebagai &ldquo;Anonim&rdquo; di Papan Dukungan
            </label>
          </div>

          <div>
            <label
              htmlFor="global-donor-amount"
              className="block text-sm font-semibold text-ink mb-1"
            >
              Nominal Donasi
            </label>
            <CurrencyInput
              id="global-donor-amount"
              value={amount}
              onChange={setAmount}
              placeholder="25.000"
              required
            />
          </div>

          <div>
            <label
              htmlFor="global-donor-message"
              className="block text-sm font-semibold text-ink mb-1"
            >
              Pesan Dukungan (Opsional)
            </label>
            <textarea
              id="global-donor-message"
              rows={2}
              maxLength={200}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tulis pesan semangat singkat..."
              className="w-full px-3.5 py-2 rounded-[12px] border border-line bg-page text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={isPending}
              onClick={handleResetAndClose}
              className="px-4 py-2.5 rounded-[12px] border border-line text-sm font-semibold text-ink hover:opacity-80 transition-opacity duration-150 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white text-sm font-semibold transition-[transform,opacity] duration-150 cursor-pointer"
            >
              {isPending ? "Mengirim..." : "Kirim Konfirmasi"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function medalStyle(rank: number) {
  if (rank === 1) {
    return {
      cardBg: "bg-pastel-orange border-accent-orange/60",
      badgeBg: "bg-accent-orange text-white",
      icon: "bi-trophy-fill",
    };
  }
  if (rank === 2) {
    return {
      cardBg: "bg-pastel-blue border-brand-400/60",
      badgeBg: "bg-brand-600 text-white",
      icon: "bi-award-fill",
    };
  }
  return {
    cardBg: "bg-pastel-pink border-accent-pink/50",
    badgeBg: "bg-accent-pink text-white",
    icon: "bi-award-fill",
  };
}

type SupportTab = "qris" | "saweria" | "sociabuzz";

export function SupportExperience({
  leaderboard = [],
  onOpenConfirm,
  onNavigateToDukungPage,
  compact = false,
}: {
  leaderboard?: LeaderboardEntry[];
  onOpenConfirm?: () => void;
  onNavigateToDukungPage?: () => void;
  compact?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<SupportTab>("qris");

  const topThree = leaderboard.slice(0, 3);
  const runnersUp = leaderboard.slice(3, 10);

  function handleOpenConfirm() {
    if (onOpenConfirm) {
      onOpenConfirm();
    } else {
      triggerOpenDonationConfirmModal();
    }
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">
        Pasa Prelove gratis untuk semua, dukungan Anda membantu biaya server dan pengembangan.
      </p>

      {/* Tab Pembayaran: QRIS | Saweria | Sociabuzz */}
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Pilih metode dukungan"
          className="grid grid-cols-3 gap-2 p-1 rounded-[14px] bg-page border border-line"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "qris"}
            onClick={() => setActiveTab("qris")}
            className={`min-h-[42px] px-3 py-2 rounded-[10px] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-[transform,opacity] duration-150 cursor-pointer ${
              activeTab === "qris"
                ? "bg-brand-600 text-white"
                : "text-muted hover:text-ink"
            }`}
          >
            <i className="bi bi-qr-code-scan" aria-hidden="true" />
            <span>QRIS</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "saweria"}
            onClick={() => setActiveTab("saweria")}
            className={`min-h-[42px] px-3 py-2 rounded-[10px] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-[transform,opacity] duration-150 cursor-pointer ${
              activeTab === "saweria"
                ? "bg-brand-600 text-white"
                : "text-muted hover:text-ink"
            }`}
          >
            <i className="bi bi-cup-hot" aria-hidden="true" />
            <span>Saweria</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "sociabuzz"}
            onClick={() => setActiveTab("sociabuzz")}
            className={`min-h-[42px] px-3 py-2 rounded-[10px] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-[transform,opacity] duration-150 cursor-pointer ${
              activeTab === "sociabuzz"
                ? "bg-brand-600 text-white"
                : "text-muted hover:text-ink"
            }`}
          >
            <i className="bi bi-heart" aria-hidden="true" />
            <span>Sociabuzz</span>
          </button>
        </div>

        {/* Panel Tab Aktif */}
        {activeTab === "qris" && (
          <div className="rounded-[16px] bg-pastel-teal/50 border border-line p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5">
            <button
              type="button"
              onClick={triggerOpenQrisModal}
              aria-label="Perbesar gambar QRIS untuk dipindai"
              className={`relative ${
                compact ? "w-[220px] sm:w-[260px]" : "w-[260px] sm:w-[300px]"
              } max-w-full aspect-square rounded-[14px] overflow-hidden border border-line bg-white shrink-0 hover:scale-[1.02] transition-transform duration-150 cursor-pointer`}
            >
              <Image
                src={SUPPORT_LINKS.qrisImage}
                alt="QRIS Pasa Prelove"
                fill
                sizes="300px"
                className="object-contain p-2"
              />
            </button>

            <div className="flex-1 space-y-3 text-center sm:text-left">
              <h3 className="font-display text-lg font-bold text-ink">
                Pindai QRIS Pasa Prelove
              </h3>
              <p className="text-xs sm:text-sm text-muted">
                Pindai kode QRIS di samping menggunakan aplikasi mobile banking atau dompet digital apa saja (GoPay, OVO, DANA, ShopeePay, LinkAja, BCA, BRI, Mandiri, BSI).
              </p>
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleOpenConfirm}
                  className="px-4 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-[transform,opacity] duration-150 cursor-pointer"
                >
                  <i className="bi bi-check2-circle" aria-hidden="true" />
                  <span>Saya Sudah Donasi</span>
                </button>
                <button
                  type="button"
                  onClick={triggerOpenQrisModal}
                  className="px-4 py-2.5 rounded-[12px] border border-line bg-surface text-ink text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-85 transition-opacity duration-150 cursor-pointer"
                >
                  <i className="bi bi-arrows-fullscreen text-xs" aria-hidden="true" />
                  <span>Perbesar QRIS</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "saweria" && (
          <div className="rounded-[16px] bg-pastel-orange/50 border border-line p-5 space-y-4">
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-[12px] bg-surface border border-line text-brand-700 inline-flex items-center justify-center shrink-0">
                <i className="bi bi-cup-hot text-xl" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-ink">
                  Dukung via Saweria
                </h3>
                <p className="text-xs sm:text-sm text-muted">
                  Kirim dukungan praktis lewat halaman Saweria resmi pengelola Pasa Prelove dengan berbagai metode e-wallet dan transfer.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <a
                href={SUPPORT_LINKS.saweria}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] text-white text-sm font-semibold transition-[transform,opacity] duration-150"
              >
                <span>Buka Halaman Saweria</span>
                <i className="bi bi-box-arrow-up-right text-xs" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleOpenConfirm}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] border border-line bg-surface text-ink text-sm font-semibold hover:opacity-85 transition-opacity duration-150 cursor-pointer"
              >
                <i className="bi bi-check2-circle" aria-hidden="true" />
                <span>Saya Sudah Donasi</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === "sociabuzz" && (
          <div className="rounded-[16px] bg-pastel-blue/60 border border-line p-5 space-y-4">
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-[12px] bg-surface border border-line text-brand-700 inline-flex items-center justify-center shrink-0">
                <i className="bi bi-heart text-xl" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-ink">
                  Dukung via Sociabuzz
                </h3>
                <p className="text-xs sm:text-sm text-muted">
                  Dukung biaya server dan pengembangan fitur baru Pasa Prelove melalui halaman Sociabuzz Tribe.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <a
                href={SUPPORT_LINKS.sociabuzz}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] text-white text-sm font-semibold transition-[transform,opacity] duration-150"
              >
                <span>Buka Halaman Sociabuzz</span>
                <i className="bi bi-box-arrow-up-right text-xs" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleOpenConfirm}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] border border-line bg-surface text-ink text-sm font-semibold hover:opacity-85 transition-opacity duration-150 cursor-pointer"
              >
                <i className="bi bi-check2-circle" aria-hidden="true" />
                <span>Saya Sudah Donasi</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Papan Dukungan Lengkap (Top 1–3 Medali + Peringkat 4–10) */}
      <div className="pt-5 border-t border-line space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <i className="bi bi-award text-brand-700" aria-hidden="true" />
              <span>Papan Dukungan</span>
            </h3>
            <p className="text-xs text-muted">
              Apresiasi untuk para pendukung terverifikasi Pasa Prelove.
            </p>
          </div>

          {onNavigateToDukungPage && (
            <Link
              href="/dukung"
              onClick={onNavigateToDukungPage}
              className="text-xs font-semibold text-brand-700 hover:underline whitespace-nowrap"
            >
              Buka halaman /dukung
            </Link>
          )}
        </div>

        {leaderboard.length === 0 ? (
          <div className="rounded-[16px] bg-page border border-line p-6 text-center space-y-2.5">
            <span className="w-11 h-11 rounded-full bg-pastel-teal text-brand-700 inline-flex items-center justify-center mx-auto">
              <i className="bi bi-stars text-lg" aria-hidden="true" />
            </span>
            <p className="font-display text-sm sm:text-base font-bold text-ink">
              Jadilah pendukung pertama Pasa Prelove.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Peringkat 1–3 dengan Medali */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {topThree.map((donor) => {
                const style = medalStyle(donor.rank);
                return (
                  <div
                    key={`${donor.rank}-${donor.display_name}`}
                    className={`rounded-[14px] border p-4 space-y-2 ${style.cardBg}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${style.badgeBg}`}
                      >
                        <i className={`bi ${style.icon}`} aria-hidden="true" />
                        <span>Medali {donor.rank}</span>
                      </span>
                      <span className="font-display text-sm sm:text-base font-extrabold text-ink tabular-nums">
                        {formatRupiah(donor.total_amount)}
                      </span>
                    </div>

                    <div>
                      <p className="font-display text-sm font-bold text-ink truncate">
                        {donor.display_name}
                      </p>
                      {donor.latest_message && (
                        <p className="text-xs text-muted mt-0.5 line-clamp-2 italic">
                          &ldquo;{donor.latest_message}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Peringkat 4–10 */}
            {runnersUp.length > 0 && (
              <div className="rounded-[14px] bg-page border border-line divide-y divide-line">
                {runnersUp.map((donor) => (
                  <div
                    key={`${donor.rank}-${donor.display_name}`}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-surface border border-line text-[11px] font-bold text-muted inline-flex items-center justify-center shrink-0 tabular-nums">
                        {donor.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-ink truncate">
                          {donor.display_name}
                        </p>
                        {donor.latest_message && (
                          <p className="text-[11px] text-muted truncate">
                            &ldquo;{donor.latest_message}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    <span className="font-display text-xs sm:text-sm font-bold text-brand-700 tabular-nums shrink-0">
                      {formatRupiah(donor.total_amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function SupportModal({
  leaderboard = [],
}: {
  leaderboard?: LeaderboardEntry[];
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleOpen() {
      setOpen(true);
    }
    window.addEventListener(OPEN_SUPPORT_MODAL_EVENT, handleOpen);
    return () =>
      window.removeEventListener(OPEN_SUPPORT_MODAL_EVENT, handleOpen);
  }, []);

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Dukung Pasa Prelove"
      maxWidthClass="max-w-2xl"
      icon={
        <span className="w-10 h-10 rounded-[12px] bg-pastel-pink text-accent-pink inline-flex items-center justify-center">
          <i className="bi bi-heart-fill text-lg" aria-hidden="true" />
        </span>
      }
    >
      <SupportExperience
        leaderboard={leaderboard}
        compact
        onOpenConfirm={() => {
          setOpen(false);
          triggerOpenDonationConfirmModal();
        }}
        onNavigateToDukungPage={() => setOpen(false)}
      />
    </Modal>
  );
}
