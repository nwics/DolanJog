import { budgetLabel, COMPANION_LABEL, VIBE_LABEL } from "../../data/labels";
import type { RecommendationResult } from "../../services/recommendations";
import type { Preferences } from "../../types/place";

interface Props {
  prefs: Preferences;
  source?: RecommendationResult["source"];
  onEdit: () => void;
}

export function RecommendationBanner({ prefs, source, onEdit }: Props) {
  const facts = [
    `${prefs.days} hari`,
    prefs.budget === null ? "Budget bebas" : `Budget ${budgetLabel(prefs.budget).toLowerCase()}`,
    prefs.vibes.map((v) => VIBE_LABEL[v]).join(" & "),
    prefs.companion ? `Bersama ${COMPANION_LABEL[prefs.companion].toLowerCase()}`.replace("Bersama sendiri", "Jalan sendiri") : "",
  ].filter(Boolean);
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-0 rounded-2xl bg-terra-tint px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm text-ink-muted">
          {prefs.customized ? "Dipersonalisasi untuk" : "Saran awal, belum disesuaikan denganmu"}
        </p>
        <p className="font-semibold tabular-nums">{facts.join(" • ")}</p>
        {source === "fallback" && (
          <p className="mt-1 text-sm text-ink-muted">
            Server rekomendasi tidak merespons, jadi skor dihitung di perangkatmu.
          </p>
        )}
      </div>
      <button type="button" onClick={onEdit} className="link min-h-[40px] text-sm">
        {prefs.customized ? "Ubah preferensi" : "Isi kuis selera"}
      </button>
    </div>
  );
}
