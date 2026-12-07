import crypto from "node:crypto";
import type { NextRequest } from "next/server";

export const TEST_WEBHOOK_ZERO_UUID = "00000000-0000-0000-0000-000000000000";

export function extractWebhookPayloadId(
  payload: Record<string, unknown>
): string | null {
  const raw = payload.id ?? payload.transaction_id ?? payload.donation_id;
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  return trimmed.length > 0 ? trimmed : null;
}

export interface WebhookVerifyResult {
  ok: boolean;
  status: number;
  error?: string;
}

function timingSafeMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifikasi token rahasia webhook dari environment variable (hanya di server).
 * Mendukung header khusus, Authorization Bearer / raw, query ?token=...,
 * serta opsional validasi HMAC-SHA256 pada body mentah (untuk Saweria).
 */
export function verifyWebhookToken(options: {
  request: NextRequest;
  rawBody: string;
  envName: "SAWERIA_WEBHOOK_TOKEN" | "SOCIABUZZ_WEBHOOK_TOKEN";
  headerNames: string[];
  hmacHeaderName?: string;
}): WebhookVerifyResult {
  if (typeof window !== "undefined") {
    throw new Error("verifyWebhookToken hanya boleh dipanggil di sisi server.");
  }

  const expected = process.env[options.envName]?.trim();
  if (!expected) {
    return {
      ok: false,
      status: 503,
      error: `Environment variable ${options.envName} belum diatur di server.`,
    };
  }

  // 1. Cek HMAC-SHA256 bila provider mengirim header signature (mis. Saweria)
  if (options.hmacHeaderName) {
    const sig = options.request.headers.get(options.hmacHeaderName)?.trim();
    if (sig) {
      const cleanSig = sig.replace(/^sha256=/i, "");
      const computedHex = crypto
        .createHmac("sha256", expected)
        .update(options.rawBody, "utf8")
        .digest("hex");
      if (timingSafeMatch(cleanSig, computedHex) || timingSafeMatch(sig, expected)) {
        return { ok: true, status: 200 };
      }
    }
  }

  // 2. Cek header token eksplisit
  const candidates: string[] = [];
  for (const headerName of options.headerNames) {
    const val = options.request.headers.get(headerName)?.trim();
    if (val) candidates.push(val);
  }

  // 3. Cek Authorization header (Bearer <token> atau token langsung)
  const authHeader = options.request.headers.get("authorization")?.trim();
  if (authHeader) {
    candidates.push(authHeader);
    if (authHeader.toLowerCase().startsWith("bearer ")) {
      candidates.push(authHeader.slice(7).trim());
    }
  }

  // 4. Cek query param ?token=<token> (umum pada URL webhook Saweria/Sociabuzz)
  const queryToken = options.request.nextUrl.searchParams.get("token")?.trim();
  if (queryToken) {
    candidates.push(queryToken);
  }

  for (const candidate of candidates) {
    if (candidate && timingSafeMatch(candidate, expected)) {
      return { ok: true, status: 200 };
    }
  }

  return {
    ok: false,
    status: 401,
    error: "Token webhook tidak valid atau tidak disertakan.",
  };
}
