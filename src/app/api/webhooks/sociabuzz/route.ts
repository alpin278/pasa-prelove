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

function pickFirstNonEmptyString(values: unknown[]): string {
  for (const val of values) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return "";
}

function isSociabuzzTestPayload(payload: Record<string, unknown>): boolean {
  // 1. Cek discount.promo_code === "TEST"
  const discount = payload.discount;
  if (discount && typeof discount === "object" && !Array.isArray(discount)) {
    const promo = (discount as Record<string, unknown>).promo_code;
    if (typeof promo === "string" && promo.trim().toUpperCase() === "TEST") {
      return true;
    }
  }
  if (
    typeof payload.promo_code === "string" &&
    payload.promo_code.trim().toUpperCase() === "TEST"
  ) {
    return true;
  }

  // 2. Cek email berakhiran example.com
  const emailCandidates = [
    payload.email,
    payload.email_supporter,
    payload.supporter_email,
    payload.buyer_email,
  ];
  for (const rawEmail of emailCandidates) {
    if (typeof rawEmail === "string") {
      const lower = rawEmail.trim().toLowerCase();
      if (lower.endsWith("@example.com") || lower.endsWith(".example.com") || lower === "example.com") {
        return true;
      }
    }
  }

  return false;
}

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

  const payloadId = extractWebhookPayloadId(payload);

  // Abaikan payload uji (zero UUID, discount.promo_code TEST, atau email example.com)
  if (payloadId === TEST_WEBHOOK_ZERO_UUID || isSociabuzzTestPayload(payload)) {
    return NextResponse.json(
      { ok: true, ignored: true, reason: "Payload uji Sociabuzz diabaikan." },
      { status: 200 }
    );
  }

  const rawName =
    pickFirstNonEmptyString([
      payload.supporter_name,
      payload.buyer_name,
      payload.name,
      payload.supporter,
      payload.donor_name,
    ]) || "Pendukung Sociabuzz";

  const rawAmount = Number(
    payload.amount_settled ?? payload.amount ?? payload.price ?? 0
  );

  const rawMessage =
    pickFirstNonEmptyString([
      payload.message,
      payload.note,
      payload.support_message,
    ]) || null;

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

  // Idempotensi: cegah duplikasi bila raw_payload->>id sudah tercatat
  if (payloadId) {
    const { data: existing } = await supabase
      .from("donations")
      .select("id")
      .eq("source", "sociabuzz")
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
    message: rawMessage,
    source: "sociabuzz",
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
