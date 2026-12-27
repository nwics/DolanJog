import { useId } from "react";
import { Minus, Plus } from "lucide-react";
import { BUDGET_OPTIONS, VIBES, VIBE_LABEL } from "../../data/labels";
import { MAX_DAYS } from "../../context/TripContext";
import type { Preferences, Vibe } from "../../types/place";

export interface FieldProps {
  prefs: Preferences;
  onChange: (patch: Partial<Preferences>) => void;
}

export function DurationField({ prefs, onChange }: FieldProps) {
  const id = useId();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-semibold">Lama perjalanan</span>
        <div className="flex items-center gap-1">
          <button type="button" className="icon-btn border border-line-strong" aria-label="Kurangi satu hari" disabled={prefs.days <= 1} onClick={() => onChange({ days: prefs.days - 1 })}>
            <Minus size={16} aria-hidden />
          </button>
          <output className="w-16 text-center font-semibold tabular-nums">{prefs.days} hari</output>
          <button type="button" className="icon-btn border border-line-strong" aria-label="Tambah satu hari" disabled={prefs.days >= MAX_DAYS} onClick={() => onChange({ days: prefs.days + 1 })}>
            <Plus size={16} aria-hidden />
          </button>
        </div>
      </div>
      <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
          Tanggal mulai <span className="font-normal text-ink-muted">(opsional)</span>
        </label>
        <input id={id} type="date" className="field" value={prefs.startDate} onChange={(e) => onChange({ startDate: e.target.value })} />
      </div>
    </div>
  );
}

export function BudgetField({ prefs, onChange }: FieldProps) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">Biaya masuk per tempat</legend>
      <div className="space-y-2">
        {BUDGET_OPTIONS.map((option) => (
          <label key={option.label} className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border border-line-strong px-4 has-[:checked]:border-ocean has-[:checked]:bg-ocean-tint">
            <input type="radio" name={name} className="h-4 w-4 accent-ocean" checked={prefs.budget === option.value} onChange={() => onChange({ budget: option.value })} />
            <span>
              <span className="block text-sm font-semibold">{option.label}</span>
              <span className="block text-sm text-ink-muted">{option.hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function MoodField({ prefs, onChange }: FieldProps) {
  const toggle = (vibe: Vibe) =>
    onChange({
      vibes: prefs.vibes.includes(vibe)
        ? prefs.vibes.filter((v) => v !== vibe)
        : [...prefs.vibes, vibe],
    });
  return (
    <fieldset>
      <legend className="font-semibold">Mood perjalanan</legend>
      <p className="mb-3 text-sm text-ink-muted">Memengaruhi urutan rekomendasi, tidak menyembunyikan tempat lain.</p>
      <div className="flex flex-wrap gap-2">
        {VIBES.map((vibe) => (
          <button key={vibe} type="button" className="chip" aria-pressed={prefs.vibes.includes(vibe)} onClick={() => toggle(vibe)}>
            {VIBE_LABEL[vibe]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
