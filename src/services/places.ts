import { toPlaces } from "../data/places";
import type { PlaceRecord } from "../data/record";
import type { Place } from "../types/place";
import { fetchOsmRecords } from "./openStreetMap";

/** File JSON statis atau endpoint API yang mengembalikan PlaceRecord[]. */
const PLACES_URL = process.env.REACT_APP_PLACES_URL || `${process.env.PUBLIC_URL ?? ""}/data/places.json`;
export const OSM_ENABLED = process.env.REACT_APP_OSM !== "off";

const CACHE_KEY = "dolanjo:osm:v1";
const CACHE_AGE = 7 * 24 * 60 * 60 * 1000;

export async function fetchDataset(): Promise<Place[]> {
  const response = await fetch(PLACES_URL);
  if (!response.ok) throw new Error(`Data tempat menjawab ${response.status}`);
  return toPlaces(await response.json(), "dataset");
}

function readCache(): { savedAt: number; records: PlaceRecord[] } | null {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
    return Array.isArray(cache?.records) ? cache : null;
  } catch {
    return null;
  }
}

/**
 * Diambil paling sering seminggu sekali per browser. Salinan lama tetap dipakai
 * bila server sedang gagal, supaya rencana perjalanan tidak kehilangan isinya.
 */
export async function fetchOsmPlaces(): Promise<Place[]> {
  const cache = readCache();
  if (cache && Date.now() - cache.savedAt < CACHE_AGE) return toPlaces(cache.records, "osm");
  try {
    const records = await fetchOsmRecords();
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), records }));
    } catch {
      // Storage penuh atau diblokir: lanjut tanpa salinan.
    }
    return toPlaces(records, "osm");
  } catch (error) {
    if (cache) return toPlaces(cache.records, "osm");
    throw error;
  }
}
