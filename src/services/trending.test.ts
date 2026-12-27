import { toPlaces } from "../data/places";
import { buzz, linkPlaces, toFeed } from "./trending";

const NOW = Date.parse("2026-12-27");
const article = (publisher: string, date: string, url = `https://contoh.test/${publisher}`) => ({
  url, publisher, date, title: `Daftar ${publisher}`,
});

test("media berbeda dan artikel baru menaikkan urutan, media yang sama dihitung sekali", () => {
  const one = buzz([article("A", "2026-12-27")], NOW);
  expect(one).toBeCloseTo(1);
  expect(buzz([article("A", "2026-12-27"), article("A", "2026-12-20")], NOW)).toBeCloseTo(1);
  expect(buzz([article("A", "2026-12-27"), article("B", "2026-10-28")], NOW)).toBeCloseTo(1.5);
  expect(buzz([article("A", "2025-01-01")], NOW)).toBe(0);
});

const data = {
  updatedAt: "2026-12-27",
  articles: [article("A", "2026-12-20"), article("B", "2026-06-01"), article("C", "2024-01-01"), article("X", "2026-12-26", "javascript:alert(1)")],
  places: [
    { key: "lama", name: "Kafe Lama", type: "kafe", mentions: [1] },
    { key: "ramai", name: "Kafe Ramai", type: "kafe", photogenic: true, lat: -7.78, lng: 110.37, address: "Jl. Contoh, Kabupaten Sleman", instagram: "kaferamai", mentions: [0, 1] },
    { key: "usang", name: "Kafe Usang", type: "kafe", mentions: [2] },
    { key: "jahat", name: "Tautan Jahat", type: "kafe", instagram: "a/../b", mentions: [3] },
    { key: "heha sky view", name: "HeHa Sky View", type: "wisata", mentions: [1] },
    { name: 5 },
  ],
};

test("entri rusak, usang, atau bertautan tidak aman dibuang", () => {
  const feed = toFeed(data, NOW);
  expect(feed.items.map((i) => i.name)).toEqual(["Kafe Ramai", "Kafe Lama", "HeHa Sky View"]);
  const [top] = feed.items;
  expect(top.place).toMatchObject({ origin: "media", area: "Sleman", priceMin: null, rating: null });
  expect(top.place!.vibes).toEqual(["kuliner", "fotogenik"]);
  expect(() => toFeed({ places: "x" })).toThrow();
});

test("tempat yang sudah dikenal dipakai, sisanya tanpa letak", () => {
  const places = toPlaces([{ id: 7, nama: "Heha Sky View", lat: -7.84, lng: 110.47 }], "dataset");
  const items = linkPlaces(toFeed(data, NOW).items, places);
  expect(items.find((i) => i.key === "heha sky view")!.place!.id).toBe(7);
  expect(items.find((i) => i.key === "lama")!.place).toBeNull();
});
