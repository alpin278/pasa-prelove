import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { isAdminRole } from "@/lib/constants";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Masuk Penjual dan Pemilik Kos",
};

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    confirmed?: string;
    authError?: string;
    email?: string;
  }>;
}) {
  const [{ user, profile }, params] = await Promise.all([
    getCurrentUserAndProfile(),
    searchParams,
  ]);

  if (user) {
    if (isAdminRole(profile?.role ?? profile?.peran)) {
      redirect("/admin");
    }
    const target =
      params.next &&
      params.next.startsWith("/") &&
      !params.next.startsWith("//") &&
      !params.next.startsWith("/admin")
        ? params.next
        : "/dashboard";
    redirect(target);
  }

  const nextPath = params.next ?? "/dashboard";

  return (
    <div className="w-full max-w-md mx-auto px-4 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:pt-6 sm:pb-12">
      <div className="bg-surface border border-line rounded-[20px] p-5 sm:p-8">
        <h1 className="font-display text-xl sm:text-2xl font-bold text-ink mb-1">
          Masuk Penjual dan Pemilik Kos
        </h1>
        <p className="text-sm text-muted mb-5 sm:mb-6">
          Satu akun untuk mengelola barang preloved dan info kos Anda di Kota Padang. Pembeli dan pencari kos tidak perlu akun.
        </p>
        <LoginForm
          nextPath={nextPath}
          confirmed={params.confirmed === "1"}
          authError={params.authError}
          initialEmail={params.email ?? ""}
        />
      </div>
    </div>
  );
}
