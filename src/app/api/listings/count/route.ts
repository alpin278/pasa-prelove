import { NextRequest, NextResponse } from "next/server";
import { getPublicListingsCount } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const count = await getPublicListingsCount({
    q: searchParams.get("q") ?? undefined,
    kategori: searchParams.get("kategori") ?? undefined,
    minHarga: searchParams.get("minHarga") ?? undefined,
    maxHarga: searchParams.get("maxHarga") ?? undefined,
    kondisi: searchParams.get("kondisi") ?? undefined,
    kecamatan: searchParams.get("kecamatan") ?? undefined,
    kelurahan: searchParams.get("kelurahan") ?? undefined,
    nego: searchParams.get("nego") ?? undefined,
  });

  return NextResponse.json(
    { count },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
