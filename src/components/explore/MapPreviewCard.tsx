import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { KIND_LABEL } from "../../data/labels";
import { usePhotos } from "../../hooks/usePhotos";
import { formatKm, formatPrice } from "../../lib/format";
import type { Recommendation } from "../../types/place";
import { NoPhoto } from "../ui/KindIcon";
import { Rating } from "../ui/Rating";

export function MapPreviewCard({ rec, onClose }: { rec: Recommendation; onClose: () => void }) {
  const { place, score } = rec;
  const { photos, onError } = usePhotos(place);
  return (
    <div className="relative flex overflow-hidden rounded-2xl border border-line bg-paper shadow-float">
      <div className="w-28 shrink-0 bg-paper-sunk">
        {photos[0] ? (
          <img
            key={photos[0]}
            src={photos[0]}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => onError(photos[0])}
            className="absolute h-full w-28 object-cover"
          />
        ) : (
          <NoPhoto kind={place.kind} compact />
        )}
      </div>
      <div className="min-w-0 flex-1 p-3.5 pr-11">
        <p className="text-[13px] font-bold tabular-nums text-terra">{score}% Cocok</p>
        <h3 className="font-display text-lg font-medium leading-snug">
          <Link to={`/details/${place.id}`} className="after:absolute after:inset-0 hover:underline">
            {place.name}
          </Link>
        </h3>
        <p className="text-sm text-ink-muted">{KIND_LABEL[place.kind]}</p>
        <p className="mt-1 flex flex-wrap gap-x-3 text-sm tabular-nums">
          <Rating value={place.rating} />
          <span className="font-semibold">{formatPrice(place)}</span>
          <span className="text-ink-muted">±{formatKm(place.distanceKm)}</span>
        </p>
      </div>
      <button type="button" onClick={onClose} aria-label="Tutup pratinjau" className="icon-btn absolute right-1 top-1 z-10">
        <X size={18} aria-hidden />
      </button>
    </div>
  );
}
