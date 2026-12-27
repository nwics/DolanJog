import { Star } from "lucide-react";
import { formatCount, formatRating } from "../../lib/format";

export function Rating({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
      <Star size={14} className="fill-amber text-amber" aria-hidden />
      <span className="sr-only">Rating</span>
      <span className="font-semibold">{formatRating(value)}</span>
      {count !== undefined && (
        <span className="text-ink-muted">
          ({formatCount(count)}
          <span className="sr-only"> ulasan</span>)
        </span>
      )}
    </span>
  );
}
