import type { Metadata } from "next";
import { requireSeller } from "@/lib/auth";
import { ProfileForm } from "@/components/dashboard/ProfileForm";

export const metadata: Metadata = {
  title: "Pengaturan Profil",
};

export default async function DashboardProfilPage() {
  const { profile } = await requireSeller("/dashboard/profil");

  return (
    <div className="bg-surface border border-line rounded-[20px] p-6">
      <h1 className="font-display text-2xl font-bold text-ink mb-1">
        Pengaturan Profil
      </h1>
      <p className="text-sm text-muted mb-6">
        Informasi nama dan kecamatan tampil di profil publik Anda. Nomor WhatsApp hanya dipakai untuk tautan wa.me.
      </p>

      {profile ? (
        <ProfileForm profile={profile} />
      ) : (
        <p className="text-sm text-danger">
          Data profil tidak ditemukan. Pastikan trigger database sudah dijalankan.
        </p>
      )}
    </div>
  );
}
