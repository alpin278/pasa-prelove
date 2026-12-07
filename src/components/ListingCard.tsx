import Image from "next/image";
import Link from "next/link";
import { formatRupiah } from "@/lib/constants";
import { getOptimizedStorageUrl } from "@/lib/imageTransform";
import type { ListingWithRelations } from "@/lib/types";
import { StarRatingBadge } from "@/components/StarRatingBadge";
import { SaveToCartButton } from "@/components/SaveToCartButton";

export function ListingCard({ listing }: { listing: ListingWithRelations }) {
  const coverUrl = listing.images?.[0]?.url ?? null;
  const thumbUrl = coverUrl
    ? getOptimizedStorageUrl(coverUrl, { width: 640, quality: 70 })
    : null;
  const sellerNama = listing.seller?.nama ?? "Penjual";
  const sellerInitial = sellerNama.slice(0, 1).toUpperCase();

  return (
    <article className="group relative isolate h-full flex flex-col bg-surface border border-line rounded-[16px] overflow-hidden hover:border-brand-500 transition-transform duration-200 hover:-translate-y-0.5">
      <div className="absolute top-2 right-2 z-10">
        <SaveToCartButton
          variant="icon"
          item={{
            id: listing.id,
            slug: listing.slug,
            judul: listing.judul,
            harga: listing.harga,
            kondisi: listing.kondisi,
            kecamatan: listing.kecamatan,
            coverUrl,
            sellerId: listing.seller_id,
            sellerNama,
          }}
        />
      </div>

      <Link href={`/barang/${listing.slug}`} className="flex-1 flex flex-col">
        <div className="relative aspect-[4/3] bg-page overflow-hidden shrink-0">
          {thumbUrl ? (
            <Image
              src={thumbUrl}
              alt={listing.judul}
              fill
              quality={70}
              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 24vw"
              loading="lazy"
              className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted">
              <i className="bi bi-image text-3xl" aria-hidden="true" />
            </div>
          )}

          <div className="absolute top-2 left-2 right-11 flex flex-wrap gap-1 z-10">
            <span className="px-2 py-0.5 rounded-full bg-surface/90 text-ink text-[11px] font-semibold border border-line">
              {listing.kondisi}
            </span>
            {listing.bisa_nego && (
              <span className="px-2 py-0.5 rounded-full bg-pastel-teal text-brand-700 text-[11px] font-semibold">
                Nego
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-between p-3 md:p-3.5 gap-2">
          <div className="space-y-1">
            <p className="font-display text-[17px] md:text-[18px] font-bold text-brand-700 tabular-nums leading-tight">
              {formatRupiah(listing.harga)}
            </p>
            <h3 className="text-[14px] font-semibold text-ink line-clamp-2 min-h-[2.45rem] leading-snug group-hover:text-brand-700">
              {listing.judul}
            </h3>
          </div>

          <div className="space-y-1.5">
            <p className="text-[12px] text-muted flex items-center gap-1 min-w-0">
              <i className="bi bi-geo-alt shrink-0" aria-hidden="true" />
              <span className="truncate">{listing.kecamatan}</span>
            </p>

            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-line/60 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="relative w-5 h-5 rounded-full bg-pastel-teal text-brand-700 text-[10px] font-bold inline-flex items-center justify-center shrink-0 overflow-hidden">
                  {listing.seller?.foto_url ? (
                    <Image
                      src={listing.seller.foto_url}
                      alt={sellerNama}
                      fill
                      sizes="20px"
                      loading="lazy"
                      className="object-cover"
                    />
                  ) : (
                    sellerInitial
                  )}
                </span>
                <span className="text-[12px] font-medium text-ink truncate">
                  {sellerNama}
                </span>
              </div>

              <StarRatingBadge
                avgRating={listing.seller?.avg_rating ?? 0}
                ratingCount={listing.seller?.rating_count ?? 0}
                size="sm"
              />
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
