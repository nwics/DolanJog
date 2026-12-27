import { useState, type ReactNode } from "react";
import { usePlaces } from "../../context/PlacesContext";
import { EMPTY_FILTERS } from "../../lib/filters";
import type { Filters } from "../../types/place";
import { Modal } from "../ui/Modal";

interface FilterDialogProps {
  filters: Filters;
  countResults: (filters: Filters) => number;
  onApply: (filters: Filters) => void;
  onClose: () => void;
}

const toggle = (list: string[], item: string) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="border-b border-line py-5 last:border-0">
      <h3 className="mb-3 font-semibold">{title}</h3>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function FilterDialog({ filters, countResults, onApply, onClose }: FilterDialogProps) {
  const { areas, facilities } = usePlaces();
  const [draft, setDraft] = useState(filters);
  const patch = (change: Partial<Filters>) => setDraft((d) => ({ ...d, ...change }));
  const count = countResults(draft);

  const choice = (label: string, active: boolean, onClick: () => void) => (
    <button key={label} type="button" className="chip tabular-nums" aria-pressed={active} onClick={onClick}>
      {label}
    </button>
  );

  return (
    <Modal
      title="Filter"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="link min-h-[44px] text-sm" onClick={() => setDraft(EMPTY_FILTERS)}>
            Hapus semua
          </button>
          <button
            type="button"
            className="btn btn-primary tabular-nums"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            {count ? `Tampilkan ${count} tempat` : "Tidak ada hasil"}
          </button>
        </>
      }
    >
      <div className="px-5 sm:px-6">
        <Group title="Biaya masuk">
          {([[null, "Semua"], [0, "Gratis"], [10_000, "Sampai Rp10rb"], [50_000, "Sampai Rp50rb"]] as const).map(([v, label]) =>
            choice(label, draft.maxPrice === v, () => patch({ maxPrice: v }))
          )}
        </Group>
        <Group title="Rating">
          {([[0, "Semua"], [4.3, "4,3 ke atas"], [4.6, "4,6 ke atas"]] as const).map(([v, label]) =>
            choice(label, draft.minRating === v, () => patch({ minRating: v }))
          )}
        </Group>
        <Group title="Jarak dari pusat kota">
          {([[null, "Semua"], [10, "Sampai 10 km"], [30, "Sampai 30 km"], [50, "Sampai 50 km"]] as const).map(([v, label]) =>
            choice(label, draft.maxDistance === v, () => patch({ maxDistance: v }))
          )}
        </Group>
        <Group title="Jam buka">
          {choice("Buka sekarang", draft.openNow, () => patch({ openNow: !draft.openNow }))}
        </Group>
        <Group title="Wilayah">
          {areas.map((a) => choice(a, draft.areas.includes(a), () => patch({ areas: toggle(draft.areas, a) })))}
        </Group>
        <Group title="Fasilitas">
          {facilities.map((f) =>
            choice(f, draft.facilities.includes(f), () => patch({ facilities: toggle(draft.facilities, f) }))
          )}
        </Group>
      </div>
    </Modal>
  );
}
