import { guessKind } from "../data/places";
import type { PlaceRecord } from "../data/record";
import type { PlaceKind, Vibe } from "../types/place";

/**
 * Wilayah yang dijelajahi. Tambahkan ID relasi OpenStreetMap untuk memperluas
 * cakupan, misalnya 9686811 untuk Kota Magelang.
 */
const REGIONS: { name: string; relation: number }[] = [
  { name: "Kota Yogyakarta", relation: 5615250 },
  { name: "Sleman", relation: 5615254 },
  { name: "Bantul", relation: 5615253 },
  { name: "Gunungkidul", relation: 5615251 },
  { name: "Kulon Progo", relation: 5615252 },
  { name: "Magelang", relation: 9686814 },
];

const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const TIMEOUT = 25_000;

/** Bukit dan pasar kecil sangat banyak, jadi hanya yang tercatat di Wikidata. */
const SELECTORS = [
  '["tourism"~"^(attraction|museum|gallery|viewpoint|theme_park|zoo|aquarium)$"]',
  '["natural"~"^(beach|cave_entrance)$"]',
  '["natural"="peak"]["wikidata"]',
  '["waterway"="waterfall"]',
  '["historic"~"^(archaeological_site|monument|castle|ruins|temple)$"]',
  '["leisure"~"^(water_park|nature_reserve)$"]',
  '["amenity"="marketplace"]["wikidata"]',
];

// `out count` menandai akhir setiap wilayah di dalam jawaban.
const QUERY = `[out:json][timeout:20];${REGIONS.map(
  ({ relation }) =>
    `area(${3_600_000_000 + relation})->.a;(${SELECTORS.map((s) => `nwr${s}["name"](area.a);`).join("")});out center tags;out count;`
).join("")}`;

type Tags = Record<string, string>;
export interface OsmElement {
  type: "node" | "way" | "relation" | "count";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Tags;
}

/** ID tetap dan tidak pernah bertabrakan dengan dataset atau antar jenis elemen. */
const TYPE_OFFSET = { node: 1e14, way: 2e14, relation: 3e14 };

function kindOf(tags: Tags, name: string): PlaceKind {
  if (/^(museum|gallery)$/.test(tags.tourism)) return "museum";
  if (/^(theme_park|zoo|aquarium)$/.test(tags.tourism) || tags.leisure === "water_park") return "rekreasi";
  if (tags.natural === "beach") return "pantai";
  if (tags.amenity === "marketplace") return "kuliner";
  if (tags.natural || tags.waterway || tags.leisure === "nature_reserve") return "alam";
  if (tags.historic) return "budaya";
  if (tags.tourism === "viewpoint") return "alam";
  return guessKind(name);
}

function vibesOf(tags: Tags, kind: PlaceKind): Vibe[] | undefined {
  if (tags.tourism === "viewpoint") return ["alam", "fotogenik"];
  // Atraksi tanpa keterangan lain: jangan menebak bahwa tempat itu ramah keluarga.
  if (tags.tourism === "attraction" && kind === "rekreasi") return [];
  return undefined;
}

/** Hanya jam yang berlaku setiap hari; jadwal rumit dibiarkan "belum diketahui". */
export function osmHours(value?: string) {
  if (!value) return undefined;
  if (value.trim() === "24/7") return "00.00 - 23.59";
  const match = value.trim().match(/^(?:Mo-Su\s+)?(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
  return match ? `${match[1]} - ${match[2]}` : undefined;
}

function osmPrice(tags: Tags) {
  if (tags.fee === "no") return "0";
  const amount = tags.charge?.replace(/[.,](?=\d{3}\b)/g, "").match(/\d{3,}/);
  return amount?.[0];
}

export const commonsPhoto = (file: string) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(
    file.replace(/^File:/, "").replace(/ /g, "_")
  )}?width=900`;

function osmPhotos(tags: Tags) {
  const photos: string[] = [];
  if (tags.wikimedia_commons?.startsWith("File:")) photos.push(commonsPhoto(tags.wikimedia_commons));
  if (/^https:\/\/upload\.wikimedia\.org\/.+\.(jpe?g|png|webp)$/i.test(tags.image ?? "")) photos.push(tags.image);
  return photos;
}

export function parseElements(elements: OsmElement[]) {
  const records: (PlaceRecord & { wikidata?: string })[] = [];
  let region = 0;
  for (const el of elements) {
    if (el.type === "count") {
      region++;
      continue;
    }
    const tags = el.tags ?? {};
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    const name = tags["name:id"] || tags.name;
    if (!name || lat === undefined || lng === undefined) continue;
    if (tags.access === "private" || tags["disused:tourism"]) continue;
    const kind = kindOf(tags, name);
    const area = REGIONS[region]?.name;
    const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ");
    records.push({
      id: TYPE_OFFSET[el.type] + el.id,
      nama: name,
      lat,
      lng,
      jenis: kind,
      vibes: vibesOf(tags, kind),
      wilayah: area,
      alamat: [street, area].filter(Boolean).join(", "),
      harga: osmPrice(tags),
      jam: osmHours(tags.opening_hours),
      deskripsi: tags["description:id"] || tags.description,
      foto: osmPhotos(tags),
      sumber: { judul: "OpenStreetMap", url: `https://www.openstreetmap.org/${el.type}/${el.id}` },
      wikipedia: tags.wikipedia?.match(/^id:(.+)$/)?.[1].replace(/_/g, " "),
      wikidata: tags.wikidata,
    });
  }
  return records;
}

async function getJson(url: string, init?: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) throw new Error(`${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function queryOverpass(): Promise<OsmElement[]> {
  let failure: unknown;
  for (const url of ENDPOINTS) {
    try {
      const data = await getJson(url, { method: "POST", body: new URLSearchParams({ data: QUERY }) });
      // Overpass bisa menjawab 200 dengan hasil terpotong saat kehabisan waktu.
      if (data.remark) throw new Error(data.remark);
      return data.elements;
    } catch (error) {
      failure = error;
    }
  }
  throw failure;
}

/** Foto utama (P18) dan judul artikel dari Wikidata; kegagalan di sini tidak menggagalkan daftar. */
async function wikidataDetails(ids: string[]) {
  const photos = new Map<string, string>();
  const articles = new Map<string, string>();
  const batches = Array.from({ length: Math.ceil(ids.length / 50) }, (_, i) => ids.slice(i * 50, i * 50 + 50));
  await Promise.all(
    batches.map(async (batch) => {
      try {
        const data = await getJson(
          `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims|sitelinks&sitefilter=idwiki&ids=${batch.join("|")}`
        );
        for (const [id, entity] of Object.entries<any>(data.entities ?? {})) {
          const file = entity.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
          if (file) photos.set(id, commonsPhoto(file));
          const article = entity.sitelinks?.idwiki?.title;
          if (article) articles.set(id, article);
        }
      } catch {
        // Kartu tetap tampil dengan ikon pengganti.
      }
    })
  );
  return { photos, articles };
}

export async function fetchOsmRecords(): Promise<PlaceRecord[]> {
  const records = parseElements(await queryOverpass());
  const ids = records.map((r) => r.wikidata).filter((id): id is string => /^Q\d+$/.test(id ?? ""));
  const { photos, articles } = await wikidataDetails(Array.from(new Set(ids)));
  return records.map(({ wikidata, ...record }) => {
    const photo = wikidata && photos.get(wikidata);
    return {
      ...record,
      wikipedia: (wikidata && articles.get(wikidata)) || record.wikipedia,
      foto: Array.from(new Set([...(photo ? [photo] : []), ...(record.foto ?? [])])),
    };
  });
}
