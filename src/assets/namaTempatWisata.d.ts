export interface RawPlace {
  id: number;
  nama: string;
  deskripsi: string;
  jam: string;
  harga: string;
  lokasi: string;
  fasilitas: { nama: string; icon: string }[];
  aktivitas?: { nama: string; icon: string }[];
  web: { title: string; link: string };
  foto: string[];
  "detail lokasi": string;
}
export const wisataData: RawPlace[];
