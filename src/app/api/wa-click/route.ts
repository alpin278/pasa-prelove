import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { buildWhatsappMessage } from "@/lib/constants";

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  let body: { listingId?: string; listingUrl?: string };
  try {
    body = (await request.json()) as { listingId?: string; listingUrl?: string };
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak valid." },
      { status: 400 }
    );
  }

  const listingId = body.listingId?.trim();
  if (!listingId) {
    return NextResponse.json(
      { error: "ID listing wajib disertakan." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("record_wa_click", {
    p_listing_id: listingId,
  });

  if (error || !data || !Array.isArray(data) || data.length === 0) {
    return NextResponse.json(
      {
        error:
          error?.message ??
          "Listing tidak ditemukan atau sudah tidak aktif.",
      },
      { status: 404 }
    );
  }

  const row = data[0] as {
    wa_base_url: string;
    judul: string;
    harga: number;
    slug: string;
  };

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    request.nextUrl.origin;
  const listingUrl =
    body.listingUrl && body.listingUrl.startsWith("http")
      ? body.listingUrl
      : `${origin}/barang/${row.slug}`;

  const message = buildWhatsappMessage({
    judul: row.judul,
    harga: Number(row.harga),
    listingUrl,
  });

  const url = `${row.wa_base_url}?text=${encodeURIComponent(message)}`;

  return NextResponse.json({ url });
}
