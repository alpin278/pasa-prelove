import type { Metadata } from "next";
import dynamicImport from "next/dynamic";
import Link from "next/link";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  formatRupiah,
  formatTanggalId,
  getEffectiveStatus,
  type ListingStatus,
} from "@/lib/constants";
import { getCategories, getKecamatanList } from "@/lib/queries";
import {
  AdminDeleteRatingButton,
  AdminListingButtons,
  AdminSellerButton,
} from "@/components/admin/AdminActionButtons";
import { AdminKosButtons } from "@/components/admin/AdminKosButtons";
import {
  getCampusShortLabel,
  formatKosAvailability,
  getKosStatusBadgeClass,
  getKosStatusLabel,
  getKosTypeBadgeClass,
  getKosTypeLabel,
  type KosStatus,
  type KosType,
} from "@/lib/kos";
import {
  AdminWorkspaceShell,
  type AdminQueryState,
  type AdminTabKey,
} from "@/components/admin/AdminWorkspaceShell";
import type { AdminLog, Donation, FeedbackItem } from "@/lib/types";

const AdminDonationsTable = dynamicImport(() =>
  import("@/components/admin/AdminDonationsPanel").then(
    (m) => m.AdminDonationsTable
  )
);
const AdminDonationTools = dynamicImport(() =>
  import("@/components/admin/AdminDonationsPanel").then(
    (m) => m.AdminDonationTools
  )
);
const AdminFeedbackTable = dynamicImport(() =>
  import("@/components/admin/AdminFeedbackPanel").then(
    (m) => m.AdminFeedbackTable
  )
);
const AdminLogsTable = dynamicImport(() =>
  import("@/components/admin/AdminLogsPanel").then((m) => m.AdminLogsTable)
);

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel Admin & Super Admin",
};

interface AdminSearchParams {
  tab?: string;
  page?: string;
  perPage?: string;
  q?: string;
  status?: string;
  kategori?: string;
  kecamatan?: string;
  role?: string;
  aktif?: string;
  skor?: string;
}

const VALID_TABS: AdminTabKey[] = [
  "listing",
  "kos",
  "pengguna",
  "rating",
  "donasi",
  "saran",
  "log",
];
const VALID_LISTING_STATUS = ["aktif", "terjual", "diturunkan"];
const VALID_KOS_STATUS = ["tersedia", "penuh", "diturunkan"];
const VALID_ROLES = ["seller", "admin", "super_admin"];
const VALID_DONATION_STATUS = ["pending", "verified", "rejected"];
const VALID_FEEDBACK_STATUS = ["baru", "dibaca", "selesai"];
const VALID_FEEDBACK_CATEGORIES = ["saran", "bug", "pertanyaan", "lainnya"];
const VALID_LOG_TARGETS = [
  "listing",
  "kos",
  "profile",
  "rating",
  "donation",
  "feedback",
];
const VALID_SCORES = ["1", "2", "3", "4", "5"];

function sanitizePostgrestOrTerm(raw: string): string {
  return raw.replace(/[,()%*\\]/g, " ").replace(/\s+/g, " ").trim();
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>;
}) {
  const { user, profile: adminProfile } = await requireAdmin("/admin");

  if (!isSupabaseConfigured()) {
    return (
      <div className="p-6 rounded-[20px] bg-surface border border-line text-sm text-muted">
        Supabase belum dikonfigurasi.
      </div>
    );
  }

  const sp = await searchParams;
  const headerStore = await headers();
  const ua = headerStore.get("user-agent") ?? "";
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);

  const tab: AdminTabKey = VALID_TABS.includes(sp.tab as AdminTabKey)
    ? (sp.tab as AdminTabKey)
    : "listing";

  const hasExplicitPerPage = sp.perPage === "10" || sp.perPage === "20";
  const perPage = hasExplicitPerPage
    ? Number(sp.perPage)
    : isMobileUa
    ? 10
    : 20;

  const rawPage = Number.parseInt(sp.page ?? "1", 10);
  let page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const q = (sp.q ?? "").trim();
  const status = (sp.status ?? "semua").trim().toLowerCase();
  const kategori = (sp.kategori ?? "semua").trim();
  const kecamatan = (sp.kecamatan ?? "semua").trim();
  const role = (sp.role ?? "semua").trim();
  const aktif = (sp.aktif ?? "semua").trim().toLowerCase();
  const skor = (sp.skor ?? "semua").trim();

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  // 1. Statistik ringkas memakai query COUNT (head: true), tidak memuat baris penuh
  const [
    totalListingRes,
    activeListingRes,
    soldListingRes,
    takedownListingRes,
    totalUsersRes,
    pendingDonationRes,
    newFeedbackRes,
    categories,
    kecamatanList,
  ] = await Promise.all([
    supabase.from("listings").select("id", { count: "exact", head: true }),
    supabase
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("status", "aktif")
      .gt("tayang_sampai", nowIso),
    supabase
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("status", "terjual"),
    supabase
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("status", "diturunkan"),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase
      .from("donations")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("feedbacks")
      .select("id", { count: "exact", head: true })
      .eq("status", "baru"),
    getCategories(),
    getKecamatanList(),
  ]);

  const stats = {
    totalListing: totalListingRes.count ?? 0,
    activeListing: activeListingRes.count ?? 0,
    soldListing: soldListingRes.count ?? 0,
    takedownListing: takedownListingRes.count ?? 0,
    totalUsers: totalUsersRes.count ?? 0,
    pendingDonation: pendingDonationRes.count ?? 0,
    newFeedback: newFeedbackRes.error ? 0 : newFeedbackRes.count ?? 0,
  };

  const categoryMap = new Map(categories.map((c) => [c.id, c.nama]));
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  // 2. Muat HANYA halaman aktif pada tab terpilih dengan .range(from, to) + count: exact
  let totalCount = 0;
  let hasActiveFilters = false;
  let tabContent: React.ReactNode = null;

  if (tab === "listing") {
    const validStatus = VALID_LISTING_STATUS.includes(status)
      ? status
      : "semua";
    const matchedCategoryId =
      kategori !== "semua" ? categoryBySlug.get(kategori) ?? null : null;

    hasActiveFilters =
      Boolean(q) ||
      validStatus !== "semua" ||
      kategori !== "semua" ||
      kecamatan !== "semua";

    let matchingSellerIds: string[] = [];
    if (q) {
      const { data: matchedProfiles } = await supabase
        .from("profiles")
        .select("id")
        .ilike("nama", `%${q}%`)
        .limit(100);
      matchingSellerIds = (matchedProfiles ?? []).map((p) => p.id);
    }

    const buildListingQuery = () => {
      let qb = supabase
        .from("listings")
        .select(
          "id, seller_id, category_id, slug, judul, harga, kecamatan, status, tayang_sampai, dibuat_pada",
          { count: "exact" }
        );

      if (q) {
        const safeOr = sanitizePostgrestOrTerm(q);
        if (matchingSellerIds.length > 0 && safeOr) {
          qb = qb.or(
            `judul.ilike.%${safeOr}%,seller_id.in.(${matchingSellerIds.join(",")})`
          );
        } else {
          qb = qb.ilike("judul", `%${q}%`);
        }
      }

      if (validStatus === "aktif") {
        qb = qb.eq("status", "aktif").gt("tayang_sampai", nowIso);
      } else if (validStatus === "terjual") {
        qb = qb.eq("status", "terjual");
      } else if (validStatus === "diturunkan") {
        qb = qb.eq("status", "diturunkan");
      }

      if (kategori !== "semua") {
        if (matchedCategoryId) {
          qb = qb.eq("category_id", matchedCategoryId);
        } else {
          qb = qb.eq("category_id", "00000000-0000-0000-0000-000000000000");
        }
      }

      if (kecamatan !== "semua") {
        qb = qb.eq("kecamatan", kecamatan);
      }

      return qb.order("dibuat_pada", { ascending: false });
    };

    const from = (page - 1) * perPage;
    const to = from + perPage - 1;
    const initialListingsRes = await buildListingQuery().range(from, to);
    let listings = initialListingsRes.data;
    const count = initialListingsRes.count;

    totalCount = count ?? 0;
    const computedPages = Math.max(1, Math.ceil(totalCount / perPage));
    if (page > computedPages && totalCount > 0) {
      page = computedPages;
      const clampedFrom = (page - 1) * perPage;
      const retry = await buildListingQuery().range(
        clampedFrom,
        clampedFrom + perPage - 1
      );
      listings = retry.data;
    }

    const pageSellerIds = Array.from(
      new Set((listings ?? []).map((item) => item.seller_id).filter(Boolean))
    );
    const sellerNameMap = new Map<string, string>();
    if (pageSellerIds.length > 0) {
      const { data: sellerProfiles } = await supabase
        .from("profiles")
        .select("id, nama")
        .in("id", pageSellerIds);
      for (const spItem of sellerProfiles ?? []) {
        sellerNameMap.set(spItem.id, spItem.nama);
      }
    }

    if (!listings || listings.length === 0) {
      tabContent = (
        <p className="text-sm text-muted py-4">Belum ada listing terdaftar.</p>
      );
    } else {
      tabContent = (
        <>
          {/* Mobile (< 768px): Kartu bertumpuk */}
          <div className="md:hidden space-y-3">
            {listings.map((item) => {
              const effStatus = getEffectiveStatus(
                item.status as ListingStatus,
                item.tayang_sampai
              );
              const sellerNama = sellerNameMap.get(item.seller_id) ?? "-";
              const catNama = categoryMap.get(item.category_id);

              return (
                <article
                  key={item.id}
                  className="rounded-[14px] border border-line bg-page p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-ink break-words">
                        {effStatus === "diturunkan" ? (
                          item.judul
                        ) : (
                          <Link
                            href={`/barang/${item.slug}`}
                            className="hover:text-brand-700 hover:underline"
                          >
                            {item.judul}
                          </Link>
                        )}
                      </div>
                      <p className="text-xs text-muted mt-0.5 break-words">
                        {sellerNama} • {item.kecamatan} •{" "}
                        {formatTanggalId(item.dibuat_pada)}
                      </p>
                      {catNama && (
                        <p className="text-[11px] text-muted mt-0.5">
                          Kategori: {catNama}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize shrink-0 ${
                        effStatus === "aktif"
                          ? "bg-pastel-green text-ink"
                          : effStatus === "diturunkan"
                          ? "bg-danger/15 text-danger"
                          : "bg-line text-muted"
                      }`}
                    >
                      {effStatus}
                    </span>
                  </div>

                  <p className="font-display text-base font-bold text-brand-700 tabular-nums">
                    {formatRupiah(Number(item.harga))}
                  </p>

                  <AdminListingButtons
                    listingId={item.id}
                    judul={item.judul}
                    status={item.status as ListingStatus}
                    mobileLayout
                  />
                </article>
              );
            })}
          </div>

          {/* Desktop (>= 768px): Tabel */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-line text-muted text-xs uppercase">
                  <th className="py-2.5 pr-4">Barang</th>
                  <th className="py-2.5 pr-4">Penjual</th>
                  <th className="py-2.5 pr-4">Harga</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {listings.map((item) => {
                  const effStatus = getEffectiveStatus(
                    item.status as ListingStatus,
                    item.tayang_sampai
                  );
                  const catNama = categoryMap.get(item.category_id);
                  return (
                    <tr key={item.id}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-ink">
                          {effStatus === "diturunkan" ? (
                            item.judul
                          ) : (
                            <Link
                              href={`/barang/${item.slug}`}
                              className="hover:text-brand-700 hover:underline"
                            >
                              {item.judul}
                            </Link>
                          )}
                        </div>
                        <div className="text-xs text-muted">
                          {catNama ? `${catNama} • ` : ""}
                          {item.kecamatan} • {formatTanggalId(item.dibuat_pada)}
                        </div>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-muted">
                        {sellerNameMap.get(item.seller_id) ?? "-"}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap font-semibold text-brand-700 tabular-nums">
                        {formatRupiah(Number(item.harga))}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            effStatus === "aktif"
                              ? "bg-pastel-green text-ink"
                              : effStatus === "diturunkan"
                              ? "bg-danger/15 text-danger"
                              : "bg-line text-muted"
                          }`}
                        >
                          {effStatus}
                        </span>
                      </td>
                      <td className="py-3 whitespace-nowrap">
                        <AdminListingButtons
                          listingId={item.id}
                          judul={item.judul}
                          status={item.status as ListingStatus}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      );
    }
  } else if (tab === "pengguna") {
    const validRole = VALID_ROLES.includes(role) ? role : "semua";
    const validAktif =
      aktif === "aktif" || aktif === "nonaktif" ? aktif : "semua";

    hasActiveFilters =
      Boolean(q) || validRole !== "semua" || validAktif !== "semua";

    const buildUsersQuery = () => {
      let qb = supabase
        .from("profiles")
        .select("id, nama, kecamatan, role, peran, is_active, dibuat_pada", {
          count: "exact",
        });

      if (q) {
        qb = qb.ilike("nama", `%${q}%`);
      }
      if (validRole !== "semua") {
        qb = qb.eq("role", validRole);
      }
      if (validAktif === "aktif") {
        qb = qb.eq("is_active", true);
      } else if (validAktif === "nonaktif") {
        qb = qb.eq("is_active", false);
      }

      return qb.order("dibuat_pada", { ascending: false });
    };

    const from = (page - 1) * perPage;
    const to = from + perPage - 1;
    const initialUsersRes = await buildUsersQuery().range(from, to);
    let users = initialUsersRes.data;
    const count = initialUsersRes.count;

    totalCount = count ?? 0;
    const computedPages = Math.max(1, Math.ceil(totalCount / perPage));
    if (page > computedPages && totalCount > 0) {
      page = computedPages;
      const clampedFrom = (page - 1) * perPage;
      const retry = await buildUsersQuery().range(
        clampedFrom,
        clampedFrom + perPage - 1
      );
      users = retry.data;
    }

    if (!users || users.length === 0) {
      tabContent = (
        <p className="text-sm text-muted py-4">Belum ada pengguna terdaftar.</p>
      );
    } else {
      tabContent = (
        <>
          {/* Mobile (< 768px): Kartu bertumpuk */}
          <div className="md:hidden space-y-3">
            {users.map((s) => {
              const sRole = (s.role ?? s.peran ?? "seller") as string;
              const sActive = s.is_active !== false;
              const isProtected =
                s.id === user.id ||
                sRole === "super_admin" ||
                (sRole === "admin" && adminProfile.role !== "super_admin");

              return (
                <article
                  key={s.id}
                  className="rounded-[14px] border border-line bg-page p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {sRole === "seller" ? (
                        <Link
                          href={`/penjual/${s.id}`}
                          className="font-semibold text-ink hover:text-brand-700 hover:underline break-words"
                        >
                          {s.nama}
                        </Link>
                      ) : (
                        <span className="font-semibold text-ink break-words">
                          {s.nama}
                        </span>
                      )}
                      <p className="text-xs text-muted mt-0.5 break-words">
                        {s.kecamatan} • Bergabung{" "}
                        {formatTanggalId(s.dibuat_pada)}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                        sActive
                          ? "bg-pastel-green text-ink"
                          : "bg-danger/15 text-danger"
                      }`}
                    >
                      {sActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-pastel-blue text-xs font-semibold text-ink">
                      {sRole}
                    </span>
                  </div>

                  <AdminSellerButton
                    sellerId={s.id}
                    nama={s.nama}
                    isActive={sActive}
                    disabled={isProtected}
                    mobileLayout
                  />
                </article>
              );
            })}
          </div>

          {/* Desktop (>= 768px): Tabel */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-line text-muted text-xs uppercase">
                  <th className="py-2.5 pr-4">Nama</th>
                  <th className="py-2.5 pr-4">Kecamatan</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Status Akun</th>
                  <th className="py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {users.map((s) => {
                  const sRole = (s.role ?? s.peran ?? "seller") as string;
                  const sActive = s.is_active !== false;
                  const isProtected =
                    s.id === user.id ||
                    sRole === "super_admin" ||
                    (sRole === "admin" && adminProfile.role !== "super_admin");

                  return (
                    <tr key={s.id}>
                      <td className="py-3 pr-4">
                        {sRole === "seller" ? (
                          <Link
                            href={`/penjual/${s.id}`}
                            className="font-semibold text-ink hover:text-brand-700 hover:underline"
                          >
                            {s.nama}
                          </Link>
                        ) : (
                          <span className="font-semibold text-ink">
                            {s.nama}
                          </span>
                        )}
                        <div className="text-xs text-muted">
                          Bergabung {formatTanggalId(s.dibuat_pada)}
                        </div>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-muted">
                        {s.kecamatan}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full bg-pastel-blue text-xs font-semibold text-ink">
                          {sRole}
                        </span>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            sActive
                              ? "bg-pastel-green text-ink"
                              : "bg-danger/15 text-danger"
                          }`}
                        >
                          {sActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="py-3 whitespace-nowrap">
                        <AdminSellerButton
                          sellerId={s.id}
                          nama={s.nama}
                          isActive={sActive}
                          disabled={isProtected}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      );
    }
  } else if (tab === "kos") {
    const validKosStatus = VALID_KOS_STATUS.includes(status) ? status : "semua";
    hasActiveFilters =
      Boolean(q) || validKosStatus !== "semua" || kecamatan !== "semua";

    let matchingOwnerIds: string[] = [];
    if (q) {
      const { data: matchedOwners } = await supabase
        .from("profiles")
        .select("id")
        .ilike("nama", `%${q}%`)
        .limit(100);
      matchingOwnerIds = (matchedOwners ?? []).map((p) => p.id);
    }

    const buildKosQuery = (withRooms = true) => {
      const selectCols = withRooms
        ? "id, owner_id, slug, title, price_monthly, kos_type, address, kecamatan, nearest_campus, status, takedown_reason, rooms_total, rooms_available, created_at"
        : "id, owner_id, slug, title, price_monthly, kos_type, address, kecamatan, nearest_campus, status, takedown_reason, created_at";
      // Tipe select dilonggarkan karena kolom sisa kamar bisa belum ada sebelum migrasi 012
      let qb = supabase
        .from("kos_listings")
        .select(selectCols as "*", { count: "exact" });

      if (q) {
        const safeOr = sanitizePostgrestOrTerm(q);
        if (matchingOwnerIds.length > 0 && safeOr) {
          qb = qb.or(
            `title.ilike.%${safeOr}%,address.ilike.%${safeOr}%,owner_id.in.(${matchingOwnerIds.join(",")})`
          );
        } else if (safeOr) {
          qb = qb.or(`title.ilike.%${safeOr}%,address.ilike.%${safeOr}%`);
        } else {
          qb = qb.ilike("title", `%${q}%`);
        }
      }

      if (validKosStatus !== "semua") {
        qb = qb.eq("status", validKosStatus);
      }

      if (kecamatan !== "semua") {
        qb = qb.eq("kecamatan", kecamatan);
      }

      return qb.order("created_at", { ascending: false });
    };

    const from = (page - 1) * perPage;
    const to = from + perPage - 1;
    let kosWithRooms = true;
    let initialKosRes = await buildKosQuery().range(from, to);
    if (initialKosRes.error) {
      // Kolom sisa kamar mungkin belum ada bila migrasi 012 belum diterapkan
      kosWithRooms = false;
      initialKosRes = await buildKosQuery(false).range(from, to);
    }
    const kosTableMissing = Boolean(initialKosRes.error);
    let kosItems = initialKosRes.data;
    const count = kosTableMissing ? 0 : initialKosRes.count;

    totalCount = count ?? 0;
    const computedPages = Math.max(1, Math.ceil(totalCount / perPage));
    if (!kosTableMissing && page > computedPages && totalCount > 0) {
      page = computedPages;
      const clampedFrom = (page - 1) * perPage;
      const retry = await buildKosQuery(kosWithRooms).range(
        clampedFrom,
        clampedFrom + perPage - 1
      );
      kosItems = retry.data;
    }

    const pageOwnerIds = Array.from(
      new Set((kosItems ?? []).map((item) => item.owner_id).filter(Boolean))
    );
    const ownerNameMap = new Map<string, string>();
    if (pageOwnerIds.length > 0) {
      const { data: ownerProfiles } = await supabase
        .from("profiles")
        .select("id, nama")
        .in("id", pageOwnerIds);
      for (const op of ownerProfiles ?? []) {
        ownerNameMap.set(op.id, op.nama);
      }
    }

    if (kosTableMissing) {
      tabContent = (
        <p className="text-sm text-danger py-4">
          Tabel kos_listings belum tersedia. Jalankan migrasi 011_kos_listings.sql terlebih dahulu.
        </p>
      );
    } else if (!kosItems || kosItems.length === 0) {
      tabContent = (
        <p className="text-sm text-muted py-4">Belum ada info kos terdaftar.</p>
      );
    } else {
      tabContent = (
        <>
          {/* Mobile (< 768px): Kartu bertumpuk */}
          <div className="md:hidden space-y-3">
            {kosItems.map((item) => {
              const kosStatus = item.status as KosStatus;
              const kosType = item.kos_type as KosType;
              const ownerNama = ownerNameMap.get(item.owner_id) ?? "-";

              return (
                <article
                  key={item.id}
                  className="rounded-[14px] border border-line bg-page p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/kos/${item.slug}`}
                        className="font-semibold text-ink hover:text-brand-700 break-words"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-muted mt-0.5">
                        {ownerNama} • {item.kecamatan} •{" "}
                        {getCampusShortLabel(item.nearest_campus)}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${getKosStatusBadgeClass(
                        kosStatus
                      )}`}
                    >
                      {getKosStatusLabel(kosStatus)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-brand-700 tabular-nums text-sm">
                      {formatRupiah(Number(item.price_monthly))}/bulan
                    </p>
                    {formatKosAvailability({
                      rooms_total:
                        "rooms_total" in item && item.rooms_total !== null
                          ? Number(item.rooms_total)
                          : null,
                      rooms_available:
                        "rooms_available" in item &&
                        item.rooms_available !== null
                          ? Number(item.rooms_available)
                          : null,
                    }) && (
                      <span className="text-xs font-medium text-brand-700">
                        {formatKosAvailability({
                          rooms_total:
                            "rooms_total" in item && item.rooms_total !== null
                              ? Number(item.rooms_total)
                              : null,
                          rooms_available:
                            "rooms_available" in item &&
                            item.rooms_available !== null
                              ? Number(item.rooms_available)
                              : null,
                        })}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${getKosTypeBadgeClass(
                        kosType
                      )}`}
                    >
                      {getKosTypeLabel(kosType)}
                    </span>
                  </div>

                  {kosStatus === "diturunkan" && item.takedown_reason && (
                    <p className="text-xs text-danger">
                      Alasan: {item.takedown_reason}
                    </p>
                  )}

                  <AdminKosButtons
                    kosId={item.id}
                    title={item.title}
                    status={kosStatus}
                    mobileLayout
                  />
                </article>
              );
            })}
          </div>

          {/* Desktop (>= 768px): Tabel */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-line text-muted text-xs uppercase">
                  <th className="py-2.5 pr-4">Info Kos</th>
                  <th className="py-2.5 pr-4">Pemilik</th>
                  <th className="py-2.5 pr-4">Harga / Bulan</th>
                  <th className="py-2.5 pr-4">Sisa Kamar</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {kosItems.map((item) => {
                  const kosStatus = item.status as KosStatus;
                  const kosType = item.kos_type as KosType;
                  const ownerNama = ownerNameMap.get(item.owner_id) ?? "-";

                  return (
                    <tr key={item.id}>
                      <td className="py-3 pr-4 max-w-xs">
                        <Link
                          href={`/kos/${item.slug}`}
                          className="font-semibold text-ink hover:text-brand-700 block truncate"
                        >
                          {item.title}
                        </Link>
                        <p className="text-xs text-muted truncate">
                          {getKosTypeLabel(kosType)} • {item.kecamatan} • Dekat{" "}
                          {getCampusShortLabel(item.nearest_campus)}
                        </p>
                        {kosStatus === "diturunkan" && item.takedown_reason && (
                          <p className="text-[11px] text-danger mt-0.5 truncate">
                            Alasan: {item.takedown_reason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs text-ink">
                        <p className="font-medium">{ownerNama}</p>
                        <p className="text-muted">
                          {formatTanggalId(item.created_at)}
                        </p>
                      </td>
                      <td className="py-3 pr-4 font-bold text-brand-700 tabular-nums whitespace-nowrap">
                        {formatRupiah(Number(item.price_monthly))}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-ink whitespace-nowrap">
                        {formatKosAvailability({
                          rooms_total:
                            "rooms_total" in item && item.rooms_total !== null
                              ? Number(item.rooms_total)
                              : null,
                          rooms_available:
                            "rooms_available" in item &&
                            item.rooms_available !== null
                              ? Number(item.rooms_available)
                              : null,
                        }) ?? "-"}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getKosStatusBadgeClass(
                            kosStatus
                          )}`}
                        >
                          {getKosStatusLabel(kosStatus)}
                        </span>
                      </td>
                      <td className="py-3">
                        <AdminKosButtons
                          kosId={item.id}
                          title={item.title}
                          status={kosStatus}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      );
    }
  } else if (tab === "rating") {
    const validScore = VALID_SCORES.includes(skor) ? skor : "semua";
    hasActiveFilters = validScore !== "semua";

    const buildRatingsQuery = () => {
      let qb = supabase
        .from("ratings")
        .select(
          "id, listing_id, seller_id, rater_id, score, komentar, created_at, listings(judul)",
          { count: "exact" }
        );

      if (validScore !== "semua") {
        qb = qb.eq("score", Number(validScore));
      }

      return qb.order("created_at", { ascending: false });
    };

    const from = (page - 1) * perPage;
    const to = from + perPage - 1;
    const initialRatingsRes = await buildRatingsQuery().range(from, to);
    let ratings = initialRatingsRes.data;
    const count = initialRatingsRes.count;

    totalCount = count ?? 0;
    const computedPages = Math.max(1, Math.ceil(totalCount / perPage));
    if (page > computedPages && totalCount > 0) {
      page = computedPages;
      const clampedFrom = (page - 1) * perPage;
      const retry = await buildRatingsQuery().range(
        clampedFrom,
        clampedFrom + perPage - 1
      );
      ratings = retry.data;
    }

    const pageProfileIds = Array.from(
      new Set(
        (ratings ?? [])
          .flatMap((r) => [r.seller_id, r.rater_id])
          .filter(Boolean)
      )
    );
    const ratingProfileMap = new Map<string, string>();
    if (pageProfileIds.length > 0) {
      const { data: ratingProfiles } = await supabase
        .from("profiles")
        .select("id, nama")
        .in("id", pageProfileIds);
      for (const rp of ratingProfiles ?? []) {
        ratingProfileMap.set(rp.id, rp.nama);
      }
    }

    if (!ratings || ratings.length === 0) {
      tabContent = (
        <p className="text-sm text-muted py-4">Belum ada rating masuk.</p>
      );
    } else {
      tabContent = (
        <>
          {/* Mobile (< 768px): Kartu bertumpuk */}
          <div className="md:hidden space-y-3">
            {ratings.map((r) => {
              const sellerNama = ratingProfileMap.get(r.seller_id) ?? "Penjual";
              const raterNama = ratingProfileMap.get(r.rater_id) ?? "Pembeli";
              const rawListing = r.listings as
                | { judul?: string }
                | Array<{ judul?: string }>
                | null;
              const listingJudul = Array.isArray(rawListing)
                ? rawListing[0]?.judul
                : rawListing?.judul;

              return (
                <article
                  key={r.id}
                  className="rounded-[14px] border border-line bg-page p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink break-words">
                        {sellerNama}
                      </p>
                      <p className="text-xs text-muted mt-0.5 break-words">
                        Dari {raterNama} • {formatTanggalId(r.created_at)}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pastel-orange text-xs font-bold text-ink shrink-0 tabular-nums">
                      <i
                        className="bi bi-star-fill text-warning text-[11px]"
                        aria-hidden="true"
                      />
                      <span>{r.score}/5</span>
                    </span>
                  </div>

                  {listingJudul && (
                    <p className="text-xs font-medium text-brand-700 break-words">
                      Barang: {listingJudul}
                    </p>
                  )}

                  {r.komentar && (
                    <p className="text-xs text-muted break-words">
                      &ldquo;{r.komentar}&rdquo;
                    </p>
                  )}

                  <AdminDeleteRatingButton
                    ratingId={r.id}
                    sellerNama={sellerNama}
                    listingJudul={listingJudul}
                    mobileLayout
                  />
                </article>
              );
            })}
          </div>

          {/* Desktop (>= 768px): Tabel */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-line text-muted text-xs uppercase">
                  <th className="py-2.5 pr-4">Tanggal</th>
                  <th className="py-2.5 pr-4">Penjual</th>
                  <th className="py-2.5 pr-4">Pemberi Rating</th>
                  <th className="py-2.5 pr-4">Skor &amp; Komentar</th>
                  <th className="py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {ratings.map((r) => {
                  const sellerNama =
                    ratingProfileMap.get(r.seller_id) ?? "Penjual";
                  const raterNama =
                    ratingProfileMap.get(r.rater_id) ?? "Pembeli";
                  const rawListing = r.listings as
                    | { judul?: string }
                    | Array<{ judul?: string }>
                    | null;
                  const listingJudul = Array.isArray(rawListing)
                    ? rawListing[0]?.judul
                    : rawListing?.judul;

                  return (
                    <tr key={r.id}>
                      <td className="py-3 pr-4 whitespace-nowrap text-muted">
                        {formatTanggalId(r.created_at)}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap font-medium text-ink">
                        {sellerNama}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-muted">
                        {raterNama}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-1 font-semibold text-ink">
                          <i
                            className="bi bi-star-fill text-warning text-xs"
                            aria-hidden="true"
                          />
                          <span>{r.score}/5</span>
                          {listingJudul && (
                            <span className="text-xs font-normal text-muted">
                              • {listingJudul}
                            </span>
                          )}
                        </div>
                        {r.komentar && (
                          <p className="text-xs text-muted mt-0.5 line-clamp-2">
                            {r.komentar}
                          </p>
                        )}
                      </td>
                      <td className="py-3 whitespace-nowrap">
                        <AdminDeleteRatingButton
                          ratingId={r.id}
                          sellerNama={sellerNama}
                          listingJudul={listingJudul}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      );
    }
  } else if (tab === "donasi") {
    const validDonationStatus = VALID_DONATION_STATUS.includes(status)
      ? status
      : "semua";
    hasActiveFilters = Boolean(q) || validDonationStatus !== "semua";

    const buildDonationsQuery = (withVerifiedCols: boolean) => {
      let qb = supabase
        .from("donations")
        .select(
          withVerifiedCols
            ? "id, donor_name, amount, message, source, is_anonymous, status, verified_by, verified_at, created_at"
            : "id, donor_name, amount, message, source, is_anonymous, status, created_at",
          { count: "exact" }
        );

      if (q) {
        const safeOr = sanitizePostgrestOrTerm(q);
        if (safeOr) {
          qb = qb.or(
            `donor_name.ilike.%${safeOr}%,message.ilike.%${safeOr}%`
          );
        } else {
          qb = qb.ilike("donor_name", `%${q}%`);
        }
      }

      if (validDonationStatus !== "semua") {
        qb = qb.eq("status", validDonationStatus);
      }

      return qb.order("created_at", { ascending: false });
    };

    const from = (page - 1) * perPage;
    const to = from + perPage - 1;
    let useVerifiedCols = true;
    let initialDonationsRes = await buildDonationsQuery(true).range(from, to);
    if (initialDonationsRes.error) {
      useVerifiedCols = false;
      initialDonationsRes = await buildDonationsQuery(false).range(from, to);
    }
    let donations = initialDonationsRes.data;
    const count = initialDonationsRes.count;

    totalCount = count ?? 0;
    const computedPages = Math.max(1, Math.ceil(totalCount / perPage));
    if (page > computedPages && totalCount > 0) {
      page = computedPages;
      const clampedFrom = (page - 1) * perPage;
      const retry = await buildDonationsQuery(useVerifiedCols).range(
        clampedFrom,
        clampedFrom + perPage - 1
      );
      donations = retry.data;
    }

    tabContent = (
      <AdminDonationsTable donations={(donations ?? []) as unknown as Donation[]} />
    );
  } else if (tab === "saran") {
    const validFeedbackStatus = VALID_FEEDBACK_STATUS.includes(status)
      ? status
      : "semua";
    const validFeedbackCat = VALID_FEEDBACK_CATEGORIES.includes(kategori)
      ? kategori
      : "semua";
    hasActiveFilters =
      Boolean(q) ||
      validFeedbackStatus !== "semua" ||
      validFeedbackCat !== "semua";

    const buildFeedbackQuery = () => {
      let qb = supabase
        .from("feedbacks")
        .select(
          "id, sender_name, contact, category, message, status, created_at",
          { count: "exact" }
        );

      if (q) {
        const safeOr = sanitizePostgrestOrTerm(q);
        if (safeOr) {
          qb = qb.or(
            `sender_name.ilike.%${safeOr}%,message.ilike.%${safeOr}%`
          );
        } else {
          qb = qb.ilike("message", `%${q}%`);
        }
      }

      if (validFeedbackStatus !== "semua") {
        qb = qb.eq("status", validFeedbackStatus);
      }
      if (validFeedbackCat !== "semua") {
        qb = qb.eq("category", validFeedbackCat);
      }

      return qb.order("created_at", { ascending: false });
    };

    const from = (page - 1) * perPage;
    const to = from + perPage - 1;
    const initialFeedbackRes = await buildFeedbackQuery().range(from, to);
    const tableMissing = Boolean(initialFeedbackRes.error);
    let feedbacks = initialFeedbackRes.data;
    const count = tableMissing ? 0 : initialFeedbackRes.count;

    totalCount = count ?? 0;
    const computedPages = Math.max(1, Math.ceil(totalCount / perPage));
    if (!tableMissing && page > computedPages && totalCount > 0) {
      page = computedPages;
      const clampedFrom = (page - 1) * perPage;
      const retry = await buildFeedbackQuery().range(
        clampedFrom,
        clampedFrom + perPage - 1
      );
      feedbacks = retry.data;
    }

    tabContent = (
      <AdminFeedbackTable
        feedbacks={(feedbacks ?? []) as FeedbackItem[]}
        tableMissing={tableMissing}
      />
    );
  } else {
    // tab === "log"
    const validTarget = VALID_LOG_TARGETS.includes(kategori)
      ? kategori
      : "semua";
    hasActiveFilters = Boolean(q) || validTarget !== "semua";

    const buildLogsQuery = () => {
      let qb = supabase
        .from("admin_logs")
        .select(
          "id, actor, action, target_type, target_id, reason, created_at",
          { count: "exact" }
        );

      if (q) {
        const safeOr = sanitizePostgrestOrTerm(q);
        if (safeOr) {
          qb = qb.or(
            `actor.ilike.%${safeOr}%,action.ilike.%${safeOr}%,reason.ilike.%${safeOr}%`
          );
        } else {
          qb = qb.ilike("actor", `%${q}%`);
        }
      }

      if (validTarget !== "semua") {
        qb = qb.eq("target_type", validTarget);
      }

      return qb.order("created_at", { ascending: false });
    };

    const from = (page - 1) * perPage;
    const to = from + perPage - 1;
    const initialLogsRes = await buildLogsQuery().range(from, to);
    const tableMissing = Boolean(initialLogsRes.error);
    let logs = initialLogsRes.data;
    const count = tableMissing ? 0 : initialLogsRes.count;

    totalCount = count ?? 0;
    const computedPages = Math.max(1, Math.ceil(totalCount / perPage));
    if (!tableMissing && page > computedPages && totalCount > 0) {
      page = computedPages;
      const clampedFrom = (page - 1) * perPage;
      const retry = await buildLogsQuery().range(
        clampedFrom,
        clampedFrom + perPage - 1
      );
      logs = retry.data;
    }

    tabContent = (
      <AdminLogsTable
        logs={(logs ?? []) as AdminLog[]}
        tableMissing={tableMissing}
      />
    );
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / perPage));

  const queryState: AdminQueryState = {
    tab,
    page,
    perPage,
    q,
    status:
      tab === "listing"
        ? VALID_LISTING_STATUS.includes(status)
          ? status
          : "semua"
        : tab === "donasi"
        ? VALID_DONATION_STATUS.includes(status)
          ? status
          : "semua"
        : tab === "saran"
        ? VALID_FEEDBACK_STATUS.includes(status)
          ? status
          : "semua"
        : "semua",
    kategori:
      tab === "saran"
        ? VALID_FEEDBACK_CATEGORIES.includes(kategori)
          ? kategori
          : "semua"
        : tab === "log"
        ? VALID_LOG_TARGETS.includes(kategori)
          ? kategori
          : "semua"
        : kategori,
    kecamatan,
    role: VALID_ROLES.includes(role) ? role : "semua",
    aktif: aktif === "aktif" || aktif === "nonaktif" ? aktif : "semua",
    skor: VALID_SCORES.includes(skor) ? skor : "semua",
  };

  return (
    <div className="space-y-5 md:space-y-6">
      {/* Header Halaman Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-ink">
              Panel Manajemen Admin
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-pastel-teal text-brand-700 text-xs font-semibold uppercase whitespace-nowrap">
              {adminProfile.role}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Kelola listing, pengguna, rating transaksi, dan donasi Pasa Prelove secara terstruktur.
          </p>
        </div>
        <Link
          href="/"
          className="px-3.5 py-2 rounded-[12px] border border-line text-xs sm:text-sm font-medium text-ink hover:opacity-80 transition-opacity duration-150 self-start whitespace-nowrap"
        >
          Lihat Etalase Publik
        </Link>
      </div>

      {/* Statistik Ringkas (6 kartu dari COUNT query): 2 kolom mobile, 3 tablet, 6 desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        <div className="rounded-[18px] bg-pastel-teal p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-muted font-semibold whitespace-nowrap truncate">
            Total Listing
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {stats.totalListing.toLocaleString("id-ID")}
          </p>
        </div>
        <div className="rounded-[18px] bg-pastel-green p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-muted font-semibold whitespace-nowrap truncate">
            Listing Aktif
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {stats.activeListing.toLocaleString("id-ID")}
          </p>
        </div>
        <div className="rounded-[18px] bg-pastel-blue p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-muted font-semibold whitespace-nowrap truncate">
            Terjual
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {stats.soldListing.toLocaleString("id-ID")}
          </p>
        </div>
        <div className="rounded-[18px] bg-danger/10 p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-muted font-semibold whitespace-nowrap truncate">
            Diturunkan
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {stats.takedownListing.toLocaleString("id-ID")}
          </p>
        </div>
        <div className="rounded-[18px] bg-pastel-purple p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-muted font-semibold whitespace-nowrap truncate">
            Total Pengguna
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {stats.totalUsers.toLocaleString("id-ID")}
          </p>
        </div>
        <div className="rounded-[18px] bg-pastel-orange p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-muted font-semibold whitespace-nowrap truncate">
            Donasi Pending
          </p>
          <p className="font-display text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {stats.pendingDonation.toLocaleString("id-ID")}
          </p>
        </div>
      </div>

      {/* Tabbed Admin Workspace */}
      <AdminWorkspaceShell
        query={queryState}
        hasExplicitPerPage={hasExplicitPerPage}
        totalCount={totalCount}
        totalPages={totalPages}
        hasActiveFilters={hasActiveFilters}
        pendingDonationCount={stats.pendingDonation}
        newFeedbackCount={stats.newFeedback}
        categories={categories}
        kecamatanList={kecamatanList}
      >
        {tabContent}
      </AdminWorkspaceShell>

      {/* Form Tambah Manual Cepat & Impor Massal hanya muncul di Tab Donasi */}
      {tab === "donasi" && <AdminDonationTools />}
    </div>
  );
}
