import { COMPANION_LABEL, KIND_LABEL, VIBE_LABEL } from "../data/labels";
import type {
  Companion,
  MatchPart,
  Place,
  Preferences,
  Recommendation,
  Vibe,
} from "../types/place";
import { formatKm, formatPrice, formatRating } from "./format";

const COMPANION_VIBES: Record<Companion, Vibe[]> = {
  solo: ["budaya", "hidden-gem"],
  pasangan: ["fotogenik", "hidden-gem"],
  keluarga: ["keluarga"],
  teman: ["alam", "kuliner"],
};

const STOPWORDS = new Set(
  "yang dan di ke dari untuk dengan saya ingin mau tempat wisata cocok banyak ada atau pada bisa".split(" ")
);

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const words = (text: string): string[] => text.toLowerCase().match(/[a-z]{3,}/g) ?? [];

function notePart(place: Place, note: string): MatchPart | null {
  const terms = Array.from(new Set(words(note).filter((w) => !STOPWORDS.has(w))));
  if (!terms.length) return null;
  const haystack = [
    place.name,
    place.description,
    KIND_LABEL[place.kind],
    ...place.vibes.map((v) => VIBE_LABEL[v]),
    ...place.facilities,
  ]
    .join(" ")
    .toLowerCase();
  const hits = terms.filter((t) => haystack.includes(t));
  return {
    key: "note",
    label: "Catatanmu",
    reason: hits.length ? `Menyebut ${hits.slice(0, 3).join(", ")}` : "Tidak ada kata yang cocok",
    value: hits.length / terms.length,
    weight: 20,
  };
}

/**
 * Skor transparan: rata-rata berbobot dari beberapa bagian. Bagian yang sama
 * dipakai untuk menampilkan alasan, jadi penjelasan selalu sesuai angkanya.
 *
 * `similarity` (0 sampai 1) berasal dari model cosine similarity di backend.
 */
export function scorePlace(
  place: Place,
  prefs: Preferences,
  similarity?: number
): Recommendation {
  const parts: MatchPart[] = [];

  if (prefs.vibes.length) {
    const matched = prefs.vibes.filter((v) => place.vibes.includes(v));
    parts.push({
      key: "vibe",
      label: "Vibe",
      reason: matched.length
        ? `Sesuai vibe ${matched.map((v) => VIBE_LABEL[v]).join(" & ")}`
        : "Di luar vibe pilihanmu",
      value: matched.length ? 0.65 + 0.35 * (matched.length / prefs.vibes.length) : 0.1,
      weight: 40,
    });
  }

  if (prefs.budget !== null && place.priceMax === null) {
    parts.push({ key: "budget", label: "Budget", reason: "Biaya masuk belum diketahui", value: 0.5, weight: 20 });
  } else if (prefs.budget !== null && place.priceMax !== null) {
    const within = place.priceMax <= prefs.budget;
    parts.push({
      key: "budget",
      label: "Budget",
      reason: within
        ? place.priceMax === 0
          ? "Tanpa biaya masuk"
          : `Masuk budget, ${formatPrice(place)}`
        : `Di atas budget, ${formatPrice(place)}`,
      value: within ? 1 : clamp(prefs.budget / place.priceMax) * 0.7,
      weight: 20,
    });
  }

  // Perjalanan lebih panjang memberi ruang untuk tempat yang lebih jauh.
  const reach = 35 + prefs.days * 12;
  parts.push({
    key: "distance",
    label: "Jarak",
    reason: `±${formatKm(place.distanceKm)} dari pusat kota`,
    value: clamp(1 - Math.max(0, place.distanceKm - 5) / reach),
    weight: 15,
  });

  parts.push({
    key: "rating",
    label: "Rating",
    reason: place.rating === null ? "Belum ada rating" : `Rating ${formatRating(place.rating)}`,
    value: place.rating === null ? 0.5 : clamp((place.rating - 3.5) / 1.4),
    weight: 10,
  });

  if (prefs.companion) {
    const fits = COMPANION_VIBES[prefs.companion].some((v) => place.vibes.includes(v));
    const who = COMPANION_LABEL[prefs.companion].toLowerCase();
    parts.push({
      key: "companion",
      label: "Teman jalan",
      reason: fits ? `Pas untuk perjalanan ${who}` : `Kurang khas untuk perjalanan ${who}`,
      value: fits ? 1 : 0.4,
      weight: 15,
    });
  }

  const note = notePart(place, prefs.note);
  if (note) parts.push(note);

  if (similarity !== undefined) {
    parts.push({
      key: "model",
      label: "Kemiripan deskripsi",
      reason: similarity > 0 ? "Dipilih model rekomendasi" : "Di luar 10 pilihan teratas model",
      value: clamp(similarity),
      weight: 25,
    });
  }

  const total = parts.reduce((sum, p) => sum + p.weight, 0);
  const score = parts.reduce((sum, p) => sum + p.weight * p.value, 0) / total;
  return { place, parts, score: Math.min(99, Math.round(score * 100)) };
}

/** Dua alasan terkuat, menurut sumbangannya ke skor. */
export function topReasons(rec: Recommendation, count = 2) {
  return [...rec.parts]
    .filter((p) => p.value >= 0.6)
    .sort((a, b) => b.weight * b.value - a.weight * a.value)
    .slice(0, count)
    .map((p) => p.reason);
}
