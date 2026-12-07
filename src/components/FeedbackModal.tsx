"use client";

import { useEffect, useState, useTransition } from "react";
import { Modal } from "@/components/ui/Modal";
import { submitPublicFeedbackAction } from "@/app/actions/feedback";
import type { FeedbackCategory } from "@/lib/types";

const OPEN_FEEDBACK_EVENT = "pasa:open-feedback-modal";

export function triggerOpenFeedbackModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_FEEDBACK_EVENT));
  }
}

const FEEDBACK_CATEGORIES: Array<{
  key: FeedbackCategory;
  label: string;
  icon: string;
}> = [
  { key: "saran", label: "Saran Fitur", icon: "bi-lightbulb" },
  { key: "bug", label: "Lapor Bug", icon: "bi-bug" },
  { key: "pertanyaan", label: "Pertanyaan", icon: "bi-question-circle" },
  { key: "lainnya", label: "Lainnya", icon: "bi-chat-dots" },
];

export function FeedbackModal() {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [category, setCategory] = useState<FeedbackCategory>("saran");
  const [senderName, setSenderName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const onOpen = () => {
      setError(null);
      setSubmitted(false);
      setOpen(true);
    };
    window.addEventListener(OPEN_FEEDBACK_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_FEEDBACK_EVENT, onOpen);
  }, []);

  function handleClose() {
    if (isPending) return;
    setOpen(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await submitPublicFeedbackAction({
        senderName,
        contact,
        category,
        message,
      });

      if (!res.ok) {
        setError(res.error ?? "Gagal mengirim masukan. Coba lagi.");
        return;
      }

      setSubmitted(true);
      setSenderName("");
      setContact("");
      setMessage("");
      setCategory("saran");
    });
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Saran & Masukan untuk Admin"
    >
      {submitted ? (
        <div className="py-4 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-pastel-green text-ink flex items-center justify-center">
            <i className="bi bi-check-lg text-2xl" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-ink">
              Terima kasih atas masukannya!
            </h3>
            <p className="text-xs sm:text-sm text-muted">
              Saran Anda sudah masuk langsung ke panel admin Pasa Prelove dan akan kami baca.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="mt-2 px-5 py-2.5 rounded-[12px] bg-brand-600 text-white text-sm font-semibold hover:opacity-95 active:scale-[0.99] transition-[transform,opacity] duration-150 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-xs sm:text-sm text-muted leading-relaxed">
            Ada ide fitur baru, kendala tampilan, atau masukan untuk Pasa Prelove? Kirim langsung ke admin dari sini.
          </p>

          {error && (
            <div className="p-3 rounded-[12px] bg-danger/10 border border-danger/30 text-xs text-danger">
              {error}
            </div>
          )}

          {/* Pilihan Jenis Masukan (chips 1 ketuk) */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-muted">
              Jenis Masukan
            </span>
            <div className="flex flex-wrap gap-1.5">
              {FEEDBACK_CATEGORIES.map((item) => {
                const active = category === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setCategory(item.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-[transform,opacity] duration-150 active:scale-[0.98] cursor-pointer ${
                      active
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-page text-ink border-line hover:opacity-85"
                    }`}
                  >
                    <i className={`bi ${item.icon} text-xs`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="feedback-sender-name"
                className="block text-xs font-semibold text-muted mb-1"
              >
                Nama (Opsional)
              </label>
              <input
                id="feedback-sender-name"
                type="text"
                maxLength={80}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Boleh kosong (Anonim)"
                className="w-full px-3 py-2 rounded-[12px] border border-line bg-page text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label
                htmlFor="feedback-contact"
                className="block text-xs font-semibold text-muted mb-1"
              >
                WA / Email (Opsional)
              </label>
              <input
                id="feedback-contact"
                type="text"
                maxLength={100}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Isi jika ingin dibalas"
                className="w-full px-3 py-2 rounded-[12px] border border-line bg-page text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="feedback-message"
              className="block text-xs font-semibold text-muted mb-1"
            >
              Saran atau Masukan <span className="text-danger">*</span>
            </label>
            <textarea
              id="feedback-message"
              rows={4}
              required
              minLength={5}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tulis saran fitur, laporan bug, atau masukan Anda untuk Pasa Prelove..."
              className="w-full px-3 py-2.5 rounded-[12px] border border-line bg-page text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
            />
            <p className="text-[11px] text-muted mt-1 text-right tabular-nums">
              {message.length}/1000
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={isPending}
              className="px-4 py-2.5 rounded-[12px] border border-line text-sm font-semibold text-ink hover:opacity-80 disabled:opacity-50 transition-opacity duration-150 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2.5 rounded-[12px] bg-brand-600 text-white text-sm font-semibold hover:opacity-95 active:scale-[0.99] disabled:opacity-60 transition-[transform,opacity] duration-150 cursor-pointer inline-flex items-center gap-1.5"
            >
              <i className="bi bi-send text-xs" aria-hidden="true" />
              <span>{isPending ? "Mengirim..." : "Kirim Masukan"}</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function FeedbackBannerSection() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-2 md:py-4">
      <div className="rounded-[20px] bg-surface border border-line p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-10 h-10 rounded-[12px] bg-pastel-teal text-brand-700 flex items-center justify-center shrink-0">
            <i className="bi bi-chat-square-text text-lg" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-bold text-ink">
              Punya saran atau masukan untuk Pasa Prelove?
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Bantu kami jadi lebih baik. Kirim ide fitur, laporan kendala, atau kritik langsung ke admin.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={triggerOpenFeedbackModal}
          className="px-4 py-2.5 rounded-[12px] border border-brand-600 text-brand-700 hover:bg-pastel-teal active:scale-[0.99] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-[transform,opacity] duration-150 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <i className="bi bi-send text-xs" aria-hidden="true" />
          <span>Kirim Saran</span>
        </button>
      </div>
    </section>
  );
}
