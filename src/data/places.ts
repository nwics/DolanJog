import { wisataData, type RawPlace } from "../assets/namaTempatWisata";
import { parseHours, parsePrice } from "../lib/format";
import { CITY_CENTER, driveMinutes, roadKm } from "../lib/geo";
import type { Place, PriceTier } from "../types/place";
import { COORDINATE_FIXES, kindOf, vibesOf, visitMinutesOf } from "./classification";
import { DEAD_PHOTOS } from "./deadPhotos";
import { mockRating, mockReviewCount, mockReviews } from "./mock/social";

const AREAS: [RegExp, string][] = [
  [/bantul/i, "Bantul"],
  [/sleman/i, "Sleman"],
  [/gunung ?kidul/i, "Gunungkidul"],
  [/kulon ?progo/i, "Kulon Progo"],
  [/magelang/i, "Magelang"],
];

const FACILITIES: [RegExp, string][] = [
  [/ibadah|masjid|mushol/i, "Tempat ibadah"],
  [/parkir/i, "Parkir"],
  [/restoran|makan/i, "Tempat makan"],
  [/wifi/i, "WiFi"],
  [/toilet|kamar mandi/i, "Toilet"],
  [/bermain|anak/i, "Area bermain anak"],
  [/pemandu/i, "Pemandu wisata"],
  [/foto/i, "Spot foto"],
  [/informm?asi/i, "Papan informasi"],
  [/cenderamata|souvenir/i, "Toko suvenir"],
];

const areaOf = (address: string) =>
  AREAS.find(([pattern]) => pattern.test(address))?.[1] ?? "Kota Yogyakarta";

const facilityOf = (name: string) =>
  FACILITIES.find(([pattern]) => pattern.test(name))?.[1] ?? name;

function coordinatesOf(raw: RawPlace) {
  const fix = COORDINATE_FIXES[raw.id];
  if (fix) return { lat: fix[0], lng: fix[1] };
  const lng = Number(raw.lokasi.match(/!2d(-?[\d.]+)/)?.[1] ?? CITY_CENTER.lng);
  const lat = Number(raw.lokasi.match(/!3d(-?[\d.]+)/)?.[1] ?? CITY_CENTER.lat);
  return { lat, lng };
}

const tierOf = (price: number): PriceTier =>
  price === 0 ? 0 : price <= 10_000 ? 1 : price <= 50_000 ? 2 : 3;

function toPlace(raw: RawPlace): Place {
  const position = coordinatesOf(raw);
  const [priceMin, priceMax] = parsePrice(raw.harga);
  const distanceKm = roadKm(CITY_CENTER, position);
  const dead = DEAD_PHOTOS[raw.id] ?? [];
  const kind = kindOf(raw.id);
  return {
    id: raw.id,
    name: raw.nama.trim(),
    kind,
    area: areaOf(raw["detail lokasi"]),
    address: raw["detail lokasi"].trim(),
    ...position,
    vibes: vibesOf(raw.id, priceMax),
    priceMin,
    priceMax,
    priceTier: tierOf(priceMax),
    hours: parseHours(raw.jam),
    visitMinutes: visitMinutesOf(raw.id),
    distanceKm,
    travelMinutes: driveMinutes(distanceKm),
    photos: raw.foto.filter((_, i) => !dead.includes(i)),
    facilities: Array.from(new Set(raw.fasilitas.map((f) => facilityOf(f.nama)))),
    description: raw.deskripsi.trim(),
    highlights: (raw.aktivitas ?? []).map((a) => a.nama.trim()).filter(Boolean),
    source: { title: raw.web.title, url: raw.web.link },
    rating: mockRating(raw.id),
    reviewCount: mockReviewCount(raw.id),
    reviews: mockReviews(kind),
  };
}

export const PLACES: Place[] = wisataData.map(toPlace);

const byId = new Map(PLACES.map((p) => [p.id, p]));
export const getPlace = (id: number) => byId.get(id);

const unique = (values: string[]) => Array.from(new Set(values)).sort();
export const ALL_AREAS = unique(PLACES.map((p) => p.area));
export const ALL_FACILITIES = FACILITIES.map(([, label]) => label);
