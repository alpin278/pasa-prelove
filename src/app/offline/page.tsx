import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sedang Offline",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-pastel-blue text-3xl text-brand-700">
        <i className="bi bi-wifi-off" aria-hidden="true" />
      </span>
      <h1 className="mt-5 font-display text-2xl font-bold text-ink">
        Sedang offline
      </h1>
      <p className="mt-2 text-sm text-muted">
        Koneksi internetnya lagi putus. Halaman yang sudah pernah dibuka tetap
        bisa dilihat, sisanya menunggu sinyal kembali.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
      >
        Coba ke Beranda
      </Link>
    </div>
  );
}
