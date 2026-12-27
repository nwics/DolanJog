import {
  Baby, Camera, Compass, Landmark, SlidersHorizontal, Trees, UtensilsCrossed, Wallet,
} from "lucide-react";
import { VIBES, VIBE_LABEL } from "../../data/labels";
import type { Vibe } from "../../types/place";

const ICONS = {
  alam: Trees,
  kuliner: UtensilsCrossed,
  budaya: Landmark,
  keluarga: Baby,
  "hidden-gem": Compass,
  fotogenik: Camera,
  budget: Wallet,
} as const;

interface VibeRailProps {
  active: Vibe[];
  onToggle: (vibe: Vibe) => void;
  filterCount: number;
  onOpenFilters: () => void;
}

export function VibeRail({ active, onToggle, filterCount, onOpenFilters }: VibeRailProps) {
  return (
    <nav aria-label="Kategori" className="relative z-10 flex shrink-0 items-center gap-3 border-b border-line bg-paper px-4 py-2.5 lg:px-6">
      <div className="no-scrollbar -my-1 flex min-w-0 flex-1 gap-2 overflow-x-auto py-1 pr-4 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)]">
        {VIBES.map((vibe) => {
          const Icon = ICONS[vibe];
          return (
            <button key={vibe} type="button" className="chip" aria-pressed={active.includes(vibe)} onClick={() => onToggle(vibe)}>
              <Icon size={16} aria-hidden /> {VIBE_LABEL[vibe]}
            </button>
          );
        })}
      </div>
      <button type="button" className={`chip font-semibold ${filterCount ? "!border-ocean text-ocean" : ""}`} onClick={onOpenFilters}>
        <SlidersHorizontal size={16} aria-hidden /> Filter
        {filterCount > 0 && <span className="tabular-nums">({filterCount})</span>}
      </button>
    </nav>
  );
}
