import type { Companion, PlaceKind, Vibe } from "../types/place";

export const VIBE_LABEL: Record<Vibe, string> = {
  alam: "Alam",
  kuliner: "Kuliner",
  budaya: "Budaya",
  keluarga: "Ramah Keluarga",
  "hidden-gem": "Hidden Gem",
  fotogenik: "Fotogenik",
  budget: "Budget",
};
export const VIBES = Object.keys(VIBE_LABEL) as Vibe[];

export const KIND_LABEL: Record<PlaceKind, string> = {
  pantai: "Pantai",
  alam: "Wisata alam",
  budaya: "Budaya & sejarah",
  museum: "Museum & galeri",
  rekreasi: "Taman rekreasi",
  desa: "Desa wisata",
  kuliner: "Kuliner & pasar",
};

export const COMPANION_LABEL: Record<Companion, string> = {
  solo: "Sendiri",
  pasangan: "Pasangan",
  keluarga: "Keluarga",
  teman: "Teman",
};

export const BUDGET_OPTIONS: { value: number | null; label: string; hint: string }[] = [
  { value: 10_000, label: "Hemat", hint: "Sampai Rp10.000 per tempat" },
  { value: 50_000, label: "Menengah", hint: "Sampai Rp50.000 per tempat" },
  { value: null, label: "Bebas", hint: "Tanpa batas biaya masuk" },
];
export const budgetLabel = (value: number | null) =>
  BUDGET_OPTIONS.find((o) => o.value === value)?.label ?? "Bebas";
