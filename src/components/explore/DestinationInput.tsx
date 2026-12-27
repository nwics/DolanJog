import { useId, useMemo, useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import { usePlaces } from "../../context/PlacesContext";

interface Props {
  value: string;
  onChange: (value: string) => void;
  bordered?: boolean;
}

/** Combobox: ketik untuk menyaring, panah untuk memilih saran. */
export function DestinationInput({ value, onChange, bordered }: Props) {
  const id = useId();
  const { areas, places } = usePlaces();
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(-1);

  const options = useMemo(() => {
    const term = value.trim().toLowerCase();
    if (!term) return areas.map((name) => ({ name, hint: "Wilayah" }));
    return [
      ...areas.map((name) => ({ name, hint: "Wilayah" })),
      ...places.map((p) => ({ name: p.name, hint: p.area })),
    ]
      .filter((o) => o.name.toLowerCase().includes(term) && o.name.toLowerCase() !== term)
      .slice(0, 6);
  }, [value, areas, places]);

  const pick = (name: string) => {
    onChange(name);
    setOpen(false);
    setCursor(-1);
  };
  const expanded = open && options.length > 0;

  return (
    <div className="relative min-w-0 flex-[1.5]">
      <div className={`flex items-center gap-2.5 ${bordered ? "field !pr-1" : "rounded-full py-1.5 pl-4 pr-1 focus-within:bg-paper-sunk hover:bg-paper-sunk"}`}>
        <Search size={18} className="shrink-0 text-ocean" aria-hidden />
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className={bordered ? "sr-only" : "block text-xs text-ink-muted"}>
            Destinasi
          </label>
          <input
            id={id}
            role="combobox"
            aria-expanded={expanded}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={cursor >= 0 ? `${id}-${cursor}` : undefined}
            autoComplete="off"
            placeholder="Kota atau nama tempat"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setOpen(true);
              setCursor(-1);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setOpen(false)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setOpen(true);
                const step = e.key === "ArrowDown" ? 1 : -1;
                setCursor((c) => (c + step + options.length + (c < 0 && step < 0 ? 1 : 0)) % Math.max(1, options.length));
              } else if (e.key === "Enter") {
                if (expanded && options[cursor]) pick(options[cursor].name);
                else setOpen(false);
              } else if (e.key === "Escape" && expanded) {
                e.preventDefault();
                e.stopPropagation();
                setOpen(false);
              }
            }}
            className={`block w-full bg-transparent font-semibold outline-none placeholder:font-normal placeholder:text-ink-muted ${bordered ? "text-base" : "text-sm"}`}
          />
        </div>
        {value && (
          <button type="button" className="icon-btn !h-8 !w-8" aria-label="Hapus pencarian" onClick={() => pick("")}>
            <X size={16} aria-hidden />
          </button>
        )}
      </div>
      {expanded && (
        <ul id={`${id}-list`} role="listbox" aria-label="Saran destinasi" className="absolute left-0 top-full z-30 mt-3 w-full min-w-[300px] rounded-2xl border border-line bg-paper p-2 shadow-float">
          {options.map((option, i) => (
            <li
              key={`${option.name}-${i}`}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === cursor}
              onPointerDown={(e) => {
                e.preventDefault();
                pick(option.name);
              }}
              onPointerEnter={() => setCursor(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${i === cursor ? "bg-paper-sunk" : ""}`}
            >
              <MapPin size={16} className="shrink-0 text-ink-muted" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{option.name}</span>
              <span className="text-sm text-ink-muted">{option.hint}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
