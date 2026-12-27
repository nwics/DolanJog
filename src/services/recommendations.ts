import { VIBE_LABEL } from "../data/labels";
import type { Preferences } from "../types/place";

export interface ModelResult {
  /** Place_ID ke kemiripan 0 sampai 1; `null` bila skor dihitung lokal saja */
  similarity: Map<number, number> | null;
  /** "fallback" berarti backend dikonfigurasi tetapi gagal menjawab */
  source: "local" | "model" | "fallback";
}

/** Alamat backend Flask, misalnya http://localhost:5000. Opsional. */
const API_URL = process.env.REACT_APP_API_URL?.replace(/\/$/, "");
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

export async function askModel(prefs: Preferences, signal: AbortSignal): Promise<ModelResult> {
  if (!API_URL) return { similarity: null, source: "local" };
  const request = new AbortController();
  const abort = () => request.abort();
  signal.addEventListener("abort", abort);
  const timer = setTimeout(abort, TIMEOUT);
  try {
    return { similarity: await fetchSimilarity(prefs, request.signal), source: "model" };
  } catch {
    return { similarity: null, source: "fallback" };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}
