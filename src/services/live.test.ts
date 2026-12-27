import { toPlaces } from "../data/places";
import { cached } from "../lib/storage";
import { parseEventDates, toEvents, todayInJogja } from "./events";
import { rankPlaces, summarize } from "./popularity";

test.each([
  ["Jogja Halal Fest #3 (4-6 Desember 2026)", "2026-12-04", "2026-12-06"],
  ["ARTJOG 2026: ARS LONGA (19 Juni – 30 Agustus 2026)", "2026-06-19", "2026-08-30"],
  ["Prambanan Shiva Festival 2027 (6 Januari – 14 Maret 2027)", "2027-01-06", "2027-03-14"],
  ["BARON 10K (13 Desember 2026)", "2026-12-13", "2026-12-13"],
  ["Jogja Fashion Week 2026 (13–16 August 2026)", "2026-08-13", "2026-08-16"],
  ["Gamelan Festival 2026 (21 Juli-2 Agustus 2026 )", "2026-07-21", "2026-08-02"],
  ["Malam Tahun Baru (30 Desember – 2 Januari 2027)", "2026-12-30", "2027-01-02"],
])("membaca tanggal %s", (title, start, end) => {
  expect(parseEventDates(title)).toEqual({ start, end });
});

test("judul tanpa tanggal yang sah diabaikan", () => {
  expect(parseEventDates("FESTIVAL LITERASI JOGJA 2026")).toBeNull();
  expect(parseEventDates("Acara (31 Februari 2026)")).toBeNull();
});

test("post kalender bulanan dan HTML tidak ikut menjadi event", () => {
  const post = (id: number, title: string) => ({
    id, link: "https://contoh.test/x", title: { rendered: title },
    excerpt: { rendered: "<p>Halo &amp; <script>alert(1)</script>selamat [&hellip;]</p>" }, featured_media: 0,
  });
  const events = toEvents([
    post(1, "Run&#8217;n Shine (18–20 September 2026)"),
    post(2, "Calendar Of Event Desember 2026"),
  ]);
  expect(events).toHaveLength(1);
  expect(events[0].title).toBe("Run’n Shine");
  expect(events[0].summary).not.toContain("<");
});

test("hari berganti mengikuti WIB", () => {
  expect(todayInJogja(new Date("2026-12-26T18:00:00Z"))).toBe("2026-12-27");
});

test("minggu berjalan dibandingkan minggu sebelumnya, hari kosong dilewati", () => {
  const views = Object.fromEntries(
    Array.from({ length: 16 }, (_, i) => [`2026-12-${11 + i}`, i === 15 ? null : i < 8 ? 10 : 20])
  );
  expect(summarize(views)).toEqual({ week: 140, previous: 70 });
});

test("peringkat memakai satu tempat per artikel dan menyembunyikan tren yang tipis", () => {
  const places = toPlaces(
    [
      { id: 1, nama: "A", lat: -7.8, lng: 110.3, wikipedia: "A" },
      { id: 2, nama: "A kembar", lat: -7.8, lng: 110.3, wikipedia: "A" },
      { id: 3, nama: "B", lat: -7.8, lng: 110.3, wikipedia: "B" },
      { id: 4, nama: "Tanpa artikel", lat: -7.8, lng: 110.3 },
    ],
    "dataset"
  );
  const top = rankPlaces(places, { A: { week: 50, previous: 5 }, B: { week: 120, previous: 100 } });
  expect(top.map((t) => t.place.id)).toEqual([3, 1]);
  expect(top[0].trend).toBeCloseTo(0.2);
  expect(top[1].trend).toBeNull();
});

test("salinan lama dipakai saat sumber gagal", async () => {
  localStorage.setItem("uji", JSON.stringify({ savedAt: 0, data: ["lama"] }));
  const fail = () => Promise.reject(new Error("mati"));
  expect((await cached("uji", 1000, fail)).data).toEqual(["lama"]);
  await expect(cached("kosong", 1000, fail)).rejects.toThrow("mati");
});
