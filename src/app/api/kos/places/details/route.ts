import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  checkPlacesRateLimit,
  fetchGooglePlaceDetails,
} from "@/lib/placesServer";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Layanan belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Masuk akun terlebih dahulu." },
      { status: 401 }
    );
  }

  const rate = checkPlacesRateLimit(user.id, "details");
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "Terlalu banyak permintaan detail lokasi. Silakan isi alamat secara manual.",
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

  let body: { placeId?: unknown; sessionToken?: unknown };
  try {
    body = (await request.json()) as {
      placeId?: unknown;
      sessionToken?: unknown;
    };
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak valid." },
      { status: 400 }
    );
  }

  const placeId = typeof body.placeId === "string" ? body.placeId.trim() : "";
  const sessionToken =
    typeof body.sessionToken === "string" ? body.sessionToken.trim() : undefined;

  if (!placeId || placeId.length > 256) {
    return NextResponse.json(
      { error: "ID tempat tidak valid." },
      { status: 400 }
    );
  }

  const details = await fetchGooglePlaceDetails(placeId, sessionToken);
  if (!details) {
    return NextResponse.json(
      {
        error:
          "Gagal mengambil detail lokasi. Anda tetap bisa mengisi alamat dan tautan Google Maps secara manual.",
        fallbackManual: true,
      },
      { status: 502 }
    );
  }

  return NextResponse.json(details);
}
