import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  SITE_URL,
  formatRupiah,
  formatTanggalId,
} from "@/lib/constants";
import {
  KOS_FACILITY_MAP,
  formatKosAvailability,
  getCampusShortLabel,
  getKosTypeBadgeClass,
  getKosTypeLabel,
  kosMapEmbedUrl,
  kosMapOpenUrl,
  kosWhatsAppUrl,
  relativeUpdatedLabel,
} from "@/lib/kos";
import { getKosBySlug, resolveKosPhotoUrl } from "@/lib/kosQueries";
import { ListingGallery } from "@/components/ListingGallery";
import { AvatarInisial } from "@/components/ui/AvatarInisial";
import { KosReportButton } from "@/components/kos/KosReportButton";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const kos = await getKosBySlug(slug);

  if (!kos) {
    return { title: "Info Kos Tidak Ditemukan" };
  }

  const cover = kos.photos[0] ? resolveKosPhotoUrl(kos.photos[0]) : undefined;
  const pageTitle = `${kos.title} — ${formatRupiah(kos.price_monthly)}/bulan`;
  const cleanDesc = kos.description.replace(/\s+/g, " ").trim();
  const pageDesc =
    cleanDesc.length >= 40
      ? cleanDesc.slice(0, 158)
      : `${getKosTypeLabel(kos.kos_type)} di ${kos.kecamatan}, Kota Padang, dekat ${getCampusShortLabel(
          kos.nearest_campus
        )}. Harga ${formatRupiah(kos.price_monthly)}/bulan.`;
  const canonicalUrl = `${SITE_URL}/kos/${kos.slug}`;

  return {
    title: pageTitle,
    description: pageDesc,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: canonicalUrl,
      siteName: "Pasa Prelove",
      title: pageTitle,
      description: pageDesc,
      images: cover
        ? [{ url: cover, alt: kos.title }]
        : [
            {
              url: "/opengraph-image",
              width: 1200,
              height: 630,
              alt: kos.title,
            },
          ],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: pageDesc,
      images: cover ? [cover] : ["/twitter-image"],
    },
  };
}

export default async function DetailKosPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const kos = await getKosBySlug(slug);

  if (!kos) {
    notFound();
  }

  const galleryImages = kos.photos.map((photo, idx) => ({
    id: `${kos.id}-photo-${idx}`,
    listing_id: kos.id,
    url: resolveKosPhotoUrl(photo),
    urutan: idx,
  }));

  const isAvailable = kos.status === "tersedia";
  const availabilityLabel = formatKosAvailability(kos);
  const canonicalUrl = `${SITE_URL}/kos/${kos.slug}`;
  const waUrl = kosWhatsAppUrl(kos, canonicalUrl, { full: !isAvailable });
  const embedMapUrl = kosMapEmbedUrl(kos);
  const openMapUrl = kosMapOpenUrl(kos);

  const facilityItems = kos.facilities
    .map((key) => KOS_FACILITY_MAP[key])
    .filter(Boolean);

  const kosJsonLd = {
    "@context": "https://schema.org",
    "@type": "Accommodation",
    name: kos.title,
    description:
      kos.description ||
      `${getKosTypeLabel(kos.kos_type)} di ${kos.kecamatan}, Kota Padang.`,
    url: canonicalUrl,
    image: galleryImages.map((img) => img.url),
    address: {
      "@type": "PostalAddress",
      streetAddress: kos.address,
      addressLocality: kos.kecamatan,
      addressRegion: "Sumatera Barat",
      addressCountry: "ID",
    },
    ...(kos.latitude !== null && kos.longitude !== null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: kos.latitude,
            longitude: kos.longitude,
          },
        }
      : {}),
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(kosJsonLd) }}
      />

      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs text-muted flex flex-wrap items-center gap-1.5"
      >
        <Link href="/" className="hover:text-brand-700">
          Beranda
        </Link>
        <span>/</span>
        <Link href="/kos" className="hover:text-brand-700">
          Info Kos
        </Link>
        <span>/</span>
        <span className="text-ink truncate max-w-[240px]">{kos.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Galeri Foto */}
        <div className="lg:col-span-7">
          <ListingGallery images={galleryImages} judul={kos.title} />
        </div>

        {/* Informasi Utama & Pemilik */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-surface border border-line rounded-[20px] p-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getKosTypeBadgeClass(
                  kos.kos_type
                )}`}
              >
                {getKosTypeLabel(kos.kos_type)}
              </span>
              {isAvailable ? (
                <span className="px-2.5 py-1 rounded-full bg-pastel-green text-ink text-xs font-semibold">
                  {availabilityLabel ?? "Tersedia"}
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-line text-muted text-xs font-semibold">
                  Penuh
                </span>
              )}
            </div>

            <div>
              <p className="font-display text-3xl font-extrabold text-brand-700 tabular-nums">
                {formatRupiah(kos.price_monthly)}
                <span className="text-sm font-medium text-muted">/bulan</span>
              </p>
              <h1 className="font-display text-xl font-bold text-ink mt-1">
                {kos.title}
              </h1>
            </div>

            <div className="space-y-2 text-xs text-muted pt-3 border-t border-line">
              <p className="flex items-start gap-2">
                <i
                  className="bi bi-geo-alt text-brand-700 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="text-ink">
                  {kos.address}, {kos.kecamatan}, Kota Padang
                </span>
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <p className="flex items-center gap-1.5">
                  <i
                    className="bi bi-mortarboard text-brand-700"
                    aria-hidden="true"
                  />
                  <span>Dekat {getCampusShortLabel(kos.nearest_campus)}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <i
                    className="bi bi-droplet text-brand-700"
                    aria-hidden="true"
                  />
                  <span>
                    Kamar Mandi {kos.bathroom === "dalam" ? "Dalam" : "Luar"}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <i
                    className="bi bi-lightning-charge text-brand-700"
                    aria-hidden="true"
                  />
                  <span>
                    Listrik{" "}
                    {kos.electricity === "termasuk" ? "Termasuk" : "Token"}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <i
                    className="bi bi-clock text-brand-700"
                    aria-hidden="true"
                  />
                  <span>Diperbarui {formatTanggalId(kos.updated_at)}</span>
                </p>
              </div>
            </div>

            {/* Kotak Ketersediaan Kamar */}
            <div className="rounded-[12px] bg-page border border-line p-3.5 space-y-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <i
                  className={`bi ${isAvailable ? "bi-door-open" : "bi-door-closed"} text-brand-700`}
                  aria-hidden="true"
                />
                <span>
                  {availabilityLabel ??
                    (isAvailable ? "Kamar tersedia" : "Kamar penuh")}
                </span>
              </p>
              <p className="text-[11px] text-muted">
                {kos.rooms_total
                  ? `${kos.rooms_total} kamar total. `
                  : ""}
                {relativeUpdatedLabel(kos.availability_updated_at)}
                {kos.rooms_available === null ||
                kos.rooms_available === undefined
                  ? ". Pemilik belum mengisi sisa kamar, tanyakan langsung via WhatsApp."
                  : ""}
              </p>
            </div>

            {/* Tombol WhatsApp Utama */}
            <div className="space-y-2.5 pt-1">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold transition-opacity duration-150"
              >
                <i className="bi bi-whatsapp text-base" aria-hidden="true" />
                <span>
                  {isAvailable
                    ? "Chat Pemilik via WhatsApp"
                    : "Tanya Kamar Berikutnya"}
                </span>
              </a>

              <KosReportButton kosId={kos.id} kosTitle={kos.title} />
            </div>
          </div>

          {/* Kartu Pemilik */}
          {kos.owner && (
            <div className="bg-surface border border-line rounded-[20px] p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AvatarInisial
                  nama={kos.owner.nama}
                  fotoUrl={kos.owner.foto_url}
                  size="md"
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                    Pemilik / Pengelola Kos
                  </p>
                  <p className="font-display font-bold text-ink truncate">
                    {kos.owner.nama}
                  </p>
                  <p className="text-xs text-muted">
                    <i className="bi bi-geo-alt mr-1" aria-hidden="true" />
                    {kos.owner.kecamatan} • Bergabung{" "}
                    {formatTanggalId(kos.owner.dibuat_pada)}
                  </p>
                </div>
              </div>
              <Link
                href={`/penjual/${kos.owner.id}`}
                className="px-3.5 py-2 rounded-[12px] border border-line text-xs font-semibold text-brand-700 hover:opacity-80 transition-opacity duration-150 shrink-0"
              >
                Lihat Profil
              </Link>
            </div>
          )}

          {/* Tips Survei Kos */}
          <div className="rounded-[16px] bg-pastel-green/70 border border-line p-4 text-xs text-ink space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <i
                className="bi bi-shield-check text-brand-700"
                aria-hidden="true"
              />
              <span>Tips Aman Cari Kos di Padang</span>
            </p>
            <p className="text-muted">
              Survei lokasi dan kamar secara langsung sebelum membayar DP atau
              sewa bulanan, serta pastikan kecocokan fasilitas dan aturan kos.
            </p>
          </div>
        </div>
      </div>

      {/* Fasilitas Kos */}
      <section className="bg-surface border border-line rounded-[20px] p-5 md:p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-ink">
          Fasilitas & Spesifikasi
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          <div className="flex items-center gap-2.5 p-3 rounded-[12px] bg-page border border-line">
            <span className="w-8 h-8 rounded-[10px] bg-pastel-teal text-brand-700 flex items-center justify-center shrink-0">
              <i className="bi bi-droplet" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-muted">Kamar Mandi</p>
              <p className="text-xs font-semibold text-ink">
                {kos.bathroom === "dalam" ? "Dalam" : "Luar"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 p-3 rounded-[12px] bg-page border border-line">
            <span className="w-8 h-8 rounded-[10px] bg-pastel-teal text-brand-700 flex items-center justify-center shrink-0">
              <i className="bi bi-lightning-charge" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-muted">Listrik</p>
              <p className="text-xs font-semibold text-ink">
                {kos.electricity === "termasuk"
                  ? "Termasuk Sewa"
                  : "Token Sendiri"}
              </p>
            </div>
          </div>

          {facilityItems.map((fac) => (
            <div
              key={fac.key}
              className="flex items-center gap-2.5 p-3 rounded-[12px] bg-page border border-line"
            >
              <span className="w-8 h-8 rounded-[10px] bg-pastel-teal text-brand-700 flex items-center justify-center shrink-0">
                <i className={`bi ${fac.icon}`} aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold text-ink truncate">
                {fac.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Deskripsi & Aturan Kos */}
      {(kos.description || kos.rules) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {kos.description && (
            <section className="bg-surface border border-line rounded-[20px] p-5 md:p-6 space-y-2">
              <h2 className="font-display text-lg font-bold text-ink">
                Deskripsi Kos
              </h2>
              <p className="text-sm text-ink whitespace-pre-line leading-relaxed">
                {kos.description}
              </p>
            </section>
          )}

          {kos.rules && (
            <section className="bg-surface border border-line rounded-[20px] p-5 md:p-6 space-y-2">
              <h2 className="font-display text-lg font-bold text-ink">
                Aturan Kos
              </h2>
              <p className="text-sm text-ink whitespace-pre-line leading-relaxed">
                {kos.rules}
              </p>
            </section>
          )}
        </div>
      )}

      {/* Peta Lokasi Google Maps */}
      <section className="bg-surface border border-line rounded-[20px] p-5 md:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Lokasi Kos
            </h2>
            <p className="text-xs text-muted">
              {kos.address}, {kos.kecamatan}, Kota Padang
            </p>
          </div>
          <a
            href={openMapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[12px] border border-line text-xs sm:text-sm font-semibold text-brand-700 hover:border-brand-500 transition-colors duration-150 shrink-0"
          >
            <i className="bi bi-map" aria-hidden="true" />
            <span>Buka di Google Maps</span>
          </a>
        </div>

        <div className="overflow-hidden rounded-[16px] border border-line bg-page">
          <iframe
            title={`Peta lokasi ${kos.title}`}
            src={embedMapUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-[320px] border-0 block"
          />
        </div>
      </section>
    </div>
  );
}
