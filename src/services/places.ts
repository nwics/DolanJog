import { toPlaces } from "../data/places";
import { cached } from "../lib/storage";
import type { Place } from "../types/place";
import { fetchOsmRecords } from "./openStreetMap";

/** File JSON statis atau endpoint API yang mengembalikan PlaceRecord[]. */
const PLACES_URL = process.env.REACT_APP_PLACES_URL || `${process.env.PUBLIC_URL ?? ""}/data/places.json`;
export const OSM_ENABLED = process.env.REACT_APP_OSM !== "off";

const CACHE_KEY = "dolanjo:osm:v2";
const CACHE_AGE = 7 * 24 * 60 * 60 * 1000;

export async function fetchDataset(): Promise<Place[]> {
  const response = await fetch(PLACES_URL);
  if (!response.ok) throw new Error(`Data tempat menjawab ${response.status}`);
  return toPlaces(await response.json(), "dataset");
}

/**
 * Diambil paling sering seminggu sekali per browser. Salinan lama tetap dipakai
 * bila server sedang gagal, supaya rencana perjalanan tidak kehilangan isinya.
 */
export async function fetchOsmPlaces(): Promise<Place[]> {
  const { data } = await cached(CACHE_KEY, CACHE_AGE, fetchOsmRecords);
  return toPlaces(data, "osm");
}
