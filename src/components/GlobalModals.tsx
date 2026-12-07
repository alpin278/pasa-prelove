"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { LeaderboardEntry } from "@/lib/types";
import { WELCOME_STORAGE_KEY } from "@/lib/constants";

const LazyWelcomeModal = dynamic(
  () => import("@/components/WelcomeModal").then((m) => m.WelcomeModal),
  { ssr: false }
);

const LazySupportModal = dynamic(
  () => import("@/components/SupportExperience").then((m) => m.SupportModal),
  { ssr: false }
);

const LazyGlobalDonationConfirmModal = dynamic(
  () =>
    import("@/components/SupportExperience").then(
      (m) => m.GlobalDonationConfirmModal
    ),
  { ssr: false }
);

const LazyQrisZoomModal = dynamic(
  () => import("@/components/SupportExperience").then((m) => m.QrisZoomModal),
  { ssr: false }
);

const LazyFeedbackModal = dynamic(
  () => import("@/components/FeedbackModal").then((m) => m.FeedbackModal),
  { ssr: false }
);

/**
 * Memuat modal-modal global secara dinamis (lazy) hanya saat dibutuhkan
 * agar bundle awal dan Total Blocking Time (TBT) tetap minimal.
 */
export function GlobalModals({
  leaderboard,
}: {
  leaderboard: LeaderboardEntry[];
}) {
  const [mountWelcome, setMountWelcome] = useState(false);
  const [mountSupport, setMountSupport] = useState(false);
  const [mountFeedback, setMountFeedback] = useState(false);

  useEffect(() => {
    // Tunda pengecekan modal sambutan hingga sesudah paint pertama agar LCP/TBT tidak terblokir
    const timer = window.setTimeout(() => {
      try {
        if (!window.localStorage.getItem(WELCOME_STORAGE_KEY)) {
          setMountWelcome(true);
        }
      } catch {
        setMountWelcome(true);
      }
    }, 800);

    const onOpenWelcome = () => {
      if (!mountWelcome) {
        setMountWelcome(true);
        window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent("pasa:open-welcome-modal"));
        }, 60);
      }
    };

    const onOpenSupport = (ev: Event) => {
      if (!mountSupport) {
        setMountSupport(true);
        window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent(ev.type));
        }, 80);
      }
    };

    const onOpenFeedback = () => {
      if (!mountFeedback) {
        setMountFeedback(true);
        window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent("pasa:open-feedback-modal"));
        }, 80);
      }
    };

    window.addEventListener("pasa:open-welcome-modal", onOpenWelcome);
    window.addEventListener("pasa:open-support-modal", onOpenSupport);
    window.addEventListener("pasa:open-qris-modal", onOpenSupport);
    window.addEventListener("pasa:open-donation-confirm", onOpenSupport);
    window.addEventListener("pasa:open-feedback-modal", onOpenFeedback);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pasa:open-welcome-modal", onOpenWelcome);
      window.removeEventListener("pasa:open-support-modal", onOpenSupport);
      window.removeEventListener("pasa:open-qris-modal", onOpenSupport);
      window.removeEventListener("pasa:open-donation-confirm", onOpenSupport);
      window.removeEventListener("pasa:open-feedback-modal", onOpenFeedback);
    };
  }, [mountFeedback, mountSupport, mountWelcome]);

  return (
    <>
      {mountWelcome && <LazyWelcomeModal />}
      {mountSupport && (
        <>
          <LazySupportModal leaderboard={leaderboard} />
          <LazyGlobalDonationConfirmModal />
          <LazyQrisZoomModal />
        </>
      )}
      {mountFeedback && <LazyFeedbackModal />}
    </>
  );
}
