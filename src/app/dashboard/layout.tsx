import Link from "next/link";
import { requireSeller } from "@/lib/auth";
import { isAdminRole } from "@/lib/constants";
import { AvatarInisial } from "@/components/ui/AvatarInisial";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await requireSeller("/dashboard");
  const canAccessAdmin = isAdminRole(profile?.role ?? profile?.peran);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-6">
        <aside className="w-full md:w-60 shrink-0">
          <div className="bg-surface border border-line rounded-[20px] p-4 space-y-2">
            <div className="pb-3 mb-2 border-b border-line flex items-center gap-3">
              <AvatarInisial
                nama={profile?.nama}
                email={user.email}
                fotoUrl={profile?.foto_url}
                size="md"
              />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                  {profile?.role === "super_admin"
                    ? "Akun Super Admin"
                    : profile?.role === "admin"
                    ? "Akun Admin"
                    : "Panel Penjual"}
                </p>
                <p className="font-display font-bold text-ink truncate">
                  {profile?.nama ?? "Penjual"}
                </p>
                <p className="text-xs text-muted truncate">
                  <i className="bi bi-geo-alt mr-1" aria-hidden="true" />
                  {profile?.kecamatan ?? "Kota Padang"}
                </p>
              </div>
            </div>

            <nav className="flex md:flex-col gap-1 overflow-x-auto text-sm">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 px-3 py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 whitespace-nowrap"
              >
                <i className="bi bi-grid" aria-hidden="true" />
                <span>Barang Saya</span>
              </Link>
              <Link
                href="/dashboard/tambah"
                className="flex items-center gap-2 px-3 py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 whitespace-nowrap"
              >
                <i className="bi bi-plus-circle" aria-hidden="true" />
                <span>Tambah Barang</span>
              </Link>
              <Link
                href="/dashboard/kos"
                className="flex items-center gap-2 px-3 py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 whitespace-nowrap"
              >
                <i className="bi bi-house-door" aria-hidden="true" />
                <span>Kos Saya</span>
              </Link>
              <Link
                href="/dashboard/kos/tambah"
                className="flex items-center gap-2 px-3 py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 whitespace-nowrap"
              >
                <i className="bi bi-house-add" aria-hidden="true" />
                <span>Tambah Kos</span>
              </Link>
              <Link
                href="/dashboard/profil"
                className="flex items-center gap-2 px-3 py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 whitespace-nowrap"
              >
                <i className="bi bi-person" aria-hidden="true" />
                <span>Profil Saya</span>
              </Link>
              <Link
                href="/rating"
                className="flex items-center gap-2 px-3 py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 whitespace-nowrap"
              >
                <i className="bi bi-star" aria-hidden="true" />
                <span>Beri Rating</span>
              </Link>
              {profile?.id && (
                <Link
                  href={`/penjual/${profile.id}`}
                  className="flex items-center gap-2 px-3 py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 whitespace-nowrap"
                >
                  <i className="bi bi-eye" aria-hidden="true" />
                  <span>Lihat Profil Publik</span>
                </Link>
              )}
              {canAccessAdmin && (
                <Link
                  href="/admin"
                  className="flex items-center gap-2 px-3 py-2 rounded-[12px] text-brand-700 font-semibold hover:bg-pastel-teal/60 whitespace-nowrap"
                >
                  <i className="bi bi-shield-check" aria-hidden="true" />
                  <span>Panel Admin</span>
                </Link>
              )}
            </nav>
          </div>
        </aside>

        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
