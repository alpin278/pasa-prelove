import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { isAdminRole } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mulai Jual Barang dan Pasang Kos Gratis",
  description:
    "Cara jual barang preloved dan pasang info kos gratis di Pasa Prelove Padang dalam 3 langkah, satu akun untuk penjual dan pemilik kos.",
};

const LANGKAH = {
  jual: {
    judul: "Jual Barang Preloved, Gratis",
    ringkas:
      "Barang bekas layak pakai Anda langsung tayang untuk warga Padang, pembeli menghubungi Anda lewat WhatsApp, transaksi COD tanpa biaya admin.",
    tujuanForm: "/dashboard/tambah",
    langkah: [
      {
        ikon: "bi-person-plus",
        judul: "Daftar akun gratis",
        teks: "Satu akun untuk penjual dan pemilik kos, cukup email dan nomor WhatsApp aktif.",
      },
      {
        ikon: "bi-camera",
        judul: "Foto dan isi data barang",
        teks: "Unggah foto, tulis harga, kondisi, dan kecamatan atau kelurahan barang berada.",
      },
      {
        ikon: "bi-whatsapp",
        judul: "Langsung tayang, pembeli chat Anda",
        teks: "Tidak menunggu antrean persetujuan, pembeli menghubungi WhatsApp Anda dan COD langsung.",
      },
    ],
  },
  kos: {
    judul: "Pasang Info Kos, Gratis",
    ringkas:
      "Info kos Anda mudah ditemukan mahasiswa dan pekerja di Padang, pencari kos menghubungi Anda langsung lewat WhatsApp.",
    tujuanForm: "/dashboard/kos/tambah",
    langkah: [
      {
        ikon: "bi-person-plus",
        judul: "Daftar akun gratis",
        teks: "Satu akun untuk pemilik kos dan penjual, cukup email dan nomor WhatsApp aktif.",
      },
      {
        ikon: "bi-house-door",
        judul: "Foto dan isi data kos",
        teks: "Unggah foto kamar, harga, fasilitas, alamat, dan tandai titik lokasi di peta.",
      },
      {
        ikon: "bi-whatsapp",
        judul: "Langsung tayang, pencari kos chat Anda",
        teks: "Atur sisa kamar dari dashboard, status penuh berubah otomatis, calon penghuni chat WhatsApp Anda.",
      },
    ],
  },
} as const;

export default async function MulaiPage({
  searchParams,
}: {
  searchParams: Promise<{ tujuan?: string }>;
}) {
  const [{ user, profile }, params] = await Promise.all([
    getCurrentUserAndProfile(),
    searchParams,
  ]);
  const tujuan = params.tujuan === "kos" ? "kos" : "jual";
  const isi = LANGKAH[tujuan];

  // Sudah masuk akun, langsung ke form tujuannya, tanpa langkah penjelasan.
  if (user) {
    if (isAdminRole(profile?.role ?? profile?.peran)) {
      redirect("/admin");
    }
    redirect(isi.tujuanForm);
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-10">
      <div className="rounded-[20px] bg-surface border border-line p-5 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-[14px] bg-pastel-teal text-brand-700">
            <i
              className={`bi ${tujuan === "kos" ? "bi-house-add" : "bi-bag-heart"} text-xl`}
              aria-hidden="true"
            />
          </span>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-ink">
            {isi.judul}
          </h1>
          <p className="text-sm text-muted max-w-xl mx-auto">{isi.ringkas}</p>
        </div>

        <ol className="grid gap-3 sm:grid-cols-3">
          {isi.langkah.map((langkah, idx) => (
            <li
              key={langkah.judul}
              className="rounded-[16px] bg-page border border-line p-4 space-y-2"
            >
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-[12px] bg-pastel-teal text-brand-700">
                <i className={`bi ${langkah.ikon} text-lg`} aria-hidden="true" />
              </span>
              <p className="text-[11px] uppercase tracking-widest font-semibold text-brand-700">
                Langkah {idx + 1}
              </p>
              <h2 className="font-display text-sm font-bold text-ink">
                {langkah.judul}
              </h2>
              <p className="text-xs text-muted">{langkah.teks}</p>
            </li>
          ))}
        </ol>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
          <Link
            href="/daftar"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold transition-opacity duration-150"
          >
            <i className="bi bi-person-plus" aria-hidden="true" />
            <span>Daftar Gratis</span>
          </Link>
          <Link
            href={`/masuk?next=${encodeURIComponent(isi.tujuanForm)}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[12px] border border-line text-sm font-semibold text-ink hover:border-brand-500"
          >
            <span>Sudah Punya Akun, Masuk</span>
          </Link>
        </div>

        <p className="text-xs text-muted text-center">
          Pembeli dan pencari kos tidak perlu akun, cukup jelajahi barang dan
          kos lalu hubungi penjual atau pemiliknya lewat WhatsApp.
        </p>
      </div>
    </div>
  );
}
