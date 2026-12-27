import {
  FerrisWheel, Home, Landmark, Mountain, Palette, UtensilsCrossed, Waves,
} from "lucide-react";
import type { PlaceKind } from "../../types/place";

const ICONS = {
  pantai: Waves,
  alam: Mountain,
  budaya: Landmark,
  museum: Palette,
  rekreasi: FerrisWheel,
  desa: Home,
  kuliner: UtensilsCrossed,
} as const;

export function KindIcon({ kind, size = 20 }: { kind: PlaceKind; size?: number }) {
  const Icon = ICONS[kind];
  return <Icon size={size} strokeWidth={1.75} aria-hidden />;
}

/** Pengganti saat sebuah tempat tidak punya foto yang bisa dimuat. */
export function NoPhoto({ kind, compact }: { kind: PlaceKind; compact?: boolean }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-ocean-tint text-ocean">
      <KindIcon kind={kind} size={compact ? 22 : 32} />
      {!compact && <span className="text-sm font-medium">Foto belum tersedia</span>}
    </div>
  );
}
