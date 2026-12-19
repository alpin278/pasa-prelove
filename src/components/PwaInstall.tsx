"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { isAuthRoute } from "@/lib/routes";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "pasa-install-dismissed-at";
const DISMISS_DAYS = 7;
export const OPEN_INSTALL_GUIDE_EVENT = "pasa:open-install-guide";

export function triggerOpenInstallGuide() {
  window.dispatchEvent(new Event(OPEN_INSTALL_GUIDE_EVENT));
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  );
}

function isIos() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

type Step = { icon: string; text: React.ReactNode };

const ANDROID_STEPS: Step[] = [
  {
    icon: "bi-three-dots-vertical",
    text: (
      <>
        Tekan ikon <strong>titik tiga</strong> di pojok kanan atas Chrome
      </>
    ),
  },
  {
    icon: "bi-plus-square",
    text: (
      <>
        Pilih <strong>Tambahkan ke Layar Utama</strong> atau{" "}
        <strong>Instal aplikasi</strong>
      </>
    ),
  },
  {
    icon: "bi-phone",
    text: (
      <>
        Tekan <strong>Pasang</strong>, ikon Pasa muncul di layar utama
      </>
    ),
  },
];

const IOS_STEPS: Step[] = [
  {
    icon: "bi-box-arrow-up",
    text: (
      <>
        Tekan ikon <strong>Bagikan</strong> di bar bawah Safari
      </>
    ),
  },
  {
    icon: "bi-plus-square",
    text: (
      <>
        Gulir lalu pilih <strong>Tambahkan ke Layar Utama</strong>
      </>
    ),
  },
  {
    icon: "bi-phone",
    text: (
      <>
        Tekan <strong>Tambah</strong>, ikon Pasa muncul di layar utama
      </>
    ),
  },
];

export function PwaInstall() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [ios, setIos] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  // Daftarkan service worker, hanya di produksi.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Gagal daftar tidak boleh mengganggu situs.
    });
  }, []);

  useEffect(() => {
    if (isStandalone()) return;
    setIos(isIos());

    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
    const dismissedRecently =
      dismissedAt > 0 &&
      Date.now() - dismissedAt < DISMISS_DAYS * 24 * 60 * 60 * 1000;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    if (!dismissedRecently && isMobile) {
      // Muncul sebentar sesudah halaman tenang, tidak menyergap.
      const timer = window.setTimeout(() => setVisible(true), 2500);
      return () => window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setVisible(false);
      setInstallPrompt(null);
    };
    const onOpenGuide = () => {
      if (isStandalone()) return;
      setIos(isIos());
      setShowSteps(true);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener(OPEN_INSTALL_GUIDE_EVENT, onOpenGuide);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener(OPEN_INSTALL_GUIDE_EVENT, onOpenGuide);
    };
  }, []);

  const dismiss = useCallback(() => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  }, []);

  const installNow = useCallback(async () => {
    if (!installPrompt) {
      setShowSteps(true);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (choice.outcome === "accepted") {
      setVisible(false);
    } else {
      setShowSteps(true);
    }
  }, [installPrompt]);

  if (!visible || isAuthRoute(pathname)) return null;

  const steps = ios ? IOS_STEPS : ANDROID_STEPS;

  return (
    <div
      role="complementary"
      aria-label="Panduan pasang aplikasi Pasa Prelove"
      className="animate-modal-card fixed left-4 right-4 z-30 mx-auto w-[calc(100%-32px)] max-w-[480px] rounded-[20px] border border-line bg-surface-elevated p-4 shadow-2xl md:left-auto md:right-6 md:w-[360px]"
      style={{ bottom: "calc(92px + env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icons/icon-192.png"
          alt=""
          width={44}
          height={44}
          className="h-11 w-11 shrink-0 rounded-xl"
        />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-bold text-ink">
            Pasang Pasa di layar utama
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            Buka lebih cepat seperti aplikasi, tanpa bar browser.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup panduan pasang aplikasi"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-pastel-blue"
        >
          <i className="bi bi-x-lg text-sm" aria-hidden="true" />
        </button>
      </div>

      {showSteps && (
        <ol className="mt-3 space-y-2.5">
          {steps.map((step, index) => (
            <li key={step.icon + index} className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pastel-blue text-lg text-brand-700">
                <i className={`bi ${step.icon}`} aria-hidden="true" />
              </span>
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
                {index + 1}
              </span>
              <p className="text-xs leading-relaxed text-ink">{step.text}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          onClick={installNow}
          className="flex-1 rounded-full bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <i className="bi bi-download me-1.5" aria-hidden="true" />
          Pasang Sekarang
        </button>
        {!showSteps && (
          <button
            type="button"
            onClick={() => setShowSteps(true)}
            className="rounded-full border border-line px-4 py-2.5 text-sm font-semibold text-brand-700"
          >
            Lihat caranya
          </button>
        )}
      </div>
    </div>
  );
}
