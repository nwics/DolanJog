import { guessKind, isSamePlace, isSameName, toPlace } from "../data/places";
import type { Place } from "../types/place";

/**
 * Tempat yang sedang sering masuk daftar rekomendasi media, dikumpulkan oleh
 * scripts/update-trending.mjs. Instagram dan TikTok tidak menyediakan data
 * lokasi populer untuk umum, jadi ini bukan jumlah unggahan atau tagar.
 */
const TRENDING_URL =
  process.env.REACT_APP_TRENDING_URL || `${process.env.PUBLIC_URL ?? ""}/data/trending.json`;

export type TrendingType = "kafe" | "kuliner" | "wisata";

export interface Mention {
  title: string;
  publisher: string;
  url: string;
  /** YYYY-MM-DD */
  date: string;
}

export interface TrendingItem {
  key: string;
  name: string;
  type: TrendingType;
  photogenic: boolean;
  address: string;
  instagram: string | null;
  /** Hanya ada bila letaknya diketahui, sehingga bisa disimpan dan masuk rencana */
  place: Place | null;
  /** Terbaru lebih dulu */
  mentions: Mention[];
  publishers: number;
}

export interface TrendingFeed {
  updatedAt: string;
  items: TrendingItem[];
}

const DAY = 86_400_000;
const MAX_AGE_DAYS = 365;
/** Sebutan 60 hari lalu bernilai setengah dari sebutan hari ini. */
const HALF_LIFE_DAYS = 60;

const age = (date: string, now: number) => Math.max(0, (now - Date.parse(date)) / DAY);

/** Tiap media dihitung sekali, lewat artikel terbarunya. */
export function buzz(mentions: Mention[], now = Date.now()) {
  const newest = new Map<string, number>();
  for (const m of mentions) {
    const days = age(m.date, now);
    if (days <= MAX_AGE_DAYS) newest.set(m.publisher, Math.min(days, newest.get(m.publisher) ?? Infinity));
  }
  return Array.from(newest.values()).reduce((sum, days) => sum + 0.5 ** (days / HALF_LIFE_DAYS), 0);
}

/** ID tetap dari kunci nama, di luar rentang ID dataset dan OpenStreetMap. */
function idOf(key: string) {
  let hash = 0;
  for (const c of key) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return 4e14 + hash;
}

const AREAS: [RegExp, string][] = [
  [/sleman/i, "Sleman"], [/bantul/i, "Bantul"], [/gunung ?kidul/i, "Gunungkidul"],
  [/kulon ?progo/i, "Kulon Progo"], [/magelang$/i, "Magelang"], [/kota yogyakarta/i, "Kota Yogyakarta"],
];

const isHttps = (v: unknown): v is string => typeof v === "string" && v.startsWith("https://");
const isText = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const TYPES: TrendingType[] = ["kafe", "kuliner", "wisata"];

export function toFeed(data: any, now = Date.now()): TrendingFeed {
  if (!Array.isArray(data?.places) || !Array.isArray(data?.articles)) throw new Error("Data tidak dikenali");
  const scored = (data.places as any[]).flatMap((raw) => {
    if (!isText(raw?.name) || !isText(raw.key) || !TYPES.includes(raw.type)) return [];
    const mentions: Mention[] = (Array.isArray(raw.mentions) ? raw.mentions : [])
      .map((i: number) => data.articles[i])
      .filter((a: any) => isHttps(a?.url) && isText(a.title) && isText(a.publisher) && age(a.date, now) <= MAX_AGE_DAYS)
      .sort((a: Mention, b: Mention) => b.date.localeCompare(a.date));
    if (!mentions.length) return [];
    const address = isText(raw.address) ? raw.address : "";
    const photogenic = raw.photogenic === true;
    const located = Number.isFinite(raw.lat) && Number.isFinite(raw.lng);
    const jenis = raw.type === "wisata" ? guessKind(raw.name) : "kuliner";
    const place = located
      ? toPlace({
          id: idOf(raw.key),
          nama: raw.name,
          lat: raw.lat,
          lng: raw.lng,
          jenis,
          vibes: [
            ...(jenis === "kuliner" ? (["kuliner"] as const) : []),
            ...(jenis === "pantai" || jenis === "alam" ? (["alam"] as const) : []),
            ...(jenis === "museum" || jenis === "budaya" ? (["budaya"] as const) : []),
            ...(photogenic ? (["fotogenik"] as const) : []),
          ],
          alamat: address,
          wilayah: AREAS.find(([pattern]) => pattern.test(address))?.[1],
          sumber: { judul: `${mentions[0].publisher}, ${mentions[0].title}`, url: mentions[0].url },
        }, "media")
      : null;
    const item: TrendingItem = {
      key: raw.key,
      name: raw.name,
      type: raw.type,
      photogenic,
      address,
      instagram: /^[\w.]{3,30}$/.test(raw.instagram ?? "") ? raw.instagram : null,
      place,
      mentions,
      publishers: new Set(mentions.map((m) => m.publisher)).size,
    };
    return [{ item, score: buzz(mentions, now) }];
  });
  return {
    updatedAt: String(data.updatedAt ?? ""),
    items: scored.sort((a, b) => b.score - a.score).map((s) => s.item),
  };
}

export async function fetchTrending(): Promise<TrendingFeed> {
  const response = await fetch(TRENDING_URL);
  if (!response.ok) throw new Error(`Data tempat hits menjawab ${response.status}`);
  return toFeed(await response.json());
}

/** Arahkan ke tempat yang sudah dikenal aplikasi, supaya tidak ada dua versi. */
export function linkPlaces(items: TrendingItem[], places: Place[]): TrendingItem[] {
  const used = new Set<number>();
  return items.flatMap((item): TrendingItem[] => {
    const own = item.place;
    const known = own
      ? places.find((p) => p.id === own.id) ?? places.find((p) => isSamePlace(p, own))
      : places.find((p) => isSameName(p.name, item.name));
    if (!known) return [{ ...item, place: null }];
    if (used.has(known.id)) return [];
    used.add(known.id);
    return [{ ...item, place: known }];
  });
}

export const mapsSearch = (item: Pick<TrendingItem, "name" | "address">) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${item.name}, ${item.address || "Yogyakarta"}`
  )}`;
