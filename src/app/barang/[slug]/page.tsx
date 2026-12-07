import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getListingBySlug, getSellerReviews } from "@/lib/queries";
import {
  formatRatingScore,
  formatRupiah,
  formatTanggalId,
  getEffectiveStatus,
  getRemainingDays,
  SITE_URL,
} from "@/lib/constants";
import { ListingGallery } from "@/components/ListingGallery";
import { WhatsappButton } from "@/components/WhatsappButton";
import { StarRatingBadge } from "@/components/StarRatingBadge";
import { DetailRatingSection } from "@/components/DetailRatingSection";
import { SaveToCartButton } from "@/components/SaveToCartButton";
import { HabitListingTracker } from "@/components/HabitListingTracker";
import { AvatarInisial } from "@/components/ui/AvatarInisial";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);

  if (!listing) {
    return { title: "Barang Tidak Ditemukan" };
  }

  const cover = listing.images?.[0]?.url;
  const pageTitle = `${listing.judul} — ${formatRupiah(listing.harga)}`;
  const cleanDesc = listing.deskripsi.replace(/\s+/g, " ").trim();
  const pageDesc =
    cleanDesc.length >= 40
      ? cleanDesc.slice(0, 158)
      : `${listing.kondisi} di ${listing.kecamatan}, Kota Padang. ${cleanDesc}`;
  const canonicalUrl = `${SITE_URL}/barang/${listing.slug}`;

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
        ? [{ url: cover, alt: listing.judul }]
        : [
            {
              url: "/opengraph-image",
              width: 1200,
              height: 630,
              alt: listing.judul,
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

export default async function DetailBarangPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);

  if (!listing) {
    notFound();
  }

  const sellerReviews = await getSellerReviews(listing.seller_id, 6);

  const effectiveStatus = getEffectiveStatus(
    listing.status,
    listing.tayang_sampai
  );
  const remainingDays = getRemainingDays(listing.tayang_sampai);
  const isAvailable = effectiveStatus === "aktif";

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.judul,
    description: listing.deskripsi,
    url: `${SITE_URL}/barang/${listing.slug}`,
    image: (listing.images ?? []).map((img) => img.url),
    itemCondition:
      listing.kondisi === "Baru"
        ? "https://schema.org/NewCondition"
        : "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/barang/${listing.slug}`,
      price: listing.harga,
      priceCurrency: "IDR",
      itemCondition:
        listing.kondisi === "Baru"
          ? "https://schema.org/NewCondition"
          : "https://schema.org/UsedCondition",
      availability: isAvailable
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      ...(listing.seller
        ? {
            seller: {
              "@type": "Person",
              name: listing.seller.nama,
            },
          }
        : {}),
    },
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <HabitListingTracker
        categorySlug={listing.category?.slug}
        kecamatan={listing.kecamatan}
        judul={listing.judul}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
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
        <Link href="/jelajah" className="hover:text-brand-700">
          Jelajah
        </Link>
        {listing.category && (
          <>
            <span>/</span>
            <Link
              href={`/jelajah?kategori=${encodeURIComponent(listing.category.slug)}`}
              className="hover:text-brand-700"
            >
              {listing.category.nama}
            </Link>
          </>
        )}
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Galeri Foto (foto pertama priority) */}
        <div className="lg:col-span-7">
          <ListingGallery images={listing.images ?? []} judul={listing.judul} />
        </div>

        {/* Informasi Barang & Penjual */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-surface border border-line rounded-[20px] p-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-full bg-pastel-teal text-brand-700 text-xs font-semibold">
                {listing.kondisi}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-pastel-blue text-ink text-xs font-semibold">
                {listing.bisa_nego ? "Bisa Nego" : "Harga Pas"}
              </span>
              {!isAvailable && (
                <span className="px-2.5 py-1 rounded-full bg-danger/15 text-danger text-xs font-semibold uppercase">
                  {effectiveStatus === "terjual" ? "Sudah Terjual" : effectiveStatus}
                </span>
              )}
            </div>

            <div>
              <p className="font-display text-3xl font-extrabold text-brand-700 tabular-nums">
                {formatRupiah(listing.harga)}
              </p>
              <h1 className="font-display text-xl font-bold text-ink mt-1">
                {listing.judul}
              </h1>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-muted pt-2 border-t border-line">
              <div>
                <i className="bi bi-geo-alt mr-1" aria-hidden="true" />
                {listing.kecamatan}, Padang
              </div>
              <div>
                <i className="bi bi-tag mr-1" aria-hidden="true" />
                {listing.category?.nama ?? "Umum"}
              </div>
              <div>
                <i className="bi bi-clock mr-1" aria-hidden="true" />
                Tayang {formatTanggalId(listing.dibuat_pada)}
              </div>
              {isAvailable && (
                <div>
                  <i className="bi bi-calendar-check mr-1" aria-hidden="true" />
                  Sisa {remainingDays} hari
                </div>
              )}
            </div>

            {isAvailable ? (
              <div className="space-y-2.5">
                <WhatsappButton
                  listingId={listing.id}
                  categorySlug={listing.category?.slug}
                  kecamatan={listing.kecamatan}
                  judul={listing.judul}
                />
                <SaveToCartButton
                  variant="button"
                  item={{
                    id: listing.id,
                    slug: listing.slug,
                    judul: listing.judul,
                    harga: listing.harga,
                    kondisi: listing.kondisi,
                    kecamatan: listing.kecamatan,
                    coverUrl: listing.images?.[0]?.url ?? null,
                    sellerId: listing.seller_id,
                    sellerNama: listing.seller?.nama ?? "Penjual",
                  }}
                />
              </div>
            ) : (
              <div className="p-3 rounded-[12px] bg-page border border-line text-sm text-center text-muted">
                Barang ini sudah{" "}
                {effectiveStatus === "terjual" ? "terjual" : "tidak aktif"}.
              </div>
            )}
          </div>

          {/* Info Penjual dengan Rata-rata Rating */}
          {listing.seller && (
            <div className="bg-surface border border-line rounded-[20px] p-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AvatarInisial
                  nama={listing.seller.nama}
                  fotoUrl={listing.seller.foto_url}
                  size="md"
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-xs uppercase tracking-wider text-muted font-semibold">
                    Penjual
                  </p>
                  <p className="font-display font-bold text-ink truncate">
                    {listing.seller.nama}
                  </p>
                  <StarRatingBadge
                    avgRating={listing.seller.avg_rating}
                    ratingCount={listing.seller.rating_count}
                    size="md"
                  />
                  <p className="text-xs text-muted">
                    <i className="bi bi-geo-alt mr-1" aria-hidden="true" />
                    {listing.seller.kecamatan} • Bergabung{" "}
                    {formatTanggalId(listing.seller.dibuat_pada)}
                  </p>
                </div>
              </div>
              <Link
                href={`/penjual/${listing.seller.id}`}
                className="px-3.5 py-2 rounded-[12px] border border-line text-xs font-semibold text-brand-700 hover:opacity-80 transition-opacity duration-150 shrink-0"
              >
                Lihat Profil
              </Link>
            </div>
          )}

          {/* Form Rating Pembeli saat barang sudah terjual */}
          {effectiveStatus === "terjual" && (
            <DetailRatingSection
              sellerId={listing.seller_id}
              nextPath={`/barang/${listing.slug}`}
              variant="listing"
            />
          )}

          {/* Tips Aman COD ringkas */}
          <div className="rounded-[16px] bg-pastel-green/70 border border-line p-4 text-xs text-ink space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <i className="bi bi-shield-check text-brand-700" aria-hidden="true" />
              <span>Tips Aman COD di Padang</span>
            </p>
            <p className="text-muted">
              Bertemu di tempat ramai, periksa kondisi barang secara langsung sebelum membayar, dan hindari transfer sebelum melihat barang.
            </p>
          </div>
        </div>
      </div>

      {/* Deskripsi Lengkap */}
      <section className="bg-surface border border-line rounded-[20px] p-6">
        <h2 className="font-display text-lg font-bold text-ink mb-2">
          Deskripsi Barang
        </h2>
        <p className="text-sm text-ink whitespace-pre-line leading-relaxed">
          {listing.deskripsi}
        </p>
      </section>

      {/* Ulasan Penjual */}
      {listing.seller && (
        <section className="bg-surface border border-line rounded-[20px] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Ulasan Penjual
              </h2>
              <div className="flex items-center gap-2 text-sm mt-1">
                {listing.seller.rating_count > 0 ? (
                  <>
                    <span className="inline-flex items-center gap-1 font-bold text-ink tabular-nums">
                      <i
                        className="bi bi-star-fill text-warning"
                        aria-hidden="true"
                      />
                      <span>{formatRatingScore(listing.seller.avg_rating)}</span>
                    </span>
                    <span className="text-muted">
                      ({listing.seller.rating_count} ulasan untuk{" "}
                      {listing.seller.nama})
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-muted">
                    Penjual baru — belum ada ulasan transaksi.
                  </span>
                )}
              </div>
            </div>

            <Link
              href={`/penjual/${listing.seller.id}`}
              className="text-xs font-semibold text-brand-700 hover:underline whitespace-nowrap"
            >
              Lihat profil penjual
            </Link>
          </div>

          {sellerReviews.length > 0 && (
            <div className="divide-y divide-line">
              {sellerReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="py-3 first:pt-0 last:pb-0 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">
                      {rev.rater_nama}
                    </p>
                    <span className="text-xs text-muted">
                      {formatTanggalId(rev.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <i
                        key={s}
                        className={`bi ${
                          s <= rev.score
                            ? "bi-star-fill text-warning"
                            : "bi-star text-line"
                        } text-xs`}
                        aria-hidden="true"
                      />
                    ))}
                    {rev.listing_judul && (
                      <span className="text-xs text-muted ml-2 truncate">
                        • {rev.listing_judul}
                      </span>
                    )}
                  </div>
                  {rev.komentar && (
                    <p className="text-sm text-ink pt-0.5">{rev.komentar}</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
