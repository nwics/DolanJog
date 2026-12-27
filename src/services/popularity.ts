import { cached } from "../lib/storage";
import type { Place } from "../types/place";

/**
 * Jumlah pengunjung di lokasi tidak tersedia secara publik. Yang diukur di sini
 * adalah minat: berapa kali artikel Wikipedia tiap tempat dibuka per minggu.
 */
export interface Popularity {
  week: number;
  previous: number;
}

export interface PopularPlace extends Popularity {
  place: Place;
  /** Perubahan dari minggu sebelumnya; `null` bila datanya terlalu sedikit */
  trend: number | null;
}

const API = "https://id.wikipedia.org/w/api.php";
const CACHE_AGE = 12 * 60 * 60 * 1000;
const MAX_REQUESTS = 40;
const MIN_FOR_TREND = 30;

type DailyViews = Record<string, number | null>;

export function summarize(views: DailyViews): Popularity {
  const days = Object.keys(views)
    .sort()
    .filter((d) => views[d] !== null)
    .map((d) => views[d] as number);
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  return { week: sum(days.slice(-7)), previous: sum(days.slice(-14, -7)) };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Berurutan dan mematuhi Retry-After: Wikipedia membatasi permintaan beruntun. */
async function fetchViews(titles: string[]): Promise<Record<string, Popularity>> {
  const result: Record<string, Popularity> = {};
  let budget = MAX_REQUESTS;
  let throttled = 0;
  for (let i = 0; i < titles.length; i += 50) {
    let next: Record<string, string> | undefined = {};
    while (next) {
      // Peringkat dari data separuh jalan akan menyesatkan, jadi lebih baik gagal.
      if (budget-- <= 0) throw new Error("Terlalu banyak permintaan");
      const query: URLSearchParams = new URLSearchParams({
        action: "query",
        format: "json",
        origin: "*",
        prop: "pageviews",
        pvipdays: "16",
        titles: titles.slice(i, i + 50).join("|"),
        ...next,
      });
      const response: Response = await fetch(`${API}?${query}`);
      if (response.status === 429 && throttled++ < 2) {
        const seconds = Number(response.headers.get("retry-after")) || 5;
        if (seconds > 35) throw new Error("Wikipedia sedang membatasi permintaan");
        await wait(seconds * 1000);
        continue;
      }
      if (!response.ok) throw new Error(`Wikipedia menjawab ${response.status}`);
      const data = await response.json();
      for (const page of Object.values<any>(data.query?.pages ?? {})) {
        if (page.pageviews) result[page.title] = summarize(page.pageviews);
      }
      next = data.continue;
    }
  }
  if (!Object.keys(result).length) throw new Error("Data kunjungan kosong");
  return result;
}

export function rankPlaces(places: Place[], views: Record<string, Popularity>, count = 10): PopularPlace[] {
  const used = new Set<string>();
  return places
    .flatMap((place) => {
      const stats = place.wikipedia ? views[place.wikipedia] : undefined;
      // Dua tempat bisa berbagi satu artikel; yang pertama (dataset) dipakai.
      if (!stats || !stats.week || used.has(place.wikipedia!)) return [];
      used.add(place.wikipedia!);
      const trend =
        stats.previous >= MIN_FOR_TREND ? (stats.week - stats.previous) / stats.previous : null;
      return [{ place, ...stats, trend }];
    })
    .sort((a, b) => b.week - a.week)
    .slice(0, count);
}

export async function fetchPopular(places: Place[]) {
  const titles = Array.from(new Set(places.flatMap((p) => p.wikipedia ?? []))).sort();
  const { data, savedAt } = await cached("dolanjo:popular:v1", CACHE_AGE, () => fetchViews(titles));
  return { items: rankPlaces(places, data), savedAt };
}
