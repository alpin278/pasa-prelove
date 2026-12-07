import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerWebhookSupabaseClient } from "@/lib/supabase/service";
import { verifyWebhookToken } from "@/lib/webhookAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Gagal membaca body permintaan." },
      { status: 400 }
    );
  }

  // Verifikasi token rahasia dari environment variable SOCIABUZZ_WEBHOOK_TOKEN
  const authCheck = verifyWebhookToken({
    request,
    rawBody,
    envName: "SOCIABUZZ_WEBHOOK_TOKEN",
    headerNames: [
      "x-sociabuzz-webhook-token",
      "x-sociabuzz-token",
      "x-webhook-token",
    ],
  });

  if (!authCheck.ok) {
    return NextResponse.json(
      { ok: false, error: authCheck.error },
      { status: authCheck.status }
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const rawName = String(
    payload.supporter ??
      payload.supporter_name ??
      payload.donor_name ??
      "Pendukung Sociabuzz"
  ).trim();
  const rawAmount = Number(
    payload.amount_settled ?? payload.amount ?? payload.price ?? 0
  );
  const rawMessage =
    payload.message ?? payload.support_message
      ? String(payload.message ?? payload.support_message).trim()
      : null;
  const isAnonymous =
    Boolean(payload.is_anonymous ?? payload.hide_name) ||
    rawName.toLowerCase() === "anonim";

  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "Nominal tidak positif (ping uji)." },
      { status: 200 }
    );
  }

  const supabase = createServerWebhookSupabaseClient();

  const { error } = await supabase.from("donations").insert({
    donor_name: rawName || "Anonim",
    amount: Math.round(rawAmount),
    message: rawMessage || null,
    source: "sociabuzz",
    is_anonymous: isAnonymous,
    status: "pending",
    raw_payload: payload,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, status: "pending" }, { status: 200 });
}
