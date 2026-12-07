import { NextResponse, type NextRequest } from "next/server";
import { createServiceRoleAdminClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Pembatasan frekuensi panggilan per IP + uid (maks 1 panggilan / 2.5 detik dan 25 / menit)
const RATE_WINDOW_MS = 60_000;
const MIN_INTERVAL_MS = 2_500;
const MAX_CALLS_PER_WINDOW = 25;

interface RateBucket {
  count: number;
  windowStart: number;
  lastCall: number;
}

const rateBuckets = new Map<string, RateBucket>();

function isRateLimited(key: string, now: number): boolean {
  // Bersihkan map jika terlalu besar agar memori tetap kecil
  if (rateBuckets.size > 2000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (now - v.windowStart > RATE_WINDOW_MS) {
        rateBuckets.delete(k);
      }
    }
  }

  const existing = rateBuckets.get(key);
  if (!existing || now - existing.windowStart > RATE_WINDOW_MS) {
    rateBuckets.set(key, { count: 1, windowStart: now, lastCall: now });
    return false;
  }

  if (now - existing.lastCall < MIN_INTERVAL_MS) {
    return true;
  }

  if (existing.count >= MAX_CALLS_PER_WINDOW) {
    return true;
  }

  existing.count += 1;
  existing.lastCall = now;
  return false;
}

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Memeriksa status konfirmasi email pendaftar (email_confirmed_at) memakai service role di server.
 * Hanya mengembalikan { confirmed: boolean } tanpa data pribadi apa pun.
 */
export async function GET(request: NextRequest) {
  const uid = request.nextUrl.searchParams.get("uid")?.trim() ?? "";

  if (!UUID_REGEX.test(uid)) {
    return NextResponse.json(
      { confirmed: false },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const now = Date.now();
  const rateKey = `${getClientIp(request)}:${uid}`;
  if (isRateLimited(rateKey, now)) {
    return NextResponse.json(
      { confirmed: false },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": "4",
        },
      }
    );
  }

  const adminSupabase = createServiceRoleAdminClient();
  if (!adminSupabase) {
    return NextResponse.json(
      { confirmed: false },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const { data, error } = await adminSupabase.auth.admin.getUserById(uid);
    if (error || !data?.user) {
      return NextResponse.json(
        { confirmed: false },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const confirmed = Boolean(data.user.email_confirmed_at);
    return NextResponse.json(
      { confirmed },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { confirmed: false },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}
