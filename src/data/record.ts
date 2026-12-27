import type { PlaceKind, Vibe } from "../types/place";

/**
 * Bentuk satu tempat di public/data/places.json (atau di API pengganti).
 * Hanya id, nama, lat, dan lng yang wajib. Sisanya boleh kosong: jenis, vibe,
 * dan lama kunjungan ditebak, sedangkan harga, jam, dan rating yang kosong
 * ditampilkan sebagai belum diketahui.
 */
export interface PlaceRecord {
  id: number;
  nama: string;
  lat: number;
  lng: number;
  jenis?: PlaceKind;
  wilayah?: string;
  alamat?: string;
  /** "10000" atau rentang "5000-20000"; "0" berarti gratis */
  harga?: string | number;
  /** "08.00 - 17.00" */
  jam?: string;
  /** Menit */
  durasi?: number;
  vibes?: Vibe[];
  fasilitas?: string[];
  deskripsi?: string;
  sorotan?: string[];
  sumber?: { judul: string; url: string };
  foto?: string[];
  /** Judul artikel di id.wikipedia.org, dipakai untuk Top 10 */
  wikipedia?: string;
  rating?: number;
  jumlahUlasan?: number;
}
