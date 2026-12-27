import type { Preferences } from "../types/place";

const prefs: Preferences = {
  days: 3, startDate: "", budget: 50_000, vibes: ["alam"], companion: null,
  startTime: "09:00", note: "pantai", customized: true,
};

async function load(fetchMock: jest.Mock) {
  jest.resetModules();
  process.env.REACT_APP_API_URL = "http://api.test/";
  global.fetch = fetchMock;
  return (await import("./recommendations")).getRecommendations;
}

afterEach(() => {
  delete process.env.REACT_APP_API_URL;
});

test("skor memakai hasil model saat backend menjawab", async () => {
  const fetchMock = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => [
      { Place_ID: 88, Cosine_Similarity: 0.2 },
      { Place_ID: 73, Cosine_Similarity: 0.1 },
    ],
  });
  const result = await (await load(fetchMock))(prefs, new AbortController().signal);
  expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/hasil");
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).inputs).toMatchObject({
    harga: 50000, waktu: "09:00", kategori: ["Alam"], deskripsi: "pantai",
  });
  expect(result.source).toBe("model");
  const model = (id: number) =>
    result.items.find((r) => r.place.id === id)?.parts.find((p) => p.key === "model")?.value;
  expect(model(88)).toBe(1);
  expect(model(73)).toBeCloseTo(0.5);
});

test("kembali ke skor lokal saat backend gagal", async () => {
  const getRecommendations = await load(jest.fn().mockRejectedValue(new Error("mati")));
  const result = await getRecommendations(prefs, new AbortController().signal);
  expect(result.source).toBe("fallback");
  expect(result.items).toHaveLength(144);
});
