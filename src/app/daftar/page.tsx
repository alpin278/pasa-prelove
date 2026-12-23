import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { isAdminRole } from "@/lib/constants";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daftar Penjual dan Pemilik Kos",
};

export default async function DaftarPage() {
  const { user, profile } = await getCurrentUserAndProfile();

  if (user) {
    if (isAdminRole(profile?.role ?? profile?.peran)) {
      redirect("/admin");
    }
    redirect("/dashboard");
  }

  return (
    <div className="w-full max-w-md mx-auto px-4 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:pt-6 sm:pb-12">
      <div className="bg-surface border border-line rounded-[20px] p-5 sm:p-8">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-ink mb-1">
          Daftar Akun Penjual dan Pemilik Kos
        </h1>
        <p className="text-sm text-muted mb-5 sm:mb-6">
          Gratis tanpa biaya langganan. Satu akun untuk jual barang preloved dan pasang info kos, langsung tayang di seluruh Kota Padang.
        </p>
        <RegisterForm />
      </div>
    </div>
  );
}
