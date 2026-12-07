import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireSeller } from "@/lib/auth";
import {
  formatRupiah,
  formatTanggalId,
  getEffectiveStatus,
  getRemainingDays,
  type ListingStatus,
} from "@/lib/constants";
import { SellerListingActions } from "@/components/dashboard/SellerListingActions";
import { LogoutButton } from "@/components/auth/LogoutButton";

export const metadata: Metadata = {
  title: "Dashboard Penjual",
};

function statusBadge(status: ListingStatus) {
  switch (status) {
    case "aktif":
      return "bg-pastel-green text-ink";
    case "terjual":
      return "bg-line text-muted";
    case "kedaluwarsa":
      return "bg-pastel-orange text-ink";
    case "diturunkan":
      return "bg-danger/15 text-danger";
  }
}

function statusLabel(status: ListingStatus) {
  switch (status) {
    case "aktif":
      return "Aktif";
    case "terjual":
      return "Terjual";
    case "kedaluwarsa":
      return "Kedaluwarsa";
    case "diturunkan":
      return "Diturunkan";
  }
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ galat?: string; welcome?: string }>;
}) {
  const { user, profile } = await requireSeller("/dashboard");
  const params = await searchParams;
  const supabase = await createClient();

  const [{ data: listings }, { data: txCodes }] = await Promise.all([
    supabase
      .from("listings")
      .select(
        `
        id, slug, judul, harga, bisa_nego, kondisi, kecamatan, status, tayang_sampai, dibuat_pada,
        categories(nama),
        listing_images(url, urutan)
      `
      )
      .eq("seller_id", user.id)
      .order("dibuat_pada", { ascending: false }),
    supabase
      .from("transaction_codes")
      .select("listing_id, code, used_by, used_at")
      .eq("seller_id", user.id),
  ]);

  const txCodeMap = new Map<
    string,
    { code: string; used: boolean }
  >();
  for (const tc of txCodes ?? []) {
    txCodeMap.set(tc.listing_id, {
      code: tc.code,
      used: Boolean(tc.used_by || tc.used_at),
    });
  }

  const listingIds = (listings ?? []).map((l) => l.id);
  const waClickMap = new Map<string, number>();

  if (listingIds.length > 0) {
    const { data: clicks } = await supabase
      .from("wa_clicks")
      .select("listing_id")
      .in("listing_id", listingIds);

    for (const click of clicks ?? []) {
      waClickMap.set(
        click.listing_id,
        (waClickMap.get(click.listing_id) ?? 0) + 1
      );
    }
  }

  const enriched = (listings ?? []).map((item) => {
    const effectiveStatus = getEffectiveStatus(
      item.status as ListingStatus,
      item.tayang_sampai
    );
    const remainingDays = getRemainingDays(item.tayang_sampai);
    const sortedImages = [...(item.listing_images ?? [])].sort(
      (a, b) => a.urutan - b.urutan
    );
    const categoryName = Array.isArray(item.categories)
      ? item.categories[0]?.nama
      : (item.categories as { nama?: string } | null)?.nama;
    const txInfo = txCodeMap.get(item.id);

    return {
      ...item,
      effectiveStatus,
      remainingDays,
      coverUrl: sortedImages[0]?.url ?? null,
      categoryName: categoryName ?? "-",
      waClicks: waClickMap.get(item.id) ?? 0,
      txCode: txInfo?.code ?? null,
      txCodeUsed: txInfo?.used ?? false,
    };
  });

  const activeCount = enriched.filter((i) => i.effectiveStatus === "aktif").length;
  const soldCount = enriched.filter((i) => i.effectiveStatus === "terjual").length;
  const expiredCount = enriched.filter(
    (i) => i.effectiveStatus === "kedaluwarsa"
  ).length;
  const totalClicks = enriched.reduce((sum, i) => sum + i.waClicks, 0);

  return (
    <div className="space-y-6">
      {params.welcome === "1" && (
        <div
          role="status"
          className="p-4 rounded-[14px] bg-pastel-green border border-accent-green/40 text-sm text-ink flex items-start gap-2.5"
        >
          <i
            className="bi bi-check-circle-fill text-brand-700 text-base shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <span>
            Selamat datang di Pasa Prelove! Email kamu berhasil dikonfirmasi dan akun penjual sudah siap digunakan.
          </span>
        </div>
      )}

      {params.galat === "khusus-admin" && (
        <div className="p-3.5 rounded-[12px] bg-pastel-orange border border-warning/40 text-sm text-ink">
          Halaman admin hanya bisa diakses oleh akun dengan peran admin atau super admin.
        </div>
      )}

      {profile && profile.is_active === false && (
        <div className="p-4 rounded-[12px] bg-danger/10 border border-danger/30 text-sm text-danger">
          Akun penjual Anda sedang dinonaktifkan oleh admin. Listing Anda tidak ditampilkan di halaman publik.
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Dashboard Penjual
          </h1>
          <p className="text-sm text-muted">
            Kelola barang preloved Anda. Saat barang ditandai terjual, kode transaksi otomatis dibuat untuk pembeli memberi rating.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/tambah"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 text-white text-sm font-semibold transition-opacity duration-150"
          >
            <i className="bi bi-plus-circle" aria-hidden="true" />
            <span>Tambah Barang</span>
          </Link>
          <LogoutButton variant="solid" />
        </div>
      </div>

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-[20px] bg-pastel-teal p-4">
          <p className="text-xs uppercase tracking-wider text-muted font-semibold">
            Listing Aktif
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="rounded-[20px] bg-pastel-blue p-4">
          <p className="text-xs uppercase tracking-wider text-muted font-semibold">
            Klik WhatsApp
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {totalClicks}
          </p>
        </div>
        <div className="rounded-[20px] bg-pastel-green p-4">
          <p className="text-xs uppercase tracking-wider text-muted font-semibold">
            Terjual
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {soldCount}
          </p>
        </div>
        <div className="rounded-[20px] bg-pastel-orange p-4">
          <p className="text-xs uppercase tracking-wider text-muted font-semibold">
            Kedaluwarsa
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {expiredCount}
          </p>
        </div>
      </div>

      {/* Daftar Barang */}
      <div className="bg-surface border border-line rounded-[20px] p-5">
        <h2 className="font-display text-lg font-bold text-ink mb-4">
          Barang Saya ({enriched.length})
        </h2>

        {enriched.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <i
              className="bi bi-box-seam text-4xl text-muted block"
              aria-hidden="true"
            />
            <p className="text-sm text-muted">
              Belum ada barang yang diposting. Yuk mulai jual barang bekas layak pakai Anda!
            </p>
            <Link
              href="/dashboard/tambah"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-brand-600 text-white text-sm font-semibold"
            >
              <i className="bi bi-plus-circle" aria-hidden="true" />
              <span>Posting Barang Pertama</span>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {enriched.map((item) => (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row gap-4 items-start"
              >
                <div className="relative w-full sm:w-28 aspect-[4/3] rounded-[12px] overflow-hidden bg-page border border-line shrink-0">
                  {item.coverUrl ? (
                    <Image
                      src={item.coverUrl}
                      alt={item.judul}
                      fill
                      sizes="(max-width: 640px) 100vw, 112px"
                      loading="lazy"
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted">
                      <i className="bi bi-image text-xl" aria-hidden="true" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2 w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadge(
                        item.effectiveStatus
                      )}`}
                    >
                      {statusLabel(item.effectiveStatus)}
                    </span>
                    <span className="text-xs text-muted">
                      {item.categoryName} • {item.kecamatan}
                    </span>
                    <span className="text-xs text-muted">
                      <i className="bi bi-whatsapp mr-1" aria-hidden="true" />
                      {item.waClicks} klik
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-ink truncate">
                      {item.judul}
                    </h3>
                    <p className="font-bold text-brand-700 tabular-nums">
                      {formatRupiah(Number(item.harga))}{" "}
                      {item.bisa_nego && (
                        <span className="text-xs font-normal text-muted">
                          (Bisa Nego)
                        </span>
                      )}
                    </p>
                  </div>

                  <p className="text-xs text-muted">
                    Diposting {formatTanggalId(item.dibuat_pada)}
                    {item.effectiveStatus === "aktif" && (
                      <> • Sisa {item.remainingDays} hari</>
                    )}
                    {item.effectiveStatus === "kedaluwarsa" && (
                      <>
                        {" "}
                        • Masa tayang 30 hari berakhir, klik Perbarui untuk tayang lagi
                      </>
                    )}
                    {item.effectiveStatus === "diturunkan" && (
                      <> • Diturunkan oleh admin / laporan pengguna</>
                    )}
                  </p>

                  <SellerListingActions
                    listingId={item.id}
                    slug={item.slug}
                    judul={item.judul}
                    effectiveStatus={item.effectiveStatus}
                    remainingDays={item.remainingDays}
                    transactionCode={item.txCode}
                    transactionCodeUsed={item.txCodeUsed}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
