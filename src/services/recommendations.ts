import { PLACES } from "../data/places";
import { VIBE_LABEL } from "../data/labels";
import { scorePlace } from "../lib/scoring";
import type { Preferences, Recommendation } from "../types/place";

export interface RecommendationResult {
  items: Recommendation[];
  /** "model" bila skor memakai hasil backend Flask */
  source: "local" | "model" | "fallback";
}

/** Alamat backend Flask, misalnya http://localhost:5000. Opsional. */
const API_URL = process.env.REACT_APP_API_URL?.replace(/\/$/, "");
const LOCAL_DELAY = 450;
const TIMEOUT = 12_000;

interface ApiRow {
  Place_ID: number;
  Cosine_Similarity: number;
}

async function fetchSimilarity(prefs: Preferences, signal: AbortSignal) {
  const response = await fetch(`${API_URL}/hasil`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      inputs: {
        harga: prefs.budget ?? "",
        fasilitas: [],
        waktu: prefs.startTime,
        kategori: prefs.vibes.map((v) => VIBE_LABEL[v]),
        deskripsi: prefs.note,
      },
    }),
  });
  if (!response.ok) throw new Error(`Backend menjawab ${response.status}`);
  const rows: ApiRow[] = await response.json();
  // Cosine similarity mentah umumnya kecil, jadi dinormalkan ke nilai tertinggi.
  const max = Math.max(...rows.map((r) => r.Cosine_Similarity), 1e-9);
  return new Map(rows.map((r) => [r.Place_ID, r.Cosine_Similarity / max]));
}

export async function getRecommendations(
  prefs: Preferences,
  signal: AbortSignal
): Promise<RecommendationResult> {
  if (!API_URL) {
    await new Promise((resolve) => setTimeout(resolve, LOCAL_DELAY));
    return { items: PLACES.map((p) => scorePlace(p, prefs)), source: "local" };
  }

  const request = new AbortController();
  const abort = () => request.abort();
  signal.addEventListener("abort", abort);
  const timer = setTimeout(abort, TIMEOUT);
  try {
    const similarity = await fetchSimilarity(prefs, request.signal);
    return {
      items: PLACES.map((p) => scorePlace(p, prefs, similarity.get(p.id) ?? 0)),
      source: "model",
    };
  } catch {
    return { items: PLACES.map((p) => scorePlace(p, prefs)), source: "fallback" };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}
