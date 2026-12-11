import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireSeller } from "@/lib/auth";
import { formatRupiah, formatTanggalId } from "@/lib/constants";
import {
  formatKosAvailability,
  getCampusShortLabel,
  getKosStatusBadgeClass,
  getKosStatusLabel,
  getKosTypeBadgeClass,
  getKosTypeLabel,
  type KosStatus,
  type KosType,
} from "@/lib/kos";
import { resolveKosPhotoUrl } from "@/lib/kosQueries";
import { OwnerKosActions } from "@/components/dashboard/OwnerKosActions";

export const metadata: Metadata = {
  title: "Kos Saya — Dashboard",
};

export default async function DashboardKosPage() {
  const { user } = await requireSeller("/dashboard/kos");
  const supabase = await createClient();

  const { data: kosList } = await supabase
    .from("kos_listings")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const items = kosList ?? [];
  const availableCount = items.filter((k) => k.status === "tersedia").length;
  const fullCount = items.filter((k) => k.status === "penuh").length;
  const takedownCount = items.filter((k) => k.status === "diturunkan").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Kos Saya</h1>
          <p className="text-sm text-muted">
            Kelola daftar kos Anda di Kota Padang, perbarui ketersediaan kamar,
            atau ubah detail fasilitas kapan saja.
          </p>
        </div>
        <Link
          href="/dashboard/kos/tambah"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold transition-opacity duration-150 shrink-0"
        >
          <i className="bi bi-house-add" aria-hidden="true" />
          <span>Tambah Kos</span>
        </Link>
      </div>

      {/* Statistik Ringkas */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-[20px] bg-pastel-teal p-4">
          <p className="text-xs uppercase tracking-wider text-muted font-semibold">
            Tersedia
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {availableCount}
          </p>
        </div>
        <div className="rounded-[20px] bg-pastel-blue p-4">
          <p className="text-xs uppercase tracking-wider text-muted font-semibold">
            Penuh
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {fullCount}
          </p>
        </div>
        <div className="rounded-[20px] bg-pastel-orange p-4">
          <p className="text-xs uppercase tracking-wider text-muted font-semibold">
            Diturunkan
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {takedownCount}
          </p>
        </div>
      </div>

      {/* Daftar Kos */}
      <div className="bg-surface border border-line rounded-[20px] p-5">
        <h2 className="font-display text-lg font-bold text-ink mb-4">
          Daftar Info Kos ({items.length})
        </h2>

        {items.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <i
              className="bi bi-house-door text-4xl text-muted block"
              aria-hidden="true"
            />
            <p className="text-sm text-muted">
              Anda belum memasang info kos. Pasang gratis sekarang agar mudah
              ditemukan pencari kos di Kota Padang.
            </p>
            <Link
              href="/dashboard/kos/tambah"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-brand-600 text-white text-sm font-semibold"
            >
              <i className="bi bi-house-add" aria-hidden="true" />
              <span>Pasang Kos Pertama</span>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {items.map((item) => {
              const photos = Array.isArray(item.photos) ? item.photos : [];
              const coverUrl = photos[0]
                ? resolveKosPhotoUrl(String(photos[0]))
                : null;
              const status = item.status as KosStatus;
              const kosType = item.kos_type as KosType;

              return (
                <div
                  key={item.id}
                  className="py-4 flex flex-col sm:flex-row gap-4 items-start"
                >
                  <div className="relative w-full sm:w-28 aspect-[4/3] rounded-[12px] overflow-hidden bg-page border border-line shrink-0">
                    {coverUrl ? (
                      <Image
                        src={coverUrl}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 100vw, 112px"
                        loading="lazy"
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted">
                        <i
                          className="bi bi-house-door text-xl"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2 w-full">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getKosStatusBadgeClass(
                          status
                        )}`}
                      >
                        {getKosStatusLabel(status)}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getKosTypeBadgeClass(
                          kosType
                        )}`}
                      >
                        {getKosTypeLabel(kosType)}
                      </span>
                      <span className="text-xs text-muted">
                        {item.kecamatan} • Dekat{" "}
                        {getCampusShortLabel(item.nearest_campus)}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-ink truncate">
                        {item.title}
                      </h3>
                      <p className="font-bold text-brand-700 tabular-nums">
                        {formatRupiah(Number(item.price_monthly))}
                        <span className="text-xs font-normal text-muted">
                          /bulan
                        </span>
                      </p>
                      {formatKosAvailability({
                        rooms_total:
                          item.rooms_total !== null &&
                          item.rooms_total !== undefined
                            ? Number(item.rooms_total)
                            : null,
                        rooms_available:
                          item.rooms_available !== null &&
                          item.rooms_available !== undefined
                            ? Number(item.rooms_available)
                            : null,
                      }) && (
                        <p className="text-xs font-medium text-brand-700">
                          {formatKosAvailability({
                            rooms_total:
                              item.rooms_total !== null &&
                              item.rooms_total !== undefined
                                ? Number(item.rooms_total)
                                : null,
                            rooms_available:
                              item.rooms_available !== null &&
                              item.rooms_available !== undefined
                                ? Number(item.rooms_available)
                                : null,
                          })}
                        </p>
                      )}
                    </div>

                    <p className="text-xs text-muted">
                      Diposting {formatTanggalId(item.created_at)}
                      {status === "diturunkan" && item.takedown_reason && (
                        <span className="text-danger">
                          {" "}
                          • Alasan penurunan: {item.takedown_reason}
                        </span>
                      )}
                    </p>

                    <OwnerKosActions
                      kosId={item.id}
                      slug={item.slug}
                      title={item.title}
                      status={status}
                      roomsAvailable={
                        item.rooms_available !== null &&
                        item.rooms_available !== undefined
                          ? Number(item.rooms_available)
                          : null
                      }
                      roomsTotal={
                        item.rooms_total !== null &&
                        item.rooms_total !== undefined
                          ? Number(item.rooms_total)
                          : null
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
