import { useId, useState } from "react";
import { COMPANION_LABEL } from "../../data/labels";
import type { Companion, Preferences } from "../../types/place";
import { BudgetField, DurationField, MoodField } from "../explore/PreferenceFields";
import { Modal } from "../ui/Modal";

interface Props {
  prefs: Preferences;
  onSubmit: (prefs: Preferences) => void;
  onClose: () => void;
}

const STEPS = 3;

export function PreferenceQuiz({ prefs, onSubmit, onClose }: Props) {
  const [draft, setDraft] = useState(prefs);
  const [step, setStep] = useState(0);
  const id = useId();
  const patch = (change: Partial<Preferences>) => setDraft((d) => ({ ...d, ...change }));
  const last = step === STEPS - 1;

  return (
    <Modal
      title="Kuis selera"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-quiet" disabled={step === 0} onClick={() => setStep(step - 1)}>
            Kembali
          </button>
          <span className="text-sm tabular-nums text-ink-muted" aria-live="polite">
            {step + 1} dari {STEPS}
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => (last ? onSubmit({ ...draft, customized: true }) : setStep(step + 1))}
          >
            {last ? "Lihat rekomendasi" : "Lanjut"}
          </button>
        </>
      }
    >
      <div className="space-y-7 p-5 sm:min-h-[340px] sm:p-6">
        {step === 0 && (
          <>
            <fieldset>
              <legend className="mb-3 font-semibold">Pergi dengan siapa?</legend>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(COMPANION_LABEL) as Companion[]).map((c) => (
                  <button key={c} type="button" className="chip min-h-[52px] justify-center" aria-pressed={draft.companion === c} onClick={() => patch({ companion: draft.companion === c ? null : c })}>
                    {COMPANION_LABEL[c]}
                  </button>
                ))}
              </div>
            </fieldset>
            <DurationField prefs={draft} onChange={patch} />
          </>
        )}
        {step === 1 && <MoodField prefs={draft} onChange={patch} />}
        {step === 2 && (
          <>
            <BudgetField prefs={draft} onChange={patch} />
            <div>
              <label htmlFor={`${id}-note`} className="mb-1.5 block font-semibold">
                Ada yang dicari khusus? <span className="font-normal text-ink-muted">(opsional)</span>
              </label>
              <input id={`${id}-note`} className="field" value={draft.note} maxLength={160} placeholder="Misalnya: matahari terbenam, goa, batik" onChange={(e) => patch({ note: e.target.value })} />
            </div>
            <div>
              <label htmlFor={`${id}-time`} className="mb-1.5 block font-semibold">
                Biasanya mulai jalan jam berapa?
              </label>
              <input id={`${id}-time`} type="time" required className="field" value={draft.startTime} onChange={(e) => patch({ startTime: e.target.value || prefs.startTime })} />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
