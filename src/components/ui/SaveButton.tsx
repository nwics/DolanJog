import { Heart } from "lucide-react";
import { useTrip } from "../../context/TripContext";
import type { Place } from "../../types/place";

export function SaveButton({ place, className = "" }: { place: Place; className?: string }) {
  const { saved, toggleSaved } = useTrip();
  const active = saved.includes(place.id);
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`Simpan ${place.name}`}
      onClick={() => toggleSaved(place.id)}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full bg-paper/95 shadow-card transition-colors hover:bg-paper ${className}`}
    >
      <Heart size={18} aria-hidden className={active ? "fill-terra text-terra" : "text-ink"} />
    </button>
  );
}
