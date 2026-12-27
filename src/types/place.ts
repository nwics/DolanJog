export type Vibe =
  | "alam"
  | "kuliner"
  | "budaya"
  | "keluarga"
  | "hidden-gem"
  | "fotogenik"
  | "budget";

export type PlaceKind =
  | "pantai"
  | "alam"
  | "budaya"
  | "museum"
  | "rekreasi"
  | "desa"
  | "kuliner";

/** 0 gratis, 1 sampai Rp10rb, 2 sampai Rp50rb, 3 di atas Rp50rb */
export type PriceTier = 0 | 1 | 2 | 3;

export interface OpeningHours {
  /** Menit sejak tengah malam. `close` selalu lebih besar dari `open`. */
  open: number;
  close: number;
  allDay: boolean;
}

export interface Review {
  traveler: string;
  rating: number;
  text: string;
}

export interface Place {
  id: number;
  name: string;
  kind: PlaceKind;
  area: string;
  address: string;
  lat: number;
  lng: number;
  vibes: Vibe[];
  priceMin: number;
  priceMax: number;
  priceTier: PriceTier;
  hours: OpeningHours;
  visitMinutes: number;
  distanceKm: number;
  travelMinutes: number;
  photos: string[];
  facilities: string[];
  description: string;
  highlights: string[];
  source: { title: string; url: string };
  /** Data contoh, lihat data/mock/social.ts */
  rating: number;
  reviewCount: number;
  reviews: Review[];
}

export type Companion = "solo" | "pasangan" | "keluarga" | "teman";

export interface Preferences {
  days: number;
  /** YYYY-MM-DD, kosong bila belum ditentukan */
  startDate: string;
  /** Batas biaya masuk per tempat; null berarti bebas */
  budget: number | null;
  vibes: Vibe[];
  companion: Companion | null;
  startTime: string;
  note: string;
  customized: boolean;
}

export interface MatchPart {
  key: string;
  label: string;
  reason: string;
  /** 0 sampai 1 */
  value: number;
  weight: number;
}

export interface Recommendation {
  place: Place;
  score: number;
  parts: MatchPart[];
}

export type SortKey = "match" | "rating" | "distance" | "price";

export interface Filters {
  maxPrice: number | null;
  minRating: number;
  maxDistance: number | null;
  openNow: boolean;
  areas: string[];
  facilities: string[];
}
