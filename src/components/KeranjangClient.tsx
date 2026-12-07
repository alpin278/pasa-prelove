"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatRupiah } from "@/lib/constants";
import {
  CART_UPDATED_EVENT,
  clearSellerCartItems,
  readCartItems,
  removeCartItem,
  type CartItem,
} from "@/lib/cart";

export function KeranjangClient() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    function sync() {
      setItems(readCartItems());
      setLoaded(true);
    }
    sync();
    window.addEventListener(CART_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const groups = useMemo(() => {
    const map = new Map<
      string,
      { sellerId: string; sellerNama: string; items: CartItem[] }
    >();
    for (const item of items) {
      const existing = map.get(item.sellerId);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(item.sellerId, {
          sellerId: item.sellerId,
          sellerNama: item.sellerNama,
          items: [item],
        });
      }
    }
    return Array.from(map.values());
  }, [items]);

  async function handleChatSellerGroup(sellerId: string, sellerItems: CartItem[]) {
    const first = sellerItems[0];
    if (!first) return;
    try {
      const res = await fetch("/api/wa-click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: first.id,
          listingUrl: `${window.location.origin}/barang/${first.slug}`,
        }),
      });
      const payload = (await res.json()) as { url?: string };
      if (!res.ok || !payload.url) return;

      const base = payload.url.split("?")[0];
      const listText = sellerItems
        .map(
          (x, idx) =>
            `${idx + 1}. ${x.judul} (${formatRupiah(x.harga)}) — ${
              window.location.origin
            }/barang/${x.slug}`
        )
        .join("\n");
      const message = `Halo Kak, saya tertarik dengan barang berikut di Pasa Prelove:\n\n${listText}\n\nApakah masih tersedia untuk COD di Padang?`;
      window.open(
        `${base}?text=${encodeURIComponent(message)}`,
        "_blank",
        "noopener,noreferrer"
      );
    } catch {
      // Fallback arahkan ke detail barang pertama
      window.location.href = `/barang/${first.slug}`;
    }
  }

  if (!loaded) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 rounded-[20px] bg-surface border border-line" />
        <div className="h-24 rounded-[20px] bg-surface border border-line" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-[20px] bg-surface border border-line p-10 text-center space-y-3">
        <span className="w-14 h-14 rounded-full bg-pastel-teal text-brand-700 inline-flex items-center justify-center mx-auto">
          <i className="bi bi-cart3 text-2xl" aria-hidden="true" />
        </span>
        <h2 className="font-display text-lg font-bold text-ink">
          Keranjang minat masih kosong
        </h2>
        <p className="text-sm text-muted max-w-md mx-auto">
          Tekan ikon hati di kartu barang untuk menyimpan barang yang Anda minati tanpa perlu login.
        </p>
        <Link
          href="/jelajah"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-brand-600 text-white text-sm font-semibold hover:opacity-95 transition-opacity duration-150"
        >
          <i className="bi bi-grid" aria-hidden="true" />
          <span>Jelajah Barang</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section
          key={group.sellerId}
          className="bg-surface border border-line rounded-[20px] p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted font-semibold">
                Penjual
              </p>
              <Link
                href={`/penjual/${group.sellerId}`}
                className="font-display text-base font-bold text-ink hover:text-brand-700"
              >
                {group.sellerNama}
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleChatSellerGroup(group.sellerId, group.items)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[12px] bg-whatsapp text-white text-xs font-semibold hover:opacity-95 transition-opacity duration-150 cursor-pointer"
              >
                <i className="bi bi-whatsapp" aria-hidden="true" />
                <span>Chat Penjual ({group.items.length})</span>
              </button>
              <button
                type="button"
                onClick={() => clearSellerCartItems(group.sellerId)}
                aria-label="Hapus semua dari penjual ini"
                className="px-3 py-2 rounded-[12px] border border-line text-xs text-muted hover:text-danger transition-opacity duration-150 cursor-pointer"
              >
                Bersihkan
              </button>
            </div>
          </div>

          <div className="divide-y divide-line">
            {group.items.map((item) => (
              <div
                key={item.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center gap-3"
              >
                <Link
                  href={`/barang/${item.slug}`}
                  className="relative w-20 aspect-[4/3] rounded-[12px] overflow-hidden bg-page border border-line shrink-0"
                >
                  {item.coverUrl ? (
                    <Image
                      src={item.coverUrl}
                      alt={item.judul}
                      fill
                      sizes="80px"
                      loading="lazy"
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted">
                      <i className="bi bi-image" aria-hidden="true" />
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    href={`/barang/${item.slug}`}
                    className="text-sm font-semibold text-ink hover:text-brand-700 line-clamp-1"
                  >
                    {item.judul}
                  </Link>
                  <p className="font-display text-sm font-bold text-brand-700 tabular-nums">
                    {formatRupiah(item.harga)}
                  </p>
                  <p className="text-xs text-muted truncate">
                    {item.kondisi} • {item.kecamatan}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeCartItem(item.id)}
                  aria-label={`Hapus ${item.judul}`}
                  className="w-10 h-10 rounded-[12px] border border-line inline-flex items-center justify-center text-danger hover:opacity-80 shrink-0 cursor-pointer"
                >
                  <i className="bi bi-trash" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
