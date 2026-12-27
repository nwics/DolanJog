/** Skor tinggi terisi penuh supaya langsung menonjol saat grid dipindai. */
export function MatchBadge({ score }: { score: number }) {
  return (
    <span
      className={`inline-flex h-7 items-center rounded-full px-2.5 text-[13px] font-bold tabular-nums shadow-card ${
        score >= 85 ? "bg-terra text-white" : "bg-paper text-terra"
      }`}
    >
      {score}% Cocok
    </span>
  );
}
