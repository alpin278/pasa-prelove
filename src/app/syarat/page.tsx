import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Syarat Layanan",
  description:
    "Syarat Layanan Pasa Prelove, marketplace barang preloved dan info kos Kota Padang. Aturan pasang barang dan kos, transaksi WhatsApp dan COD, rating, dan donasi sukarela.",
  alternates: {
    canonical: `${SITE_URL}/syarat`,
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

export default function SyaratPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="rounded-[24px] bg-surface border border-line p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <span className="w-12 h-12 rounded-[14px] bg-pastel-teal text-brand-700 inline-flex items-center justify-center shrink-0">
            <i className="bi bi-file-text text-xl" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
              Syarat Layanan
            </h1>
            <p className="text-xs sm:text-sm text-muted">
              Berlaku sejak 19 Desember 2026.
            </p>
          </div>
        </div>

        <p className="text-sm text-muted leading-relaxed">
          Pasa Prelove adalah platform penghubung penjual barang preloved,
          pemilik kos, pembeli, dan pencari kos di Kota Padang. Semua tier
          saat ini gratis, tanpa komisi dan tanpa biaya admin untuk pasang
          barang maupun kos. Dengan memakai situs pasaprelove.my.id, kamu
          menyetujui syarat di halaman ini.
        </p>

        <Section title="Akun dan pengguna">
          <p>
            Pembeli dan pencari kos bisa menjelajah tanpa akun. Penjual dan
            pemilik kos wajib mendaftar dengan data yang benar, termasuk nomor
            WhatsApp yang aktif, karena nomor itu yang dihubungi pembeli.
            Jaga kerahasiaan kata sandimu, aktivitas dari akunmu adalah
            tanggung jawabmu. Layanan ini untuk pengguna dewasa, pengguna di
            bawah umur memakai layanan dengan pendampingan orang tua atau
            wali, terutama saat bertransaksi dan menerbitkan nomor kontak.
          </p>
        </Section>

        <Section title="Pasang barang dan kos">
          <p>
            Listing langsung tayang tanpa antrean persetujuan. Isi foto, harga,
            kondisi, dan lokasi sejujur jujurnya, foto harus milikmu atau
            kamu punya hak memakainya, dan dengan memasangnya kamu memberi
            izin ke Pasa Prelove menampilkannya di platform. Perbarui atau
            hapus listing yang sudah terjual, penuh, atau berubah, supaya
            pencari tidak menghubungi untuk barang yang sudah tidak ada.
          </p>
          <p>
            Dilarang memasang barang ilegal, barang curian, obat dan zat
            terlarang, senjata, barang palsu yang mengaku asli, konten
            dewasa, serta listing penipuan, harga umpan, dan spam. Pengelola
            dapat menurunkan listing yang melanggar dan menonaktifkan akun
            yang berulang melanggar, tanpa pemberitahuan lebih dulu bila
            pelanggarannya jelas.
          </p>
        </Section>

        <Section title="Transaksi di luar platform">
          <p>
            Pasa Prelove hanya mempertemukan, transaksi dan pembayaran
            berlangsung langsung antara pembeli dan penjual atau pemilik kos
            lewat WhatsApp dan COD. Kami tidak menerima uang transaksi, tidak
            menahan dana, dan tidak menjadi pihak dalam jual beli atau sewa
            kos itu, jadi kesepakatan, pembayaran, pengembalian dana, dan
            sengketa adalah urusan kedua pihak yang bertransaksi.
          </p>
          <p>
            COD dan melihat barang langsung dapat mengurangi risiko, tetapi
            tidak menjamin transaksi bebas masalah. Periksa barang sebelum
            membayar, bertemu di tempat yang ramai dan terang, jangan transfer
            di muka ke orang yang belum kamu kenal, dan waspadai harga yang
            terlalu murah untuk jadi kenyataan.
          </p>
        </Section>

        <Section title="Rating penjual">
          <p>
            Rating hanya bisa diberikan sesudah transaksi memakai kode sekali
            pakai dari penjual saat menandai barang terjual, satu kode untuk
            satu rating, dan penjual tidak bisa merating dirinya sendiri.
            Rating adalah ulasan berkode transaksi dari pembeli, bukan jaminan
            pengelola atas kualitas barang atau kejujuran penjual. Rating yang
            mengandung kata kasar, data pribadi, atau terbukti palsu dapat
            dihapus pengelola.
          </p>
        </Section>

        <Section title="Donasi sukarela">
          <p>
            Donasi lewat Saweria, Sociabuzz, dan QRIS bersifat sukarela untuk
            mendukung biaya server dan pengembangan, bukan pembayaran barang,
            kos, atau layanan berbayar. Donasi yang sudah terkirim mengikuti
            ketentuan kanal donasi masing masing dan pada dasarnya tidak dapat
            ditarik kembali. Nama donatur tampil di Papan Dukungan hanya
            sesudah terverifikasi, atau tampil anonim bila kamu memilih
            anonim.
          </p>
        </Section>

        <Section title="Biaya dan perubahan layanan">
          <p>
            Pasang barang dan kos saat ini gratis untuk semua tier. Bila suatu
            hari ada fitur berbayar, harganya akan diumumkan lebih dulu di
            situs sebelum berlaku, dan listing yang sudah tayang tidak
            dikenai biaya mundur. Pengelola dapat mengubah, menambah, atau
            menghentikan fitur demi keamanan dan keberlangsungan layanan.
          </p>
        </Section>

        <Section title="Tanggung jawab dan kontak">
          <p>
            Pengelola berusaha menjaga situs berjalan dan listing bersih,
            tetapi tidak menjamin setiap listing akurat, tersedia, atau bebas
            dari ulah pihak ketiga. Sejauh diizinkan hukum, pengelola tidak
            bertanggung jawab atas kerugian dari transaksi di luar platform.
            Laporan listing bermasalah, permintaan hapus akun dan data, serta
            pertanyaan lain sampaikan ke WhatsApp bisnis{" "}
            <a
              href="https://wa.me/6285121993627"
              className="text-brand-700 font-semibold hover:underline"
            >
              0851 2199 3627
            </a>{" "}
            atau lewat tombol Kirim Saran di situs{" "}
            <a
              href="https://pasaprelove.my.id"
              className="text-brand-700 font-semibold hover:underline"
            >
              pasaprelove.my.id
            </a>
            .
          </p>
          <p>
            Syarat ini dapat berubah, perubahan penting diumumkan di situs dan
            tanggal berlakunya diperbarui di halaman ini. Baca juga{" "}
            <Link
              href="/privasi"
              className="text-brand-700 font-semibold hover:underline"
            >
              Kebijakan Privasi
            </Link>
            .
          </p>
        </Section>
      </div>
    </div>
  );
}
