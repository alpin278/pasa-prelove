import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerWebhookSupabaseClient } from "@/lib/supabase/service";
import {
  TEST_WEBHOOK_ZERO_UUID,
  extractWebhookPayloadId,
  verifyWebhookToken,
} from "@/lib/webhookAuth";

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

  // Verifikasi token rahasia dari environment variable SAWERIA_WEBHOOK_TOKEN
  const authCheck = verifyWebhookToken({
    request,
    rawBody,
    envName: "SAWERIA_WEBHOOK_TOKEN",
    headerNames: ["x-saweria-webhook-token", "x-saweria-token", "x-webhook-token"],
    hmacHeaderName: "saweria-callback-signature",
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

  const payloadId = extractWebhookPayloadId(payload);

  // Abaikan payload uji dengan zero UUID tanpa menyimpan ke database
  if (payloadId === TEST_WEBHOOK_ZERO_UUID) {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "Payload uji diabaikan." },
      { status: 200 }
    );
  }

  const rawName = String(
    payload.donator_name ?? payload.donor_name ?? "Pendukung Saweria"
  ).trim();
  const rawAmount = Number(
    payload.amount_raw ?? payload.amount ?? payload.nominal ?? 0
  );
  const rawMessage = payload.message ? String(payload.message).trim() : null;
  const isAnonymous =
    Boolean(payload.is_anonymous) || rawName.toLowerCase() === "anonim";

  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "Nominal tidak positif (ping uji)." },
      { status: 200 }
    );
  }

  const supabase = createServerWebhookSupabaseClient();

  // Idempotensi: cegah duplikasi bila raw_payload->>id sudah tercatat
  if (payloadId) {
    const { data: existing } = await supabase
      .from("donations")
      .select("id")
      .eq("source", "saweria")
      .filter("raw_payload->>id", "eq", payloadId)
      .limit(1);

    if (existing && existing.length > 0) {
      return NextResponse.json(
        { ok: true, duplicate: true, ignored: true },
        { status: 200 }
      );
    }
  }

  const storedPayload =
    payloadId && payload.id === undefined
      ? { ...payload, id: payloadId }
      : payload;

  const { error } = await supabase.from("donations").insert({
    donor_name: rawName || "Anonim",
    amount: Math.round(rawAmount),
    message: rawMessage || null,
    source: "saweria",
    is_anonymous: isAnonymous,
    status: "pending",
    raw_payload: storedPayload,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, status: "pending" }, { status: 200 });
}
