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
                    : "Akun Saya"}
                </p>
                <p className="font-display font-bold text-ink truncate">
                  {profile?.nama ?? "Pengguna"}
                </p>
                <p className="text-xs text-muted truncate">
                  <i className="bi bi-geo-alt mr-1" aria-hidden="true" />
                  {profile?.kecamatan ?? "Kota Padang"}
                </p>
              </div>
            </div>

            <nav className="grid grid-cols-4 md:flex md:flex-col gap-1.5 md:gap-1 text-sm">
              <Link href="/dashboard" className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-2 px-1 py-2.5 md:px-3 md:py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 text-center md:text-left">
                <i className="bi bi-grid text-lg md:text-base" aria-hidden="true" />
                <span className="text-[11px] md:text-sm leading-tight">Barang Saya</span>
              </Link>
              <Link href="/dashboard/tambah" className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-2 px-1 py-2.5 md:px-3 md:py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 text-center md:text-left">
                <i className="bi bi-plus-circle text-lg md:text-base" aria-hidden="true" />
                <span className="text-[11px] md:text-sm leading-tight">Tambah Barang</span>
              </Link>
              <Link href="/dashboard/kos" className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-2 px-1 py-2.5 md:px-3 md:py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 text-center md:text-left">
                <i className="bi bi-house-door text-lg md:text-base" aria-hidden="true" />
                <span className="text-[11px] md:text-sm leading-tight">Kos Saya</span>
              </Link>
              <Link href="/dashboard/kos/tambah" className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-2 px-1 py-2.5 md:px-3 md:py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 text-center md:text-left">
                <i className="bi bi-house-add text-lg md:text-base" aria-hidden="true" />
                <span className="text-[11px] md:text-sm leading-tight">Pasang Kos</span>
              </Link>
              <Link href="/dashboard/profil" className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-2 px-1 py-2.5 md:px-3 md:py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 text-center md:text-left">
                <i className="bi bi-person text-lg md:text-base" aria-hidden="true" />
                <span className="text-[11px] md:text-sm leading-tight">Profil Saya</span>
              </Link>
              {profile?.id && (
                <Link href={`/penjual/${profile.id}`} className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-2 px-1 py-2.5 md:px-3 md:py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 text-center md:text-left">
                  <i className="bi bi-eye text-lg md:text-base" aria-hidden="true" />
                  <span className="text-[11px] md:text-sm leading-tight">Profil Publik</span>
                </Link>
              )}
              {canAccessAdmin && (
                <Link
                  href="/admin"
                  className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-2 px-1 py-2.5 md:px-3 md:py-2 rounded-[12px] text-ink hover:bg-pastel-teal/60 text-center md:text-left text-brand-700 font-semibold"
                >
                  <i className="bi bi-shield-check text-lg md:text-base" aria-hidden="true" />
                  <span className="text-[11px] md:text-sm leading-tight">Panel Admin</span>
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
