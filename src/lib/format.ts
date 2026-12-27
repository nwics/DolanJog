import type { OpeningHours, Place } from "../types/place";

const compact = (n: number) =>
  n >= 1000 ? `${(n / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}rb` : `${n}`;

export function formatPrice({ priceMin, priceMax }: Pick<Place, "priceMin" | "priceMax">) {
  if (priceMin === null || priceMax === null) return "Cek harga";
  if (priceMax === 0) return "Gratis";
  if (priceMin === priceMax) return `Rp${compact(priceMax)}`;
  if (priceMin === 0) return `Gratis–Rp${compact(priceMax)}`;
  return `Rp${compact(priceMin)}–${compact(priceMax)}`;
}

export const formatKm = (km: number) =>
  `${km.toLocaleString("id-ID", { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;

export function formatMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} mnt`;
  return m ? `${h} jam ${m} mnt` : `${h} jam`;
}

export const formatRating = (rating: number | null) =>
  rating === null ? "–" : rating.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const formatCount = (n: number) => n.toLocaleString("id-ID");

export const formatClock = (minutes: number) => {
  const m = minutes % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`;
};

/** Membaca format dataset seperti "08.30 - 16.00", "09.00 -17.00", "09.00 - 00.00". */
export function parseHours(raw?: string): OpeningHours | null {
  const times = Array.from((raw ?? "").matchAll(/(\d{1,2})[.:](\d{2})/g)).map(
    (m) => Number(m[1]) * 60 + Number(m[2])
  );
  if (times.length < 2) return null;
  const [open, end] = times;
  if (open === 0 && end >= 1439) return { open: 0, close: 1440, allDay: true };
  return { open, close: end <= open ? end + 1440 : end, allDay: false };
}

export function parsePrice(raw?: string | number): [number, number] | null {
  const values = (String(raw ?? "").match(/\d+/g) ?? []).map(Number);
  if (!values.length) return null;
  return [Math.min(...values), Math.max(...values)];
}

/** Menit sejak tengah malam di zona WIB, di mana pun pengguna berada. */
export function nowInJogja(date = new Date()) {
  return (date.getUTCHours() * 60 + date.getUTCMinutes() + 7 * 60) % 1440;
}

export function isOpenAt(hours: OpeningHours, minute: number) {
  return (
    hours.allDay ||
    (minute >= hours.open && minute < hours.close) ||
    minute + 1440 < hours.close
  );
}

export const formatHours = (hours: OpeningHours | null) =>
  !hours ? "Belum diketahui" : hours.allDay ? "24 jam" : `${formatClock(hours.open)}–${formatClock(hours.close)}`;
