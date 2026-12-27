import type { PlaceKind, Review } from "../../types/place";

/**
 * DATA CONTOH. Rating, jumlah ulasan, dan isi ulasan di file ini bukan
 * penilaian pengunjung sungguhan. Ganti modul ini dengan sumber asli sebelum
 * aplikasi dipakai publik, lalu ubah SOCIAL_IS_MOCK menjadi false agar
 * keterangan "data contoh" di antarmuka hilang.
 */
export const SOCIAL_IS_MOCK = true;

/** Hanya dataset awal (id 1 sampai 144) yang diberi nilai contoh. */
export const MOCK_MAX_ID = 144;

function seeded(id: number, salt: number) {
  let t = (id * 2654435761 + salt * 40503) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const mockRating = (id: number) =>
  Math.round((4 + seeded(id, 1) * 0.9) * 10) / 10;

export const mockReviewCount = (id: number) =>
  Math.round(60 + Math.pow(seeded(id, 2), 3) * 9000);

const REVIEWS: Record<PlaceKind, Review[]> = {
  pantai: [
    { traveler: "Pasangan", rating: 5, text: "Datang sekitar jam tiga, matahari sudah tidak terik dan masih sempat menunggu senja." },
    { traveler: "Keluarga dengan anak", rating: 4, text: "Warung dan toilet mudah dicari. Ombaknya kuat, jadi anak cukup main di pasir." },
  ],
  alam: [
    { traveler: "Rombongan teman", rating: 5, text: "Berangkat pagi sekali. Udara dingin, kabut masih turun, dan belum banyak orang." },
    { traveler: "Solo", rating: 4, text: "Jalan menuju lokasi menanjak dan sempit. Pastikan rem kendaraan sehat." },
  ],
  budaya: [
    { traveler: "Pasangan", rating: 5, text: "Pakai pemandu. Banyak detail bangunan yang akan terlewat kalau jalan sendiri." },
    { traveler: "Solo", rating: 4, text: "Siang cukup panas karena area terbuka. Bawa topi dan air minum." },
  ],
  museum: [
    { traveler: "Solo", rating: 5, text: "Koleksinya tertata dan keterangannya jelas. Satu setengah jam terasa pas." },
    { traveler: "Keluarga dengan anak", rating: 4, text: "Tempat yang nyaman saat hujan. Cek hari libur sebelum berangkat." },
  ],
  rekreasi: [
    { traveler: "Keluarga dengan anak", rating: 5, text: "Anak-anak betah sampai sore. Beberapa wahana dibayar terpisah dari tiket masuk." },
    { traveler: "Rombongan teman", rating: 4, text: "Akhir pekan ramai. Hari kerja antreannya jauh lebih pendek." },
  ],
  desa: [
    { traveler: "Rombongan teman", rating: 5, text: "Warganya ramah dan kegiatannya terasa sungguhan. Hubungi pengelola dulu sebelum datang." },
    { traveler: "Keluarga dengan anak", rating: 4, text: "Suasana tenang. Anak-anak senang bisa ikut mencoba kerajinan." },
  ],
  kuliner: [
    { traveler: "Rombongan teman", rating: 5, text: "Datang sebelum jam makan siang supaya masih kebagian tempat duduk." },
    { traveler: "Solo", rating: 4, text: "Pilihannya banyak. Siapkan uang tunai untuk kios kecil." },
  ],
};

export const mockReviews = (kind: PlaceKind) => REVIEWS[kind];
