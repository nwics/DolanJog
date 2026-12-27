import data from "../../public/data/places.json";
import { toPlaces } from "../data/places";
import type { Preferences } from "../types/place";
import { EMPTY_FILTERS, selectRecommendations } from "./filters";
import { formatPrice, isOpenAt, nowInJogja, parseHours, parsePrice } from "./format";
import { CITY_CENTER, optimizeRoute, routeKm } from "./geo";
import { scorePlace } from "./scoring";

const PLACES = toPlaces(data, "dataset");

const prefs: Preferences = {
  days: 3, startDate: "", budget: 50_000, vibes: ["alam"], companion: null,
  startTime: "09:00", note: "", customized: true,
};

describe("dataset", () => {
  test("semua tempat punya id unik dan koordinat di sekitar Yogyakarta", () => {
    expect(PLACES.length).toBeGreaterThanOrEqual(144);
    // toPlaces membuang entri rusak dan id kembar, jadi jumlahnya harus sama.
    expect(PLACES).toHaveLength(data.length);
    PLACES.forEach((p) => {
      expect(p.lat).toBeGreaterThan(-8.25);
      expect(p.lat).toBeLessThan(-7.5);
      expect(p.lng).toBeGreaterThan(110);
      expect(p.lng).toBeLessThan(110.8);
      expect(p.vibes.length).toBeGreaterThan(0);
    });
  });
});

describe("format", () => {
  test("membaca variasi jam di dataset", () => {
    expect(parseHours("09.00 -17.00")).toEqual({ open: 540, close: 1020, allDay: false });
    expect(parseHours("00.00- 23.59")?.allDay).toBe(true);
    expect(parseHours("09.00 - 00.00")?.close).toBe(1440);
  });
  test("jam buka melewati tengah malam", () => {
    const hours = parseHours("17.00 - 02.00")!;
    expect(isOpenAt(hours, 60)).toBe(true);
    expect(isOpenAt(hours, 180)).toBe(false);
    expect(isOpenAt(hours, 1200)).toBe(true);
  });
  test("waktu dihitung dalam WIB", () => {
    expect(nowInJogja(new Date("2026-01-01T20:30:00Z"))).toBe(3 * 60 + 30);
  });
  test("harga tunggal, rentang, dan gratis", () => {
    const show = (raw: string) => {
      const [priceMin, priceMax] = parsePrice(raw)!;
      return formatPrice({ priceMin, priceMax });
    };
    expect(show("0")).toBe("Gratis");
    expect(show("2500")).toBe("Rp2,5rb");
    expect(show("5000-20000")).toBe("Rp5rb–20rb");
  });
});

describe("scorePlace", () => {
  test("vibe yang sesuai menaikkan skor", () => {
    const beach = PLACES.find((p) => p.id === 88)!;
    expect(scorePlace(beach, prefs).score).toBeGreaterThan(
      scorePlace(beach, { ...prefs, vibes: ["kuliner"] }).score
    );
  });
  test("skor selalu 0 sampai 99, termasuk tanpa preferensi", () => {
    PLACES.forEach((p) => {
      const { score } = scorePlace(p, { ...prefs, vibes: [], budget: null });
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(99);
    });
  });
});

describe("selectRecommendations", () => {
  const items = PLACES.map((p) => scorePlace(p, prefs));
  test("menggabungkan pencarian, vibe, dan filter", () => {
    const out = selectRecommendations(items, {
      query: "bantul", vibes: ["alam"], sort: "price",
      filters: { ...EMPTY_FILTERS, maxPrice: 5000 },
    });
    expect(out.length).toBeGreaterThan(0);
    out.forEach(({ place }) => {
      expect(place.area).toBe("Bantul");
      expect(place.vibes).toContain("alam");
      expect(place.priceMax).toBeLessThanOrEqual(5000);
    });
    const prices = out.map((r) => r.place.priceMax!);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});

describe("optimizeRoute", () => {
  test("memuat tempat yang sama dan tidak pernah lebih panjang", () => {
    for (let seed = 0; seed < 20; seed++) {
      const stops = Array.from({ length: 6 }, (_, i) => PLACES[(seed * 7 + i * 23) % PLACES.length]);
      const best = optimizeRoute(CITY_CENTER, stops);
      expect(best.map((p) => p.id).sort()).toEqual(stops.map((p) => p.id).sort());
      expect(routeKm(CITY_CENTER, best)).toBeLessThanOrEqual(routeKm(CITY_CENTER, stops) + 1e-9);
    }
  });
  test("aman untuk hari kosong", () => {
    expect(optimizeRoute(CITY_CENTER, [])).toEqual([]);
  });
});
