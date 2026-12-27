import { AtSign, Camera, Coffee, MapPin, UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";
import { mapsSearch, type TrendingItem, type TrendingType } from "../../services/trending";
import { LoadError } from "../ui/LoadError";
import { PlaceThumb } from "../ui/PlaceThumb";
import { RowSkeleton } from "../ui/RowSkeleton";
import { SaveButton } from "../ui/SaveButton";

export type TrendingFilter = "all" | "kafe" | "kuliner" | "photogenic";
const FILTERS: [TrendingFilter, string][] = [
  ["all", "Semua"],
  ["kafe", "Kafe & kopi"],
  ["photogenic", "Instagramable"],
  ["kuliner", "Tempat makan"],
];
export const matchesFilter = (item: TrendingItem, filter: TrendingFilter) =>
  filter === "all" || (filter === "photogenic" ? item.photogenic : item.type === filter);

const TYPE: Record<TrendingType, { label: string; Icon: typeof Coffee }> = {
  kafe: { label: "Kafe", Icon: Coffee },
  kuliner: { label: "Tempat makan", Icon: UtensilsCrossed },
  wisata: { label: "Tempat wisata", Icon: Camera },
};

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

interface Props {
  /** Sudah disaring; `null` selama dimuat */
  items: TrendingItem[] | null;
  visible: number;
  updatedAt?: string;
  failed: boolean;
  filter: TrendingFilter;
  activeId: number | null;
  onFilter: (filter: TrendingFilter) => void;
  onMore: () => void;
  onRetry: () => void;
  onHover: (id: number | null) => void;
}

function Row({ item, rank, active, onHover }: { item: TrendingItem; rank: number; active: boolean; onHover: Props["onHover"] }) {
  const { place, mentions, publishers } = item;
  const { label, Icon } = TYPE[item.type];
  const latest = mentions[0];
  const hover = place ? () => onHover(place.id) : undefined;
  const leave = place ? () => onHover(null) : undefined;
  const titleClass = "after:absolute after:inset-0 hover:underline hover:decoration-1 hover:underline-offset-4";
  return (
    <li
      id={place ? `place-${place.id}` : undefined}
      onMouseEnter={hover}
      onMouseLeave={leave}
      onFocus={hover}
      onBlur={leave}
      className={`relative flex items-start gap-3 rounded-xl py-4 transition-colors sm:gap-4 ${active ? "bg-paper-warm" : ""}`}
    >
      <span className="w-9 shrink-0 pt-5 text-center font-display text-3xl font-medium tabular-nums text-terra">{rank}</span>
      {place?.photos.length ? (
        <PlaceThumb place={place} className="h-20 w-20 sm:w-28" />
      ) : (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-ocean-tint text-ocean sm:w-28">
          <Icon size={24} strokeWidth={1.75} aria-hidden />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-[19px] font-medium leading-snug">
          {place ? (
            <Link to={`/details/${place.id}`} className={titleClass}>{item.name}</Link>
          ) : (
            <a href={mapsSearch(item)} target="_blank" rel="noreferrer" className={titleClass}>
              {item.name}
              <span className="sr-only"> (cari di Google Maps, tab baru)</span>
            </a>
          )}
        </h2>
        <p className="text-sm text-ink-muted">
          {label}
          {(item.address || place?.area) && <>, <span>{item.address || place!.area}</span></>}
        </p>
        <p className="mt-1 text-sm">
          <span className="font-semibold tabular-nums">
            {publishers > 1 ? `Dimuat ${publishers} media` : `Dimuat ${latest.publisher}`}
          </span>
          <span className="text-ink-muted">, {publishers > 1 ? "terakhir " : ""}{shortDate(latest.date)}</span>
        </p>
        <p className="mt-0.5 line-clamp-1 text-sm">
          <a className="link relative z-10 font-normal" href={latest.url} target="_blank" rel="noreferrer">{latest.title}</a>
        </p>
        {(item.instagram || !place) && (
          <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {item.instagram && (
              <a className="link relative z-10 inline-flex items-center gap-1.5" href={`https://www.instagram.com/${item.instagram}/`} target="_blank" rel="noreferrer">
                <AtSign size={14} aria-hidden /> {item.instagram} di Instagram
              </a>
            )}
            {!place && (
              <span className="inline-flex items-center gap-1.5 text-ink-muted">
                <MapPin size={14} aria-hidden /> Buka di Google Maps
              </span>
            )}
          </p>
        )}
      </div>
      {place && <SaveButton place={place} className="z-10 mr-1 mt-5 shrink-0 !shadow-none" />}
    </li>
  );
}

export function TrendingList({ items, visible, updatedAt, failed, filter, activeId, onFilter, onMore, onRetry, onHover }: Props) {
  return (
    <div>
      <h1 className="font-display text-[28px] font-medium leading-tight tracking-tight">Lagi hits di Jogja</h1>
      <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
        Kafe, tempat makan, dan spot foto yang sering masuk daftar rekomendasi media belakangan ini. Makin banyak media dan makin baru artikelnya, makin tinggi urutannya.
      </p>
      <div role="group" aria-label="Jenis tempat hits" className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 lg:-mx-6 lg:px-6">
        {FILTERS.map(([key, label]) => (
          <button key={key} type="button" className="chip" aria-pressed={filter === key} onClick={() => onFilter(key)}>{label}</button>
        ))}
      </div>
      <div className="mt-3">
        {failed && !items ? (
          <LoadError message="Daftar tempat hits gagal dimuat." onRetry={onRetry} />
        ) : !items ? (
          <RowSkeleton label="Memuat tempat yang lagi hits" />
        ) : items.length ? (
          <>
            <ol className="divide-y divide-line">
              {items.slice(0, visible).map((item, i) => (
                <Row key={item.key} item={item} rank={i + 1} active={Boolean(item.place) && item.place!.id === activeId} onHover={onHover} />
              ))}
            </ol>
            {items.length > visible && (
              <div className="mt-6 text-center">
                <button type="button" className="btn btn-quiet tabular-nums" onClick={onMore}>
                  Tampilkan lagi ({items.length - visible} tersisa)
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="py-6 text-ink-muted">Belum ada tempat untuk jenis ini.</p>
        )}
      </div>
      {items && (
        <p className="mt-6 max-w-[65ch] text-sm text-ink-muted">
          {updatedAt && `Diperbarui ${shortDate(updatedAt)}. `}
          Instagram dan TikTok tidak membuka data lokasi populernya, jadi urutan ini bukan jumlah unggahan. Peta hanya menampilkan tempat yang letaknya sudah pasti.
        </p>
      )}
    </div>
  );
}
