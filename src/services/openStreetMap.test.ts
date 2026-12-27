import { mergePlaces, toPlaces } from "../data/places";
import { EMPTY_FILTERS, selectRecommendations } from "../lib/filters";
import { scorePlace } from "../lib/scoring";
import type { Preferences } from "../types/place";
import { osmHours, parseElements } from "./openStreetMap";

const base = toPlaces([{ id: 1, nama: "Candi Prambanan", lat: -7.752, lng: 110.4915, harga: "50000" }], "dataset");

test("entri baru cukup id, nama, dan koordinat; entri rusak dilewati", () => {
  const places = toPlaces(
    [{ id: 145, nama: "Pantai Baru", lat: -8.1, lng: 110.5 }, { id: 146, nama: "Tanpa titik" }, null],
    "dataset"
  );
  expect(places).toHaveLength(1);
  expect(places[0]).toMatchObject({ kind: "pantai", vibes: ["alam"], priceMax: null, hours: null, rating: null, socialIsMock: false });
});

test("elemen OpenStreetMap mendapat wilayah, jenis, dan foto", () => {
  const records = parseElements([
    { type: "node", id: 5, lat: -7.8, lon: 110.36, tags: { name: "Museum A", tourism: "museum", fee: "no", opening_hours: "08:00-15:00" } },
    { type: "count", id: 0 },
    { type: "way", id: 5, center: { lat: -7.7, lon: 110.4 }, tags: { name: "Curug B", waterway: "waterfall", wikimedia_commons: "File:Curug B.jpg" } },
    { type: "node", id: 6, lat: -7.7, lon: 110.4, tags: { tourism: "museum" } },
  ]);
  expect(records).toHaveLength(2);
  expect(records[0]).toMatchObject({ wilayah: "Kota Yogyakarta", jenis: "museum", harga: "0", jam: "08:00 - 15:00" });
  expect(records[1]).toMatchObject({ wilayah: "Sleman", jenis: "alam" });
  expect(records[1].foto?.[0]).toContain("Curug_B.jpg");
  expect(records[0].id).not.toBe(records[1].id);
  expect(records.every((r) => Number.isSafeInteger(r.id))).toBe(true);
});

test("jadwal per hari tidak disederhanakan secara keliru", () => {
  expect(osmHours("24/7")).toBe("00.00 - 23.59");
  expect(osmHours("Mo-Su 08:00-17:00")).toBe("08:00 - 17:00");
  expect(osmHours("Tu-Su 08:00-15:00; Mo off")).toBeUndefined();
});

test("tempat yang sama tidak muncul dua kali", () => {
  const extra = toPlaces(
    [
      { id: 1e14 + 1, nama: "Prambanan Temple", lat: -7.7521, lng: 110.4914 },
      { id: 1e14 + 2, nama: "Candi Sojiwan", lat: -7.7604, lng: 110.495 },
      { id: 1e14 + 3, nama: "Candi Prambanan", lat: -7.6, lng: 110.3 },
    ],
    "osm"
  );
  expect(mergePlaces(base, extra).map((p) => p.name)).toEqual(["Candi Prambanan", "Candi Sojiwan", "Candi Prambanan"]);
});

test("harga dan rating yang belum diketahui tidak dianggap gratis atau nol", () => {
  const prefs: Preferences = {
    days: 3, startDate: "", budget: 10_000, vibes: [], companion: null,
    startTime: "09:00", note: "", customized: true,
  };
  const [unknown] = toPlaces([{ id: 1e14 + 9, nama: "Candi X", lat: -7.8, lng: 110.36 }], "osm");
  const rec = scorePlace(unknown, prefs);
  expect(rec.parts.find((p) => p.key === "budget")?.reason).toBe("Biaya masuk belum diketahui");
  const free = { ...EMPTY_FILTERS, maxPrice: 0 };
  expect(selectRecommendations([rec], { query: "", vibes: [], filters: free, sort: "match" })).toHaveLength(0);
});
