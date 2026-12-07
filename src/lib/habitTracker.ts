export const HABIT_COOKIE_NAME = "pasa-prefs";
const MAX_CATEGORIES = 6;
const MAX_KECAMATAN = 4;
const MAX_TERMS = 6;

export interface UserHabitPrefs {
  cats: Record<string, number>;
  kecs: Record<string, number>;
  terms: string[];
}

const EMPTY_PREFS: UserHabitPrefs = {
  cats: {},
  kecs: {},
  terms: [],
};

const STOP_WORDS = new Set([
  "dan",
  "yang",
  "untuk",
  "dengan",
  "dari",
  "atau",
  "di",
  "ke",
  "ini",
  "itu",
  "barang",
  "bekas",
  "preloved",
  "padang",
  "murah",
  "jual",
  "baru",
]);

function trimTopEntries(
  map: Record<string, number>,
  maxItems: number
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(map)
      .filter(([k, v]) => k.length > 0 && Number.isFinite(v) && v > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, maxItems)
  );
}

function extractKeywords(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .slice(0, 3);
}

export function parseHabitCookie(rawValue?: string | null): UserHabitPrefs {
  if (!rawValue) return { cats: {}, kecs: {}, terms: [] };
  try {
    const decoded = decodeURIComponent(rawValue);
    const parsed = JSON.parse(decoded) as Partial<UserHabitPrefs>;
    const cats: Record<string, number> = {};
    if (parsed.cats && typeof parsed.cats === "object") {
      for (const [k, v] of Object.entries(parsed.cats)) {
        if (typeof k === "string" && typeof v === "number" && v > 0) {
          cats[k.slice(0, 48)] = Math.min(Math.round(v), 50);
        }
      }
    }
    const kecs: Record<string, number> = {};
    if (parsed.kecs && typeof parsed.kecs === "object") {
      for (const [k, v] of Object.entries(parsed.kecs)) {
        if (typeof k === "string" && typeof v === "number" && v > 0) {
          kecs[k.slice(0, 48)] = Math.min(Math.round(v), 50);
        }
      }
    }
    const terms = Array.isArray(parsed.terms)
      ? parsed.terms
          .filter((t): t is string => typeof t === "string" && t.length >= 3)
          .slice(0, MAX_TERMS)
      : [];

    return {
      cats: trimTopEntries(cats, MAX_CATEGORIES),
      kecs: trimTopEntries(kecs, MAX_KECAMATAN),
      terms,
    };
  } catch {
    return { ...EMPTY_PREFS };
  }
}

export function hasRecordedHabits(prefs: UserHabitPrefs): boolean {
  return (
    Object.keys(prefs.cats).length > 0 ||
    Object.keys(prefs.kecs).length > 0 ||
    prefs.terms.length > 0
  );
}

function readBrowserCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length);
    }
  }
  return null;
}

/**
 * Mencatat sinyal kebiasaan pengunjung (kategori diklik, barang dilihat, pencarian, atau klik WA)
 * ke cookie ringan 'pasa-prefs' agar tab Rekomendasi di Beranda otomatis menyesuaikan.
 */
export function recordHabitSignal(signal: {
  categorySlug?: string | null;
  kecamatan?: string | null;
  keyword?: string | null;
  weight?: number;
}) {
  if (typeof document === "undefined") return;

  const weight = Math.max(1, Math.min(signal.weight ?? 2, 10));
  const current = parseHabitCookie(readBrowserCookie(HABIT_COOKIE_NAME));

  if (signal.categorySlug && signal.categorySlug.trim()) {
    const slug = signal.categorySlug.trim().toLowerCase().slice(0, 48);
    current.cats[slug] = Math.min((current.cats[slug] ?? 0) + weight, 50);
    current.cats = trimTopEntries(current.cats, MAX_CATEGORIES);
  }

  if (signal.kecamatan && signal.kecamatan.trim()) {
    const kec = signal.kecamatan.trim().slice(0, 48);
    current.kecs[kec] = Math.min((current.kecs[kec] ?? 0) + weight, 50);
    current.kecs = trimTopEntries(current.kecs, MAX_KECAMATAN);
  }

  if (signal.keyword && signal.keyword.trim()) {
    const words = extractKeywords(signal.keyword);
    if (words.length > 0) {
      const merged = [...words, ...current.terms.filter((t) => !words.includes(t))];
      current.terms = merged.slice(0, MAX_TERMS);
    }
  }

  try {
    const encoded = encodeURIComponent(JSON.stringify(current));
    if (encoded.length <= 1800) {
      document.cookie = `${HABIT_COOKIE_NAME}=${encoded}; Path=/; Max-Age=2592000; SameSite=Lax`;
    }
  } catch {
    // Abaikan jika browser memblokir cookie
  }
}
