import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSellerPublicData } from "@/lib/queries";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { formatRatingScore, formatTanggalId } from "@/lib/constants";
import { ListingCard } from "@/components/ListingCard";
import { RatingCodeForm } from "@/components/RatingCodeForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { seller } = await getSellerPublicData(id);
  if (!seller) {
    return { title: "Penjual Tidak Ditemukan" };
  }
  return {
    title: `${seller.nama} — Penjual di ${seller.kecamatan}`,
    description: `Lihat daftar barang preloved aktif dan ulasan transaksi dari ${seller.nama} di ${seller.kecamatan}, Kota Padang.`,
  };
}

export default async function ProfilPublikPenjualPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ seller, activeListings, soldCount, reviews }, { user }] =
    await Promise.all([getSellerPublicData(id), getCurrentUserAndProfile()]);

  if (!seller) {
    notFound();
  }

  const isOwnProfile = user?.id === seller.id;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header Profil Publik (nama, kecamatan, foto, rata-rata bintang & jumlah ulasan) */}
      <section className="bg-surface border border-line rounded-[20px] p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16 rounded-full bg-pastel-teal text-brand-700 flex items-center justify-center font-display text-2xl font-extrabold overflow-hidden shrink-0">
            {seller.foto_url ? (
              <Image
                src={seller.foto_url}
                alt={seller.nama}
                fill
                sizes="64px"
                loading="lazy"
                className="object-cover"
              />
            ) : (
              seller.nama.slice(0, 1).toUpperCase()
            )}
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-ink">
              {seller.nama}
            </h1>
            <p className="text-sm text-muted">
              <i className="bi bi-geo-alt mr-1" aria-hidden="true" />
              {seller.kecamatan}, Kota Padang • Bergabung{" "}
              {formatTanggalId(seller.dibuat_pada)}
            </p>
            <div className="flex items-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1 font-bold text-ink tabular-nums">
                <i className="bi bi-star-fill text-warning" aria-hidden="true" />
                <span>{formatRatingScore(seller.avg_rating)}</span>
              </span>
              <span className="text-muted">
                ({seller.rating_count} ulasan transaksi)
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-[14px] bg-pastel-orange text-center">
            <p className="font-display text-lg font-extrabold text-ink tabular-nums">
              <i
                className="bi bi-star-fill text-warning text-sm mr-1"
                aria-hidden="true"
              />
              {formatRatingScore(seller.avg_rating)}
            </p>
            <p className="text-xs text-muted">{seller.rating_count} Ulasan</p>
          </div>
          <div className="px-4 py-2 rounded-[14px] bg-pastel-teal text-center">
            <p className="font-display text-lg font-extrabold text-ink tabular-nums">
              {activeListings.length}
            </p>
            <p className="text-xs text-muted">Barang Aktif</p>
          </div>
          <div className="px-4 py-2 rounded-[14px] bg-pastel-green text-center">
            <p className="font-display text-lg font-extrabold text-ink tabular-nums">
              {soldCount}
            </p>
            <p className="text-xs text-muted">Terjual</p>
          </div>
        </div>
      </section>

      {/* Daftar Barang Aktif Penjual */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-ink">
          Barang Aktif ({activeListings.length})
        </h2>

        {activeListings.length === 0 ? (
          <div className="bg-surface border border-line rounded-[20px] p-10 text-center text-sm text-muted">
            Penjual ini belum memiliki barang aktif saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {activeListings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </section>

      {/* Ulasan & Form Tukar Kode Transaksi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-surface border border-line rounded-[20px] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-ink">
              Ulasan Penjual ({seller.rating_count})
            </h2>
            {seller.rating_count > 0 && (
              <span className="inline-flex items-center gap-1 text-sm font-bold text-ink tabular-nums">
                <i className="bi bi-star-fill text-warning" aria-hidden="true" />
                <span>{formatRatingScore(seller.avg_rating)}</span>
              </span>
            )}
          </div>

          {reviews.length === 0 ? (
            <p className="text-sm text-muted py-4">
              Penjual baru — belum ada ulasan transaksi untuk penjual ini.
            </p>
          ) : (
            <div className="divide-y divide-line">
              {reviews.map((rev) => (
                <article key={rev.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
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
                        • Barang:{" "}
                        {rev.listing_slug ? (
                          <Link
                            href={`/barang/${rev.listing_slug}`}
                            className="hover:underline text-brand-700"
                          >
                            {rev.listing_judul}
                          </Link>
                        ) : (
                          rev.listing_judul
                        )}
                      </span>
                    )}
                  </div>
                  {rev.komentar && (
                    <p className="text-sm text-ink pt-1">{rev.komentar}</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-surface border border-line rounded-[20px] p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">
            Beri Rating Transaksi
          </h2>
          {isOwnProfile ? (
            <p className="text-sm text-muted">
              Ini adalah profil Anda sendiri. Penjual tidak dapat memberi rating untuk dirinya sendiri. Bagikan kode transaksi dari{" "}
              <Link href="/dashboard" className="text-brand-700 font-semibold hover:underline">
                Dashboard Penjual
              </Link>{" "}
              kepada pembeli Anda.
            </p>
          ) : (
            <RatingCodeForm
              isLoggedIn={Boolean(user)}
              nextPath={`/penjual/${seller.id}`}
            />
          )}
        </section>
      </div>
    </div>
  );
}
