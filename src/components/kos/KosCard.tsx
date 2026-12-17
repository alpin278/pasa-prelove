import Image from "next/image";
import Link from "next/link";
import { formatRupiah } from "@/lib/constants";
import { getOptimizedStorageUrl } from "@/lib/imageTransform";
import {
  KOS_FACILITY_MAP,
  formatKosAvailability,
  getCampusShortLabel,
  getKosTypeBadgeClass,
  getKosTypeLabel,
  type KosListingWithOwner,
} from "@/lib/kos";
import { resolveKosPhotoUrl } from "@/lib/kosQueries";

export function KosCard({ kos }: { kos: KosListingWithOwner }) {
  const firstPhoto = kos.photos[0] ? resolveKosPhotoUrl(kos.photos[0]) : null;
  const thumbUrl = firstPhoto
    ? getOptimizedStorageUrl(firstPhoto, { width: 640, quality: 70 })
    : null;

  const isFull = kos.status === "penuh";
  const availabilityLabel = formatKosAvailability(kos);
  const hasRoomsData =
    kos.rooms_available !== null && kos.rooms_available !== undefined;
  const topFacilities = kos.facilities
    .map((key) => KOS_FACILITY_MAP[key])
    .filter(Boolean)
    .slice(0, 3);

  return (
    <article
      className={`group relative isolate h-full flex flex-col bg-surface border border-line rounded-[16px] overflow-hidden hover:border-brand-500 transition-transform duration-200 hover:-translate-y-0.5 ${
        isFull ? "opacity-85" : ""
      }`}
    >
      <Link href={`/kos/${kos.slug}`} className="flex-1 flex flex-col">
        <div className="relative aspect-[4/3] bg-page overflow-hidden shrink-0">
          {thumbUrl ? (
            <Image
              src={thumbUrl}
              alt={kos.title}
              fill
              quality={70}
              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 24vw"
              loading="lazy"
              className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted">
              <i className="bi bi-house-door text-3xl" aria-hidden="true" />
            </div>
          )}

          <div className="absolute top-2 left-2 right-2 flex flex-wrap items-center justify-between gap-1 z-10">
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border border-line/40 ${getKosTypeBadgeClass(
                kos.kos_type
              )}`}
            >
              {getKosTypeLabel(kos.kos_type)}
            </span>
            {hasRoomsData && kos.rooms_available! > 0 ? (
              <span className="px-2 py-0.5 rounded-full bg-brand-600 text-white text-[11px] font-semibold">
                Sisa {kos.rooms_available} kamar
              </span>
            ) : isFull ? (
              <span className="px-2 py-0.5 rounded-full bg-ink/85 text-surface text-[11px] font-semibold">
                Penuh
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-between p-3 md:p-3.5 gap-2">
          <div className="space-y-1">
            <p className="font-display text-[17px] md:text-[18px] font-bold text-brand-700 tabular-nums leading-tight">
              {formatRupiah(kos.price_monthly)}
              <span className="text-[11px] font-normal text-muted">/bulan</span>
            </p>
            <h3 className="text-[14px] font-semibold text-ink line-clamp-2 min-h-[2.45rem] leading-snug group-hover:text-brand-700">
              {kos.title}
            </h3>
          </div>

          <div className="space-y-1.5">
            <div className="space-y-0.5 text-[12px] text-muted">
              <p className="flex items-center gap-1 min-w-0">
                <i className="bi bi-geo-alt shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {kos.kelurahan ? `${kos.kelurahan}, ${kos.kecamatan}` : kos.kecamatan}
                </span>
              </p>
              <p className="flex items-center gap-1 min-w-0">
                <i className="bi bi-mortarboard shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Dekat {getCampusShortLabel(kos.nearest_campus)}
                </span>
              </p>
              {availabilityLabel && (
                <p className="flex items-center gap-1 min-w-0">
                  <i
                    className={`bi ${isFull ? "bi-door-closed" : "bi-door-open"} shrink-0 text-brand-700`}
                    aria-hidden="true"
                  />
                  <span
                    className={`truncate font-medium ${isFull ? "text-muted" : "text-brand-700"}`}
                  >
                    {availabilityLabel}
                  </span>
                </p>
              )}
            </div>

            {topFacilities.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-line/60">
                {topFacilities.map((fac) => (
                  <span
                    key={fac.key}
                    title={fac.label}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-page border border-line/80 text-[11px] text-muted"
                  >
                    <i
                      className={`bi ${fac.icon} text-brand-700`}
                      aria-hidden="true"
                    />
                    <span className="truncate max-w-[78px]">{fac.label}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
