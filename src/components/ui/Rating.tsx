import { Star } from "lucide-react";
import { formatCount, formatRating } from "../../lib/format";

export function Rating({ value, count }: { value: number | null; count?: number | null }) {
  if (value === null) return <span className="whitespace-nowrap text-ink-muted">Belum dinilai</span>;
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
      <Star size={14} className="fill-amber text-amber" aria-hidden />
      <span className="sr-only">Rating</span>
      <span className="font-semibold">{formatRating(value)}</span>
      {count !== undefined && count !== null && (
        <span className="text-ink-muted">
          ({formatCount(count)}
          <span className="sr-only"> ulasan</span>)
        </span>
      )}
    </span>
  );
}
