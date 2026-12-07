"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { WELCOME_STORAGE_KEY } from "@/lib/constants";
import { Modal } from "@/components/ui/Modal";
import { isWelcomeAutoAllowedRoute } from "@/components/GlobalModals";

export const OPEN_WELCOME_MODAL_EVENT = "pasa:open-welcome-modal";

export function triggerOpenWelcomeModal() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_WELCOME_MODAL_EVENT));
  }
}

export function WelcomeModal() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const search = typeof window !== "undefined" ? window.location.search : "";
    const allowed = isWelcomeAutoAllowedRoute(pathname, search);

    if (!allowed) {
      setOpen(false);
    } else {
      try {
        const seen = window.localStorage.getItem(WELCOME_STORAGE_KEY);
        if (!seen) {
          setOpen(true);
        }
      } catch {
        // Abaikan jika localStorage diblokir mode privat tertentu
      }
    }

    function handleOpenEvent() {
      setOpen(true);
    }

    window.addEventListener(OPEN_WELCOME_MODAL_EVENT, handleOpenEvent);
    return () => {
      window.removeEventListener(OPEN_WELCOME_MODAL_EVENT, handleOpenEvent);
    };
  }, [pathname]);

  const handleClose = useCallback(() => {
    try {
      window.localStorage.setItem(WELCOME_STORAGE_KEY, "1");
    } catch {
      // Abaikan jika gagal menulis ke localStorage
    }
    setOpen(false);
  }, []);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Selamat Datang di Pasa Prelove"
      maxWidthClass="max-w-lg"
      icon={
        <span className="w-10 h-10 rounded-[12px] bg-pastel-teal text-brand-700 inline-flex items-center justify-center">
          <i className="bi bi-shield-check text-lg" aria-hidden="true" />
        </span>
      }
      footer={
        <button
          type="button"
          onClick={handleClose}
          className="w-full sm:w-auto px-5 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500 transition-[transform,opacity] duration-150 cursor-pointer"
        >
          Saya Mengerti
        </button>
      }
    >
      <div className="space-y-3 text-sm text-ink leading-relaxed">
        <p>
          Halo, saya Alfin, pengelola Pasa Prelove. Platform ini adalah tempat
          untuk melihat dan menawarkan barang preloved di Kota Padang. Kami
          hanya menyediakan tempatnya, transaksi dan pembayaran berlangsung
          langsung antara pembeli dan penjual di luar aplikasi ini.
        </p>
        <p>
          Karena itu, penipuan atau kerugian yang mungkin terjadi dalam
          transaksi berada di luar tanggung jawab kami. Bijaklah dalam
          bertransaksi: periksa barang secara langsung, bertemu di tempat ramai,
          dan hindari transfer sebelum melihat barang.
        </p>
        <p>
          Sesudah bertransaksi, Anda bisa memberikan ulasan bintang kepada
          penjual melalui kode transaksi, supaya pembeli lain terbantu. Dan bila
          platform ini bermanfaat, Anda bisa mendukung admin melalui Saweria,
          Sociabuzz, atau QRIS. Dukungan Anda membantu Pasa Prelove tetap gratis
          untuk semua.
        </p>
        <p className="font-semibold text-brand-700">
          Selamat berjual beli dengan aman dan bijak.
        </p>
      </div>
    </Modal>
  );
}
