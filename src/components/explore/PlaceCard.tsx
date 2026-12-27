import { memo, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, Car, ChevronLeft, ChevronRight } from "lucide-react";
import { KIND_LABEL } from "../../data/labels";
import { useTrip } from "../../context/TripContext";
import { usePhotos } from "../../hooks/usePhotos";
import { formatKm, formatMinutes, formatPrice } from "../../lib/format";
import { topReasons } from "../../lib/scoring";
import type { Place, Recommendation } from "../../types/place";
import { NoPhoto } from "../ui/KindIcon";
import { MatchBadge } from "../ui/MatchBadge";
import { Rating } from "../ui/Rating";
import { SaveButton } from "../ui/SaveButton";

function PhotoCarousel({ place }: { place: Place }) {
  const { photos, onError } = usePhotos(place);
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // Foto berikutnya baru dimuat setelah ada tanda minat, supaya grid tetap ringan.
  const [engaged, setEngaged] = useState(false);
  const current = Math.min(index, Math.max(0, photos.length - 1));

  // Browser tetap mengunduh gambar yang sudah dilepas dari halaman. Batalkan,
  // supaya foto besar tidak menahan gambar di tab lain dari server yang sama.
  useEffect(() => {
    const element = scroller.current;
    return () =>
      element?.querySelectorAll("img").forEach((img) => {
        if (!img.complete) img.removeAttribute("src");
      });
  }, []);

  const go = (delta: number) => {
    const el = scroller.current;
    if (!el) return;
    setEngaged(true);
    el.scrollTo({ left: (current + delta) * el.clientWidth, behavior: "smooth" });
  };

  if (!photos.length) return <NoPhoto kind={place.kind} />;

  return (
    <div
      className="h-full"
      onPointerEnter={() => setEngaged(true)}
      onPointerDown={() => setEngaged(true)}
      onFocus={() => setEngaged(true)}
    >
      <div
        ref={scroller}
        className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto"
        onScroll={(e) =>
          setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
        }
      >
        {photos.map((url, i) => (
          <Link
            key={url}
            to={`/details/${place.id}`}
            tabIndex={-1}
            aria-hidden
            className="h-full w-full shrink-0 snap-center bg-paper-sunk"
          >
            {(i === 0 || (engaged && i <= current + 1)) && (
              <img
                src={url}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                draggable={false}
                onError={() => onError(url)}
                className="h-full w-full object-cover"
              />
            )}
          </Link>
        ))}
      </div>
      {photos.length > 1 && (
        <>
          {([-1, 1] as const).map((delta) => {
            const disabled = delta < 0 ? current === 0 : current === photos.length - 1;
            const Icon = delta < 0 ? ChevronLeft : ChevronRight;
            return (
              <button
                key={delta}
                type="button"
                onClick={() => go(delta)}
                disabled={disabled}
                aria-label={`Foto ${delta < 0 ? "sebelumnya" : "berikutnya"}, ${place.name}`}
                className={`absolute top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-paper/95 opacity-0 shadow-card transition-opacity focus-visible:opacity-100 disabled:invisible group-hover:opacity-100 lg:flex ${
                  delta < 0 ? "left-2" : "right-2"
                }`}
              >
                <Icon size={16} aria-hidden />
              </button>
            );
          })}
          <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5" aria-hidden>
            {photos.map((url, i) => (
              <span
                key={url}
                className={`h-1.5 w-1.5 rounded-full shadow ${i === current ? "bg-white" : "bg-white/55"}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

interface PlaceCardProps {
  rec: Recommendation;
  active: boolean;
  onHover: (id: number | null) => void;
}

export const PlaceCard = memo(function PlaceCard({ rec, active, onHover }: PlaceCardProps) {
  const { place, score } = rec;
  const { dayOf } = useTrip();
  const day = dayOf(place.id);
  return (
    <article
      id={`place-${place.id}`}
      className="group scroll-mt-4"
      onMouseEnter={() => onHover(place.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(place.id)}
      onBlur={() => onHover(null)}
    >
      <div
        className={`relative aspect-[4/3] overflow-hidden rounded-2xl ring-offset-2 transition-shadow ${
          active ? "ring-2 ring-terra" : ""
        }`}
      >
        <PhotoCarousel place={place} />
        <span className="pointer-events-none absolute left-3 top-3">
          <MatchBadge score={score} />
        </span>
        <SaveButton place={place} className="absolute right-2.5 top-2.5" />
      </div>

      <div className="relative pt-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-[19px] font-medium leading-snug">
            <Link to={`/details/${place.id}`} className="after:absolute after:inset-0 hover:underline hover:decoration-1 hover:underline-offset-4">
              {place.name}
            </Link>
          </h3>
          <span className="pt-0.5 text-sm">
            <Rating value={place.rating} count={place.reviewCount} />
          </span>
        </div>
        <p className="mt-0.5 text-sm text-ink-muted">
          {KIND_LABEL[place.kind]}, {place.area}
        </p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm tabular-nums">
          <span className="font-semibold">{formatPrice(place)}</span>
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <Car size={14} aria-hidden />±{formatKm(place.distanceKm)}, {formatMinutes(place.travelMinutes)}
          </span>
        </p>
        <p className="mt-1.5 text-sm font-medium leading-snug text-terra">
          {topReasons(rec).join(". ")}
        </p>
        {day >= 0 && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-ocean">
            <CalendarCheck size={14} aria-hidden /> Hari {day + 1}
          </p>
        )}
      </div>
    </article>
  );
});

export function CardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[4/3] !rounded-2xl" />
      <div className="skeleton mt-3 h-5 w-3/4" />
      <div className="skeleton mt-2 h-4 w-1/2" />
      <div className="skeleton mt-2 h-4 w-2/3" />
    </div>
  );
}
