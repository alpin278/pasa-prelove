import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  checkPlacesRateLimit,
  fetchGooglePlacesAutocomplete,
  fetchPhotonAutocomplete,
} from "@/lib/placesServer";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Layanan belum dikonfigurasi.", suggestions: [] },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Masuk akun terlebih dahulu untuk mencari alamat." },
      { status: 401 }
    );
  }

  const rate = checkPlacesRateLimit(user.id, "autocomplete");
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Terlalu banyak pencarian alamat. Silakan coba sebentar lagi atau isi alamat secara manual.",
        suggestions: [],
        fallbackManual: true,
      },
      {
        status: 429,
        headers: rate.retryAfterSec
          ? { "Retry-After": String(rate.retryAfterSec) }
          : undefined,
      }
    );
  }

  let body: { input?: unknown; sessionToken?: unknown };
  try {
    body = (await request.json()) as { input?: unknown; sessionToken?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak valid.", suggestions: [] },
      { status: 400 }
    );
  }

  const input = typeof body.input === "string" ? body.input.trim() : "";
  const sessionToken =
    typeof body.sessionToken === "string" ? body.sessionToken.trim() : undefined;

  if (input.length < 3) {
    return NextResponse.json({ suggestions: [] });
  }

  const safeInput = input.slice(0, 160);

  // 1. Sumber utama: Google Places API (New)
  const googleRes = await fetchGooglePlacesAutocomplete(safeInput, sessionToken);
  if (googleRes.ok && googleRes.suggestions.length > 0) {
    return NextResponse.json({ suggestions: googleRes.suggestions });
  }

  // 2. Fallback otomatis: Photon OpenStreetMap bila Google gagal, kuota habis, atau hasil kosong
  const photonRes = await fetchPhotonAutocomplete(safeInput);
  if (photonRes.ok) {
    return NextResponse.json({ suggestions: photonRes.suggestions });
  }

  // 3. Bila Google berhasil tapi kosong & Photon gagal -> kembalikan kosong dengan tenang
  if (googleRes.ok) {
    return NextResponse.json({ suggestions: [] });
  }

  // 4. Kedua sumber gagal -> arahkan pengguna ke cara manual
  return NextResponse.json(
    {
      error: "Pencarian alamat sedang tidak tersedia. Silakan isi alamat secara manual.",
      suggestions: [],
      fallbackManual: true,
    },
    { status: 503 }
  );
}
