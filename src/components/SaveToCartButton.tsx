"use client";

import { useEffect, useState } from "react";
import {
  CART_UPDATED_EVENT,
  isInCart,
  toggleCartItem,
  type CartItem,
} from "@/lib/cart";

export function SaveToCartButton({
  item,
  variant = "icon",
}: {
  item: CartItem;
  variant?: "icon" | "button";
}) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    function sync() {
      setSaved(isInCart(item.id));
    }
    sync();
    window.addEventListener(CART_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [item.id]);

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const next = toggleCartItem(item);
    setSaved(next);
  }

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`w-full py-2.5 px-4 rounded-[12px] border text-sm font-semibold flex items-center justify-center gap-2 transition-[transform,opacity] duration-150 active:scale-[0.99] cursor-pointer ${
          saved
            ? "border-brand-500 bg-pastel-teal/60 text-brand-700"
            : "border-line bg-surface text-ink hover:opacity-85"
        }`}
      >
        <i
          className={`bi ${saved ? "bi-heart-fill text-accent-pink" : "bi-heart"}`}
          aria-hidden="true"
        />
        <span>
          {saved ? "Tersimpan di Keranjang Minat" : "Simpan ke Keranjang Minat"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={saved ? "Hapus dari keranjang minat" : "Simpan ke keranjang minat"}
      className="w-8 h-8 rounded-full bg-surface/90 border border-line inline-flex items-center justify-center hover:scale-105 active:scale-95 transition-transform duration-150 cursor-pointer"
    >
      <i
        className={`bi ${
          saved ? "bi-heart-fill text-accent-pink" : "bi-heart text-ink"
        } text-xs`}
        aria-hidden="true"
      />
    </button>
  );
}
