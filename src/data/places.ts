import { parseHours, parsePrice } from "../lib/format";
import { CITY_CENTER, driveMinutes, roadKm } from "../lib/geo";
import type { Place, PlaceKind, Vibe } from "../types/place";
import { KIND_LABEL, VIBES } from "./labels";
import { MOCK_MAX_ID, mockRating, mockReviewCount, mockReviews, SOCIAL_IS_MOCK } from "./mock/social";
import type { PlaceRecord } from "./record";

const KIND_BY_NAME: [RegExp, PlaceKind][] = [
  [/\b(museum|galeri|gallery|art space)\b/i, "museum"],
  [/\b(pantai|beach)\b/i, "pantai"],
  [/\b(desa|kampung|kampoeng)\b/i, "desa"],
  [/\b(pasar|kuliner|resto|warung|kopi)\b/i, "kuliner"],
  [/\b(candi|keraton|kraton|situs|makam|benteng|monumen|tugu|masjid|gereja|pura|istana)\b/i, "budaya"],
  [/\b(goa|gua|bukit|gunung|puncak|hutan|curug|grojogan|air terjun|embung|kebun|waduk|sungai|tebing|watu)\b/i, "alam"],
];
export const guessKind = (name: string): PlaceKind =>
  KIND_BY_NAME.find(([pattern]) => pattern.test(name))?.[1] ?? "rekreasi";

const VIBES_BY_KIND: Record<PlaceKind, Vibe[]> = {
  pantai: ["alam"],
  alam: ["alam"],
  budaya: ["budaya"],
  museum: ["budaya"],
  rekreasi: ["keluarga"],
  desa: ["budaya"],
  kuliner: ["kuliner"],
};

const VISIT_BY_KIND: Record<PlaceKind, number> = {
  pantai: 150,
  alam: 120,
  budaya: 75,
  museum: 90,
  rekreasi: 180,
  desa: 120,
  kuliner: 60,
};

/** Tempat dengan biaya masuk sampai sekian otomatis mendapat vibe Budget. */
const BUDGET_LIMIT = 10_000;

const isRecord = (v: unknown): v is PlaceRecord => {
  const r = v as PlaceRecord | null;
  return (
    !!r && Number.isSafeInteger(r.id) && typeof r.nama === "string" && !!r.nama.trim() &&
    Number.isFinite(r.lat) && Number.isFinite(r.lng)
  );
};

export function toPlace(record: PlaceRecord, origin: Place["origin"]): Place {
  const name = record.nama.trim();
  const position = { lat: record.lat, lng: record.lng };
  const kind = record.jenis && record.jenis in KIND_LABEL ? record.jenis : guessKind(name);
  const price = parsePrice(record.harga);
  const distanceKm = roadKm(CITY_CENTER, position);
  const vibes = new Set((record.vibes ?? VIBES_BY_KIND[kind]).filter((v) => VIBES.includes(v)));
  if (price && price[1] <= BUDGET_LIMIT) vibes.add("budget");
  // Nilai contoh hanya untuk dataset awal, tidak pernah untuk tempat baru.
  const mock =
    SOCIAL_IS_MOCK && origin === "dataset" && record.id <= MOCK_MAX_ID && record.rating === undefined;
  return {
    id: record.id,
    origin,
    name,
    kind,
    area: record.wilayah || "Yogyakarta",
    address: record.alamat ?? "",
    ...position,
    vibes: Array.from(vibes),
    priceMin: price ? price[0] : null,
    priceMax: price ? price[1] : null,
    hours: parseHours(record.jam),
    visitMinutes: record.durasi ?? VISIT_BY_KIND[kind],
    distanceKm,
    travelMinutes: driveMinutes(distanceKm),
    photos: record.foto ?? [],
    facilities: record.fasilitas ?? [],
    description: record.deskripsi ?? "",
    highlights: record.sorotan ?? [],
    source: record.sumber ? { title: record.sumber.judul, url: record.sumber.url } : null,
    wikipedia: record.wikipedia ?? null,
    rating: mock ? mockRating(record.id) : record.rating ?? null,
    reviewCount: mock ? mockReviewCount(record.id) : record.jumlahUlasan ?? null,
    reviews: mock ? mockReviews(kind) : [],
    socialIsMock: mock,
  };
}

/** Satu entri rusak dilewati, tidak menggagalkan seluruh daftar. */
export function toPlaces(data: unknown, origin: Place["origin"]): Place[] {
  if (!Array.isArray(data)) throw new Error("Data tempat harus berupa array");
  const seen = new Set<number>();
  return data
    .filter(isRecord)
    .filter((r) => !seen.has(r.id) && seen.add(r.id))
    .map((r) => toPlace(r, origin));
}

const GENERIC = new Set(
  "wisata tempat kawasan objek obyek desa kampung jogja jogjakarta yogya yogyakarta kota di dan the of taman puncak bukit".split(" ")
);
function nameKey(name: string) {
  const all = name
    .toLowerCase()
    .replace(/\bgoa\b/g, "gua")
    .replace(/\bkraton\b/g, "keraton")
    .replace(/\btemple\b/g, "candi")
    .replace(/\bbeach\b/g, "pantai")
    .match(/[a-z0-9]+/g) ?? [];
  const specific = all.filter((w) => !GENERIC.has(w));
  return new Set(specific.length ? specific : all);
}

/** Dipakai bila letaknya tidak diketahui, jadi semua kata khasnya harus sama. */
export function isSameName(a: string, b: string) {
  const [x, y] = [nameKey(a), nameKey(b)];
  return x.size === y.size && Array.from(x).every((w) => y.has(w));
}

/** Nama yang satu termuat dalam yang lain, dan letaknya berdekatan. */
export function isSamePlace(a: Place, b: Place) {
  if (Math.abs(a.lat - b.lat) > 0.03 || Math.abs(a.lng - b.lng) > 0.03) return false;
  const [short, long] = [nameKey(a.name), nameKey(b.name)].sort((x, y) => x.size - y.size);
  return Array.from(short).every((w) => long.has(w));
}

/** Dataset sendiri selalu menang atas tempat yang sama dari sumber lain. */
export function mergePlaces(base: Place[], extra: Place[]) {
  const merged = [...base];
  const ids = new Set(base.map((p) => p.id));
  for (const place of extra) {
    if (ids.has(place.id)) continue;
    const twin = merged.findIndex((p) => isSamePlace(p, place));
    if (twin >= 0) {
      // Duplikat tidak ditampilkan, tetapi artikelnya berguna untuk Top 10.
      if (!merged[twin].wikipedia && place.wikipedia)
        merged[twin] = { ...merged[twin], wikipedia: place.wikipedia };
      continue;
    }
    ids.add(place.id);
    merged.push(place);
  }
  return merged;
}
