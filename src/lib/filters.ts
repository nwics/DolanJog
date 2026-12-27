import { KIND_LABEL, VIBE_LABEL } from "../data/labels";
import type { Filters, Recommendation, SortKey, Vibe } from "../types/place";
import { isOpenAt, nowInJogja } from "./format";

export const EMPTY_FILTERS: Filters = {
  maxPrice: null,
  minRating: 0,
  maxDistance: null,
  openNow: false,
  areas: [],
  facilities: [],
};

export const countFilters = (f: Filters) =>
  Number(f.maxPrice !== null) +
  Number(f.minRating > 0) +
  Number(f.maxDistance !== null) +
  Number(f.openNow) +
  f.areas.length +
  f.facilities.length;

/** Nilai yang belum diketahui selalu di urutan belakang. */
const ratingOf = (r: Recommendation) => r.place.rating ?? 0;
const priceOf = (r: Recommendation) => r.place.priceMax ?? Number.MAX_SAFE_INTEGER;

const COMPARE: Record<SortKey, (a: Recommendation, b: Recommendation) => number> = {
  match: (a, b) => b.score - a.score || ratingOf(b) - ratingOf(a),
  rating: (a, b) => ratingOf(b) - ratingOf(a) || b.score - a.score,
  distance: (a, b) => a.place.distanceKm - b.place.distanceKm,
  price: (a, b) => priceOf(a) - priceOf(b) || b.score - a.score,
};

export function selectRecommendations(
  items: Recommendation[],
  options: { query: string; vibes: Vibe[]; filters: Filters; sort: SortKey; now?: number }
) {
  const { vibes, filters, sort, now = nowInJogja() } = options;
  const terms = options.query.toLowerCase().split(/\s+/).filter(Boolean);
  return items
    .filter(({ place }) => {
      if (terms.length) {
        const text = [
          place.name,
          place.area,
          KIND_LABEL[place.kind],
          ...place.vibes.map((v) => VIBE_LABEL[v]),
        ]
          .join(" ")
          .toLowerCase();
        if (!terms.every((t) => text.includes(t))) return false;
      }
      return (
        vibes.every((v) => place.vibes.includes(v)) &&
        (filters.maxPrice === null || (place.priceMax !== null && place.priceMax <= filters.maxPrice)) &&
        (place.rating ?? 0) >= filters.minRating &&
        (filters.maxDistance === null || place.distanceKm <= filters.maxDistance) &&
        (!filters.openNow || (place.hours !== null && isOpenAt(place.hours, now))) &&
        (!filters.areas.length || filters.areas.includes(place.area)) &&
        filters.facilities.every((f) => place.facilities.includes(f))
      );
    })
    .sort(COMPARE[sort]);
}
