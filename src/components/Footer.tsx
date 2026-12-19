"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isAuthRoute } from "@/lib/routes";
import { triggerOpenWelcomeModal } from "@/components/WelcomeModal";
import { triggerOpenFeedbackModal } from "@/components/FeedbackModal";
import { triggerOpenInstallGuide } from "@/components/PwaInstall";

export function Footer() {
  const pathname = usePathname();
  if (isAuthRoute(pathname)) {
    return null;
  }
  return (
    <footer className="border-t border-line bg-surface mt-8 pb-24 md:pb-0">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-4 text-sm text-muted">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-ink">
              Pasa Prelove{" "}
              <span className="font-sans font-normal text-muted">
                — Kota Padang
              </span>
            </p>
            <p className="text-xs text-muted mt-0.5">
              Platform penghubung penjual &amp; pembeli preloved Kota Padang.
              Transaksi berlangsung langsung via WhatsApp dan COD.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium">
            <button
              type="button"
              onClick={triggerOpenWelcomeModal}
              className="text-brand-700 hover:underline cursor-pointer"
            >
              Ketentuan &amp; Dukungan
            </button>
            <span aria-hidden="true" className="text-line">
              •
            </span>
            <Link href="/privasi" className="text-brand-700 hover:underline">
              Privasi
            </Link>
            <span aria-hidden="true" className="text-line">
              &middot;
            </span>
            <Link href="/syarat" className="text-brand-700 hover:underline">
              Syarat Layanan
            </Link>
            <span aria-hidden="true" className="text-line">
              &middot;
            </span>
            <Link href="/kos" className="text-brand-700 hover:underline">
              Kos
            </Link>
            <span aria-hidden="true" className="text-line">
              &middot;
            </span>
            <Link href="/rating" className="text-brand-700 hover:underline">
              Beri Rating
            </Link>
            <span aria-hidden="true" className="text-line">
              &middot;
            </span>
            <Link href="/dukung" className="text-brand-700 hover:underline">
              Dukung
            </Link>
            <span aria-hidden="true" className="text-line">
              •
            </span>
            <button
              type="button"
              onClick={triggerOpenInstallGuide}
              className="text-brand-700 hover:underline cursor-pointer"
            >
              Pasang Aplikasi
            </button>
            <span aria-hidden="true" className="text-line">
              &middot;
            </span>
            <button
              type="button"
              onClick={triggerOpenFeedbackModal}
              className="text-brand-700 hover:underline cursor-pointer"
            >
              Kirim Saran
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
