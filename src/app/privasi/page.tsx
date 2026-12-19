import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Kebijakan Privasi Pasa Prelove, marketplace barang preloved dan info kos Kota Padang. Data apa yang dikumpulkan, siapa yang bisa melihatnya, dan hak pengguna atas datanya.",
  alternates: {
    canonical: `${SITE_URL}/privasi`,
  },
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
      <div className="text-sm text-muted leading-relaxed space-y-2">
        {children}
      </div>
    </section>
  );
}

export default function PrivasiPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="rounded-[24px] bg-surface border border-line p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <span className="w-12 h-12 rounded-[14px] bg-pastel-teal text-brand-700 inline-flex items-center justify-center shrink-0">
            <i className="bi bi-shield-lock text-xl" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
              Kebijakan Privasi
            </h1>
            <p className="text-xs sm:text-sm text-muted">
              Berlaku sejak 19 Desember 2026.
            </p>
          </div>
        </div>

        <p className="text-sm text-muted leading-relaxed">
          Pasa Prelove adalah marketplace barang preloved dan info kos khusus
          Kota Padang. Penjual dan pemilik kos wajib punya akun, pembeli bisa
          menjelajah tanpa akun. Transaksi berlangsung di luar platform lewat
          WhatsApp dan COD, Pasa Prelove tidak memproses pembayaran jual beli.
          Halaman ini menjelaskan data apa yang kami kumpulkan, untuk apa,
          siapa yang bisa melihatnya, dan hak kamu atas data itu.
        </p>

        <Section title="Data yang dikumpulkan">
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Akun penjual dan pemilik kos: nama, email, kata sandi yang
              dikelola Supabase Auth, nomor WhatsApp, dan kecamatan.
            </li>
            <li>
              Barang yang dipasang: foto, judul, kategori, harga, kondisi,
              deskripsi, kecamatan, dan kelurahan.
            </li>
            <li>
              Kos yang dipasang: foto, nama kos, tipe, harga, nomor WhatsApp,
              jumlah kamar, kecamatan, kelurahan, alamat, titik peta,
              fasilitas, dan deskripsi.
            </li>
            <li>
              Rating: nilai dan ulasan yang diberikan pembeli sesudah
              transaksi memakai kode sekali pakai dari penjual.
            </li>
            <li>
              Saran: isi saran, nama dan kontak bila kamu mengisinya, keduanya
              opsional.
            </li>
            <li>
              Donasi sukarela: nama atau anonim, nominal, pesan, dan status
              verifikasi dari Saweria, Sociabuzz, atau QRIS.
            </li>
            <li>
              Kebiasaan menjelajah: kategori, kecamatan, dan kata pencarian
              yang disimpan di cookie <code>pasa-prefs</code> selama 30 hari
              untuk rekomendasi, serta pencatatan klik tombol WhatsApp.
            </li>
            <li>
              Lokasi perangkat hanya dipakai bila kamu menekan fitur lokasi
              pada form atau peta kos, dan hanya untuk mengisi titik kos itu.
            </li>
          </ul>
        </Section>

        <Section title="Siapa yang bisa melihat data">
          <p>
            Foto, judul, harga, deskripsi, kecamatan, dan kelurahan barang
            serta kos tampil publik supaya pembeli dan pencari kos bisa
            menemukannya. Alamat dan titik peta kos juga tampil publik karena
            memang kamu pasang untuk ditemukan penyewa, jadi pasanglah titik
            yang memang boleh diketahui umum.
          </p>
          <p>
            Nomor WhatsApp penjual dan pemilik kos dipakai untuk tautan chat
            wa.me supaya pembeli bisa menghubungimu langsung. Email dan kata
            sandi tidak ditampilkan ke publik. Pengelola dapat melihat data
            akun dan listing untuk moderasi, keamanan, dan menindaklanjuti
            laporan.
          </p>
        </Section>

        <Section title="Cookie dan penyimpanan browser">
          <p>
            Cookie sesi Supabase dipakai supaya kamu tetap masuk akun. Cookie{" "}
            <code>pasa-prefs</code> menyimpan kebiasaan menjelajah selama 30
            hari untuk rekomendasi, cookie ini bukan cookie wajib dan bisa
            kamu hapus kapan saja lewat pengaturan browser. Keranjang minat,
            banner pasang aplikasi, dan pilihan lapisan peta disimpan di
            penyimpanan browser perangkatmu sendiri. Pasa Prelove tidak
            memakai cookie iklan atau analitik pelacakan lintas situs.
          </p>
        </Section>

        <Section title="Penyimpanan dan pihak ketiga">
          <p>
            Data akun, database, dan foto disimpan di Supabase, situsnya
            dihosting di Vercel. Pencarian alamat memakai Photon
            OpenStreetMap, ubin peta dari OpenStreetMap dan Esri, tautan
            lokasi membuka Google Maps, percakapan transaksi terjadi di
            WhatsApp, dan donasi sukarela diproses Saweria, Sociabuzz, atau
            QRIS. Masing masing pihak itu punya kebijakan privasinya sendiri
            untuk data yang mereka terima.
          </p>
          <p>
            Kami tidak menjual data pribadi pengguna. Data hanya dibagikan
            sejauh yang dibutuhkan supaya layanan berjalan, atau bila diminta
            oleh hukum yang berlaku.
          </p>
        </Section>

        <Section title="Hak kamu atas data">
          <p>
            Kamu bisa mengakses dan mengubah data profilmu, mengubah atau
            menghapus barang dan kos yang kamu pasang, kapan saja dari
            dashboard. Untuk meminta hapus akun beserta data pribadimu,
            hubungi pengelola lewat WhatsApp bisnis{" "}
            <a
              href="https://wa.me/6285121993627"
              className="text-brand-700 font-semibold hover:underline"
            >
              0851 2199 3627
            </a>{" "}
            dari nomor yang terdaftar, permintaan akan diverifikasi dulu
            supaya akun orang lain tidak ikut terhapus. Sebagian catatan
            seperti log keamanan dan catatan donasi dapat dipertahankan
            sejauh dibutuhkan untuk keamanan dan pembukuan.
          </p>
        </Section>

        <Section title="Keamanan dan perubahan kebijakan">
          <p>
            Kata sandi dikelola Supabase Auth dan tidak kami simpan sebagai
            teks biasa. Tetap jaga kerahasiaan kata sandi dan kode rating
            transaksimu, jangan berikan kode OTP atau kata sandi ke siapa pun
            termasuk yang mengaku pengelola.
          </p>
          <p>
            Kebijakan ini dapat berubah mengikuti perkembangan layanan.
            Perubahan penting akan diumumkan di situs{" "}
            <a
              href="https://pasaprelove.my.id"
              className="text-brand-700 font-semibold hover:underline"
            >
              pasaprelove.my.id
            </a>
            , dan tanggal berlakunya diperbarui di halaman ini. Pertanyaan
            soal privasi bisa disampaikan ke WhatsApp bisnis 0851 2199 3627.
          </p>
          <p>
            Baca juga{" "}
            <Link
              href="/syarat"
              className="text-brand-700 font-semibold hover:underline"
            >
              Syarat Layanan
            </Link>
            .
          </p>
        </Section>
      </div>
    </div>
  );
}
