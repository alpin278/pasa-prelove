export interface CartItem {
  id: string;
  slug: string;
  judul: string;
  harga: number;
  kondisi: string;
  kecamatan: string;
  coverUrl: string | null;
  sellerId: string;
  sellerNama: string;
}

export const CART_STORAGE_KEY = "pasa-wishlist-cart";
export const CART_UPDATED_EVENT = "pasa:cart-updated";

export function readCartItems(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as CartItem[];
  } catch {
    return [];
  }
}

function writeCartItems(items: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(CART_UPDATED_EVENT));
  } catch {
    // Abaikan jika penyimpanan peramban penuh atau diblokir
  }
}

export function isInCart(listingId: string): boolean {
  return readCartItems().some((item) => item.id === listingId);
}

export function toggleCartItem(item: CartItem): boolean {
  const current = readCartItems();
  const exists = current.some((x) => x.id === item.id);
  if (exists) {
    writeCartItems(current.filter((x) => x.id !== item.id));
    return false;
  }
  writeCartItems([item, ...current]);
  return true;
}

export function removeCartItem(listingId: string) {
  const current = readCartItems();
  writeCartItems(current.filter((x) => x.id !== listingId));
}

export function clearSellerCartItems(sellerId: string) {
  const current = readCartItems();
  writeCartItems(current.filter((x) => x.sellerId !== sellerId));
}
