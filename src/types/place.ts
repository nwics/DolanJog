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
  /** `media`: dari daftar tempat hits */
  origin: "dataset" | "osm" | "media";
  name: string;
  kind: PlaceKind;
  area: string;
  address: string;
  lat: number;
  lng: number;
  vibes: Vibe[];
  /** `null` berarti belum diketahui, berbeda dari 0 yang berarti gratis */
  priceMin: number | null;
  priceMax: number | null;
  hours: OpeningHours | null;
  visitMinutes: number;
  distanceKm: number;
  travelMinutes: number;
  photos: string[];
  facilities: string[];
  description: string;
  highlights: string[];
  source: { title: string; url: string } | null;
  /** Judul artikel di id.wikipedia.org */
  wikipedia: string | null;
  rating: number | null;
  reviewCount: number | null;
  reviews: Review[];
  /** Rating dan ulasan berasal dari data/mock/social.ts */
  socialIsMock: boolean;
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
