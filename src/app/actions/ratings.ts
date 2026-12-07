"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface SubmitRatingResult {
  ok: boolean;
  error?: string;
  sellerId?: string;
}

export async function submitRatingAction(input: {
  code: string;
  score: number;
  komentar?: string;
}): Promise<SubmitRatingResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase belum dikonfigurasi." };
  }

  const cleanCode = input.code.trim().toUpperCase();
  if (!cleanCode) {
    return { ok: false, error: "Kode transaksi wajib diisi." };
  }

  const score = Math.round(Number(input.score));
  if (!Number.isFinite(score) || score < 1 || score > 5) {
    return { ok: false, error: "Pilih skor bintang antara 1 sampai 5." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      error: "Pembeli wajib login terlebih dahulu untuk memberi rating.",
    };
  }

  const { data, error } = await supabase.rpc("submit_rating_with_code", {
    p_code: cleanCode,
    p_score: score,
    p_komentar: input.komentar?.trim() || null,
  });

  if (error) {
    return {
      ok: false,
      error: error.message || "Gagal mengirim rating.",
    };
  }

  const row = Array.isArray(data) ? data[0] : data;
  const sellerId = row?.seller_id as string | undefined;

  revalidateTag(CACHE_TAGS.ratings);
  revalidateTag(CACHE_TAGS.listings);
  revalidatePath("/");
  revalidatePath("/jelajah");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  if (sellerId) {
    revalidatePath(`/penjual/${sellerId}`);
  }

  return { ok: true, sellerId };
}
