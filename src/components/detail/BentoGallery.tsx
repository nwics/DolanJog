import { usePhotos } from "../../hooks/usePhotos";
import type { Place } from "../../types/place";
import { NoPhoto } from "../ui/KindIcon";

/** Susunan asimetris yang menyesuaikan jumlah foto yang benar-benar tersedia. */
const LAYOUTS: Record<number, string[]> = {
  1: ["col-span-6 row-span-2"],
  2: ["col-span-4 row-span-2", "col-span-2 row-span-2"],
  3: ["col-span-4 row-span-2", "col-span-2", "col-span-2"],
  4: ["col-span-3 row-span-2", "col-span-3", "col-span-2", "col-span-1"],
  5: ["col-span-3 row-span-2", "col-span-2", "col-span-1", "col-span-1", "col-span-2"],
};

/** Foto Wikimedia ditautkan ke halaman berkasnya, tempat atribusi dan lisensi. */
const photoPage = (url: string) =>
  url.startsWith("https://commons.wikimedia.org/wiki/Special:FilePath/")
    ? url.replace("Special:FilePath/", "File:").replace(/\?width=\d+$/, "")
    : url;

export function BentoGallery({ place }: { place: Place }) {
  const { photos, onError } = usePhotos(place);
  const shown = photos.slice(0, 5);
  if (!shown.length) {
    return (
      <div className="h-56 overflow-hidden rounded-2xl">
        <NoPhoto kind={place.kind} />
      </div>
    );
  }
  return (
    <div className="grid h-64 grid-cols-6 grid-rows-2 gap-2 overflow-hidden rounded-2xl sm:h-80">
      {shown.map((url, i) => (
        <a key={url} href={photoPage(url)} target="_blank" rel="noreferrer" className={`group relative overflow-hidden bg-paper-sunk outline-offset-[-3px] ${LAYOUTS[shown.length][i]}`} aria-label={`Buka foto ${i + 1} ${place.name} di tab baru`}>
          <img src={url} alt="" referrerPolicy="no-referrer" onError={() => onError(url)} className="absolute inset-0 h-full w-full object-cover transition-opacity group-hover:opacity-90" />
        </a>
      ))}
    </div>
  );
}
