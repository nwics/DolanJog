import { useState } from "react";
import { Link } from "react-router-dom";
import { Map as MapIcon, Search, Sparkles } from "lucide-react";
import { budgetLabel, VIBE_LABEL } from "../../data/labels";
import { useTrip } from "../../context/TripContext";
import type { Preferences } from "../../types/place";
import { Modal } from "../ui/Modal";
import { SegmentPopover } from "../ui/Popover";
import { DestinationInput } from "./DestinationInput";
import { BudgetField, DurationField, MoodField } from "./PreferenceFields";

interface TopBarProps {
  query: string;
  onQuery: (query: string) => void;
  prefs: Preferences;
  onPrefs: (patch: Partial<Preferences>) => void;
  onQuiz: () => void;
  tripOpen: boolean;
  onToggleTrip: () => void;
}

const dateLabel = (iso: string) =>
  new Date(`${iso}T00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

export function TopBar({ query, onQuery, prefs, onPrefs, onQuiz, tripOpen, onToggleTrip }: TopBarProps) {
  const [segment, setSegment] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const { saved, days } = useTrip();
  const planned = days.flat();
  const total = new Set([...saved, ...planned]).size;

  const duration = `${prefs.startDate ? `${dateLabel(prefs.startDate)}, ` : ""}${prefs.days} hari`;
  const mood = prefs.vibes.map((v) => VIBE_LABEL[v]).join(", ") || "Semua";
  const control = (name: string) => ({
    open: segment === name,
    onOpenChange: (open: boolean) => setSegment(open ? name : null),
  });

  return (
    <header className="relative z-20 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-paper px-4 lg:h-[76px] lg:gap-6 lg:px-6">
      <Link to="/" className="font-display text-2xl font-semibold tracking-tight text-ocean" aria-label="DolanJo, beranda">
        DolanJo
      </Link>

      <div role="search" className="mx-auto hidden min-w-0 max-w-3xl flex-1 items-center gap-1 rounded-full border border-line-strong bg-paper p-1.5 shadow-card lg:flex">
        <DestinationInput value={query} onChange={onQuery} />
        <SegmentPopover label="Tanggal" value={duration} {...control("duration")}>
          <DurationField prefs={prefs} onChange={onPrefs} />
        </SegmentPopover>
        <SegmentPopover label="Budget" value={budgetLabel(prefs.budget)} {...control("budget")}>
          <BudgetField prefs={prefs} onChange={onPrefs} />
        </SegmentPopover>
        <SegmentPopover label="Mood" value={mood} align="right" {...control("mood")}>
          <MoodField prefs={prefs} onChange={onPrefs} />
        </SegmentPopover>
      </div>

      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line-strong px-4 text-left shadow-card lg:hidden"
      >
        <Search size={18} className="shrink-0 text-ocean" aria-hidden />
        <span className="truncate text-sm font-semibold">{query || "Cari wisata"}</span>
        <span className="ml-auto shrink-0 text-sm tabular-nums text-ink-muted">{prefs.days} hari</span>
      </button>

      <button type="button" onClick={onQuiz} className="btn btn-quiet hidden !px-4 xl:inline-flex">
        <Sparkles size={17} className="text-terra" aria-hidden /> Kuis selera
      </button>
      <button type="button" onClick={onToggleTrip} aria-pressed={tripOpen} className={`btn !px-4 ${tripOpen ? "btn-primary" : "btn-quiet"}`}>
        <MapIcon size={17} aria-hidden />
        <span className="sr-only sm:not-sr-only">Rencana</span>
        {total > 0 && (
          <span className={`tabular-nums ${tripOpen ? "" : "text-ocean"}`}>
            {total}
            <span className="sr-only"> tempat</span>
          </span>
        )}
      </button>

      {searchOpen && (
        <Modal
          title="Cari wisata"
          onClose={() => setSearchOpen(false)}
          footer={
            <button type="button" className="btn btn-primary w-full" onClick={() => setSearchOpen(false)}>
              Lihat hasil
            </button>
          }
        >
          <div className="space-y-7 p-5">
            <DestinationInput value={query} onChange={onQuery} bordered />
            <DurationField prefs={prefs} onChange={onPrefs} />
            <BudgetField prefs={prefs} onChange={onPrefs} />
            <MoodField prefs={prefs} onChange={onPrefs} />
          </div>
        </Modal>
      )}
    </header>
  );
}
