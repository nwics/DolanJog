import type { PlaceKind, Vibe } from "../types/place";

/**
 * Dataset asli hanya membedakan Indoor/Outdoor, jadi jenis dan vibe tiap
 * tempat dipetakan di sini berdasarkan Place_ID.
 */
const KIND_IDS: Record<Exclude<PlaceKind, "budaya">, number[]> = {
  pantai: [
    42, 47, 68, 69, 70, 71, 72, 73, 74, 84, 88, 89, 93, 96, 97, 100, 101, 102,
    103, 104, 105, 106, 107, 110, 111, 112, 113, 114, 115, 116, 117, 118, 125,
    126,
  ],
  alam: [
    20, 24, 25, 27, 28, 32, 35, 36, 38, 43, 44, 45, 48, 49, 52, 53, 55, 56, 57,
    58, 59, 60, 62, 64, 65, 75, 77, 79, 80, 82, 83, 85, 94, 98, 108, 122, 124,
  ],
  museum: [
    4, 5, 34, 91, 92, 127, 128, 130, 131, 132, 133, 134, 135, 137, 138, 139,
    140, 141, 142, 143, 144,
  ],
  rekreasi: [1, 3, 9, 14, 30, 33, 46, 54, 99, 119, 123],
  desa: [11, 15, 17, 39, 50, 61, 67, 78, 81, 120, 121],
  kuliner: [76, 90, 129, 136],
};

const VIBE_IDS: Partial<Record<Vibe, number[]>> = {
  kuliner: [8, 12, 22, 28, 56, 76, 90, 96, 73, 123, 129, 136],
  keluarga: [
    1, 3, 4, 5, 9, 12, 13, 14, 30, 33, 37, 42, 46, 50, 54, 58, 61, 67, 69, 73,
    86, 92, 93, 99, 102, 104, 119, 120, 121, 122, 123, 131, 136, 144,
  ],
  "hidden-gem": [
    7, 10, 32, 38, 43, 47, 52, 56, 58, 64, 65, 75, 76, 81, 83, 85, 98, 105, 111,
    113, 114, 115, 117, 124, 135, 137, 139,
  ],
  fotogenik: [
    5, 6, 7, 10, 20, 25, 27, 30, 32, 33, 36, 37, 44, 45, 46, 49, 53, 55, 59, 60,
    61, 62, 71, 74, 77, 79, 80, 82, 84, 85, 86, 87, 88, 94, 95, 103, 117, 123,
  ],
  budaya: [8, 11, 15, 17, 22, 39, 50, 61, 67, 71, 78, 90, 120, 121, 129],
  alam: [58, 67, 81, 82, 120],
};

const kindById = new Map<number, PlaceKind>();
(Object.keys(KIND_IDS) as (keyof typeof KIND_IDS)[]).forEach((kind) =>
  KIND_IDS[kind].forEach((id) => kindById.set(id, kind))
);

export const kindOf = (id: number): PlaceKind => kindById.get(id) ?? "budaya";

const BUDGET_LIMIT = 10_000;

export function vibesOf(id: number, priceMax: number): Vibe[] {
  const vibes = new Set<Vibe>();
  const kind = kindOf(id);
  if (kind === "pantai" || kind === "alam") vibes.add("alam");
  if (kind === "budaya" || kind === "museum") vibes.add("budaya");
  (Object.keys(VIBE_IDS) as Vibe[]).forEach((vibe) => {
    if (VIBE_IDS[vibe]?.includes(id)) vibes.add(vibe);
  });
  if (priceMax <= BUDGET_LIMIT) vibes.add("budget");
  return Array.from(vibes);
}

const VISIT_BY_KIND: Record<PlaceKind, number> = {
  pantai: 150,
  alam: 120,
  budaya: 75,
  museum: 90,
  rekreasi: 180,
  desa: 120,
  kuliner: 60,
};
const VISIT_OVERRIDE: Record<number, number> = {
  19: 20, 26: 20, 31: 20, 37: 150, 60: 240, 86: 180, 90: 90, 94: 120,
};
export const visitMinutesOf = (id: number) =>
  VISIT_OVERRIDE[id] ?? VISIT_BY_KIND[kindOf(id)];

/**
 * Titik yang jelas keliru di dataset (jatuh di laut atau di kabupaten lain),
 * diganti dengan perkiraan sesuai alamatnya. Perlu diverifikasi di lapangan.
 */
export const COORDINATE_FIXES: Record<number, [number, number]> = {
  94: [-7.9297, 110.6464],
  105: [-8.1003, 110.438],
  122: [-7.5975, 110.4245],
  135: [-7.9655, 110.6],
  137: [-7.826, 110.338],
};
