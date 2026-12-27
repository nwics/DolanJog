import { usePhotos } from "../../hooks/usePhotos";
import type { Place } from "../../types/place";
import { NoPhoto } from "./KindIcon";

export function PlaceThumb({ place, className }: { place: Place; className: string }) {
  const { photos, onError } = usePhotos(place);
  return (
    <div className={`shrink-0 overflow-hidden rounded-xl bg-paper-sunk ${className}`}>
      {photos[0] ? (
        <img key={photos[0]} src={photos[0]} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => onError(photos[0])} className="h-full w-full object-cover" />
      ) : (
        <NoPhoto kind={place.kind} compact />
      )}
    </div>
  );
}
