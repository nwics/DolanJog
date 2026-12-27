import { useCallback, useState } from "react";
import type { Place } from "../types/place";

/** Foto yang gagal dimuat dibuang supaya galeri tidak menampilkan gambar rusak. */
export function usePhotos(place: Place) {
  const [failed, setFailed] = useState<string[]>([]);
  const onError = useCallback(
    (url: string) => setFailed((f) => (f.includes(url) ? f : [...f, url])),
    []
  );
  return { photos: place.photos.filter((p) => !failed.includes(p)), onError };
}
