"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Menjaga posisi gulir saat filter mengubah URL.
 *
 * Opsi scroll false pada router.push belum cukup, karena halaman hasil
 * yang lebih pendek dan pergantian isi server bisa membuat browser
 * kehilangan jangkar gulir lalu melompat ke atas. Posisi dicatat tepat
 * sebelum navigasi, lalu dipulihkan sesudah filter baru tampil.
 */
export function usePreserveScrollOnChange(changeKey: string) {
  const scrollYRef = useRef<number | null>(null);

  const captureScroll = useCallback(() => {
    scrollYRef.current = window.scrollY;
  }, []);

  useEffect(() => {
    if (scrollYRef.current === null) return;

    const targetY = scrollYRef.current;
    scrollYRef.current = null;

    const restore = () => {
      window.scrollTo({
        top: targetY,
        left: window.scrollX,
        behavior: "instant" as ScrollBehavior,
      });
    };

    const frame = window.requestAnimationFrame(() => {
      restore();
      window.requestAnimationFrame(restore);
    });
    const timer = window.setTimeout(restore, 80);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [changeKey]);

  return captureScroll;
}
