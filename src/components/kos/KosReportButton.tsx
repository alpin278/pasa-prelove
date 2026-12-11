"use client";

import { useState, useTransition } from "react";
import { Modal } from "@/components/ui/Modal";
import { reportKosAction } from "@/app/actions/kos";

export function KosReportButton({
  kosId,
  kosTitle,
}: {
  kosId: string;
  kosTitle: string;
}) {
  const [open, setOpen] = useState(false);
  const [pelaporNama, setPelaporNama] = useState("");
  const [alasan, setAlasan] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await reportKosAction({
        kosId,
        pelaporNama,
        alasan,
      });

      if (!res.ok) {
        setError(res.error ?? "Gagal mengirim laporan.");
        return;
      }

      setSuccess(true);
      setPelaporNama("");
      setAlasan("");
    });
  }

  function handleClose() {
    setOpen(false);
    setError(null);
    setSuccess(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[12px] border border-line text-xs font-semibold text-muted hover:text-danger hover:border-danger/40 transition-colors duration-150 cursor-pointer"
      >
        <i className="bi bi-flag" aria-hidden="true" />
        <span>Laporkan Info Kos Ini</span>
      </button>

      <Modal
        open={open}
        onClose={handleClose}
        title="Laporkan Info Kos"
      >
        {success ? (
          <div className="space-y-4 text-center py-2">
            <div className="w-12 h-12 mx-auto rounded-full bg-pastel-green text-brand-700 flex items-center justify-center">
              <i className="bi bi-check-lg text-2xl" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="font-display font-bold text-ink">
                Laporan Terkirim
              </p>
              <p className="text-xs text-muted">
                Terima kasih. Admin Pasa Prelove akan meninjau laporan Anda untuk{" "}
                <strong className="text-ink">{kosTitle}</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 rounded-[12px] bg-brand-600 text-white text-sm font-semibold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-muted">
              Laporkan bila info kos{" "}
              <strong className="text-ink">{kosTitle}</strong> tidak akurat,
              sudah tutup permanen, atau terindikasi penipuan.
            </p>

            {error && (
              <div className="p-3 rounded-[10px] bg-danger/10 border border-danger/30 text-danger text-xs">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="report-nama"
                className="block text-xs font-semibold text-ink mb-1"
              >
                Nama Anda
              </label>
              <input
                id="report-nama"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={pelaporNama}
                onChange={(e) => setPelaporNama(e.target.value)}
                placeholder="Masukkan nama Anda"
                className="w-full px-3.5 py-2 rounded-[12px] bg-page border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div>
              <label
                htmlFor="report-alasan"
                className="block text-xs font-semibold text-ink mb-1"
              >
                Alasan Laporan
              </label>
              <textarea
                id="report-alasan"
                required
                minLength={5}
                maxLength={500}
                rows={3}
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                placeholder="Jelaskan masalah yang ditemukan..."
                className="w-full px-3.5 py-2 rounded-[12px] bg-page border border-line text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-[12px] border border-line text-xs font-semibold text-ink cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="px-4 py-2 rounded-[12px] bg-danger text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {isPending ? "Mengirim..." : "Kirim Laporan"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
