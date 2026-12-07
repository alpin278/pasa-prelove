"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { CACHE_TAGS } from "@/lib/queries";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  KECAMATAN_PADANG,
  SITE_URL,
  isValidWhatsapp,
  normalizeWhatsapp,
} from "@/lib/constants";

export interface AuthActionState {
  error?: string;
  message?: string;
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local.",
    };
  }

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const nextPath = String(formData.get("next") ?? "/dashboard");

  if (!email || !password) {
    return { error: "Email dan kata sandi wajib diisi." };
  }

  const supabase = await createClient();
  const { data: signInData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return {
      error:
        error.message === "Invalid login credentials"
          ? "Email atau kata sandi salah."
          : error.message,
    };
  }

  let defaultDestination = "/dashboard";
  if (signInData.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, peran")
      .eq("id", signInData.user.id)
      .single();

    const userRole = profile?.role ?? profile?.peran;
    if (userRole === "super_admin" || userRole === "admin") {
      defaultDestination = "/admin";
    }
  }

  revalidatePath("/", "layout");
  const safeNext =
    nextPath.startsWith("/") && nextPath !== "/dashboard"
      ? nextPath
      : defaultDestination;
  redirect(safeNext);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local.",
    };
  }

  const nama = String(formData.get("nama") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const rawWhatsapp = String(formData.get("whatsapp") ?? "").trim();
  const kecamatan = String(formData.get("kecamatan") ?? "").trim();

  if (nama.length < 2) {
    return { error: "Nama lengkap minimal 2 karakter." };
  }

  if (!email) {
    return { error: "Email wajib diisi." };
  }

  if (password.length < 6) {
    return { error: "Kata sandi minimal 6 karakter." };
  }

  const whatsapp = normalizeWhatsapp(rawWhatsapp);
  if (!isValidWhatsapp(whatsapp)) {
    return {
      error:
        "Nomor WhatsApp wajib format internasional 62 (contoh: 6281234567890, 10–16 digit).",
    };
  }

  const validKecamatan = KECAMATAN_PADANG.some((k) => k.nama === kecamatan);
  if (!validKecamatan) {
    return { error: "Pilih salah satu dari 11 kecamatan di Kota Padang." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${SITE_URL}/auth/callback`,
      data: {
        nama,
        whatsapp,
        kecamatan,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // Pastikan profil terisi jika sesi langsung aktif
  if (data.user && data.session) {
    await supabase.from("profiles").upsert(
      {
        id: data.user.id,
        nama,
        whatsapp,
        kecamatan,
        peran: "seller",
        role: "seller",
        is_active: true,
      },
      { onConflict: "id" }
    );

    revalidatePath("/", "layout");
    redirect("/dashboard");
  }

  return {
    message:
      "Pendaftaran berhasil! Periksa email Anda untuk verifikasi akun sebelum masuk.",
  };
}

export async function logoutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  const cookieStore = await cookies();
  for (const cookie of cookieStore.getAll()) {
    if (cookie.name.startsWith("sb-")) {
      cookieStore.set(cookie.name, "", {
        path: "/",
        maxAge: 0,
        expires: new Date(0),
      });
    }
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function updateProfileAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase belum dikonfigurasi." };
  }

  const nama = String(formData.get("nama") ?? "").trim();
  const rawWhatsapp = String(formData.get("whatsapp") ?? "").trim();
  const kecamatan = String(formData.get("kecamatan") ?? "").trim();

  if (nama.length < 2) {
    return { error: "Nama minimal 2 karakter." };
  }

  const whatsapp = normalizeWhatsapp(rawWhatsapp);
  if (!isValidWhatsapp(whatsapp)) {
    return {
      error:
        "Nomor WhatsApp wajib berformat internasional 62 (contoh: 6281234567890).",
    };
  }

  const validKecamatan = KECAMATAN_PADANG.some((k) => k.nama === kecamatan);
  if (!validKecamatan) {
    return { error: "Pilih kecamatan di Kota Padang." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sesi habis, silakan masuk kembali." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ nama, whatsapp, kecamatan })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/dashboard/profil");
  revalidatePath(`/penjual/${user.id}`);
  return { message: "Profil berhasil diperbarui." };
}
