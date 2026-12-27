import { Link } from "react-router-dom";
import { TrendingDown, TrendingUp } from "lucide-react";
import { KIND_LABEL } from "../../data/labels";
import { formatCount } from "../../lib/format";
import type { PopularPlace } from "../../services/popularity";
import { LoadError } from "../ui/LoadError";
import { PlaceThumb } from "../ui/PlaceThumb";
import { RowSkeleton } from "../ui/RowSkeleton";
import { SaveButton } from "../ui/SaveButton";

interface Props {
  items: PopularPlace[] | null;
  savedAt?: number;
  failed: boolean;
  activeId: number | null;
  onRetry: () => void;
  onHover: (id: number | null) => void;
}

function Trend({ value }: { value: number | null }) {
  if (value === null || Math.abs(value) < 0.05) return null;
  const up = value > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 font-semibold ${up ? "text-ocean" : "text-ink-muted"}`}>
      <Icon size={14} aria-hidden />
      {up ? "Naik" : "Turun"} {Math.round(Math.abs(value) * 100)}%
    </span>
  );
}

export function PopularList({ items, savedAt, failed, activeId, onRetry, onHover }: Props) {
  return (
    <div>
      <h1 className="font-display text-[28px] font-medium leading-tight tracking-tight">Top 10 yang sedang ramai dicari</h1>
      <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
        Diurutkan dari kunjungan artikel Wikipedia tiap tempat selama 7 hari terakhir. Ini ukuran minat, bukan jumlah pengunjung di lokasi.
      </p>
      <div className="mt-5">
        {failed && !items ? (
          <LoadError message="Data popularitas gagal dimuat. Wikipedia mungkin sedang membatasi permintaan." onRetry={onRetry} />
        ) : !items ? (
          <RowSkeleton label="Memuat Top 10" />
        ) : (
          <ol className="divide-y divide-line">
            {items.map(({ place, week, trend }, i) => (
              <li
                key={place.id}
                id={`place-${place.id}`}
                onMouseEnter={() => onHover(place.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(place.id)}
                onBlur={() => onHover(null)}
                className={`relative flex items-center gap-3 rounded-xl py-3 transition-colors sm:gap-4 ${activeId === place.id ? "bg-paper-warm" : ""}`}
              >
                <span className="w-9 shrink-0 text-center font-display text-3xl font-medium tabular-nums text-terra">{i + 1}</span>
                <PlaceThumb place={place} className="h-20 w-24 sm:w-28" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[19px] font-medium leading-snug">
                    <Link to={`/details/${place.id}`} className="after:absolute after:inset-0 hover:underline hover:decoration-1 hover:underline-offset-4">
                      {place.name}
                    </Link>
                  </h2>
                  <p className="text-sm text-ink-muted">{KIND_LABEL[place.kind]}, {place.area}</p>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-sm tabular-nums">
                    <span>{formatCount(week)} kunjungan artikel</span>
                    <Trend value={trend} />
                  </p>
                </div>
                <SaveButton place={place} className="z-10 mr-1 shrink-0 !shadow-none" />
              </li>
            ))}
          </ol>
        )}
      </div>
      {savedAt && (
        <p className="mt-5 text-sm text-ink-muted">
          Diperbarui {new Date(savedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}. Tempat yang belum punya artikel Wikipedia berbahasa Indonesia tidak ikut diperingkat.
        </p>
      )}
    </div>
  );
}
