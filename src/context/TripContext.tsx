import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { useStoredState } from "../hooks/useStoredState";

export const MAX_DAYS = 7;

interface TripState {
  saved: number[];
  days: number[][];
}

interface TripContextValue extends TripState {
  toggleSaved: (id: number) => void;
  /** Memindahkan tempat bila sudah ada di hari lain. */
  addToDay: (id: number, day: number) => void;
  removeFromPlan: (id: number) => void;
  moveStop: (day: number, index: number, delta: -1 | 1) => void;
  setDayOrder: (day: number, order: number[]) => void;
  addDay: () => void;
  removeDay: (day: number) => void;
  ensureDays: (count: number) => void;
  dayOf: (id: number) => number;
}

const TripContext = createContext<TripContextValue | null>(null);

const isIds = (v: unknown): v is number[] =>
  Array.isArray(v) && v.every((n) => typeof n === "number");
const isTrip = (v: unknown) => {
  const t = v as TripState | null;
  return !!t && isIds(t.saved) && Array.isArray(t.days) && t.days.length > 0 && t.days.every(isIds);
};

export function TripProvider({ children }: { children: ReactNode }) {
  const [trip, setTrip] = useStoredState<TripState>(
    "dolanjo:trip",
    { saved: [], days: [[], [], []] },
    isTrip
  );

  const updateDay = useCallback(
    (day: number, change: (ids: number[]) => number[]) =>
      setTrip((t) => ({ ...t, days: t.days.map((ids, i) => (i === day ? change(ids) : ids)) })),
    [setTrip]
  );

  const value = useMemo<TripContextValue>(
    () => ({
      ...trip,
      toggleSaved: (id) =>
        setTrip((t) => ({
          ...t,
          saved: t.saved.includes(id) ? t.saved.filter((s) => s !== id) : [...t.saved, id],
        })),
      addToDay: (id, day) =>
        setTrip((t) => ({
          ...t,
          days: t.days.map((ids, i) => {
            const rest = ids.filter((x) => x !== id);
            return i === day ? [...rest, id] : rest;
          }),
        })),
      removeFromPlan: (id) =>
        setTrip((t) => ({ ...t, days: t.days.map((ids) => ids.filter((x) => x !== id)) })),
      moveStop: (day, index, delta) =>
        updateDay(day, (ids) => {
          const target = index + delta;
          if (target < 0 || target >= ids.length) return ids;
          const next = [...ids];
          [next[index], next[target]] = [next[target], next[index]];
          return next;
        }),
      setDayOrder: (day, order) => updateDay(day, () => order),
      addDay: () =>
        setTrip((t) => (t.days.length < MAX_DAYS ? { ...t, days: [...t.days, []] } : t)),
      removeDay: (day) =>
        setTrip((t) =>
          t.days.length > 1
            ? {
                // Isi hari yang dihapus kembali ke daftar tersimpan, tidak hilang.
                saved: Array.from(new Set([...t.saved, ...t.days[day]])),
                days: t.days.filter((_, i) => i !== day),
              }
            : t
        ),
      ensureDays: (count) =>
        setTrip((t) =>
          t.days.length >= count
            ? t
            : {
                ...t,
                days: [...t.days, ...Array.from({ length: count - t.days.length }, () => [])],
              }
        ),
      dayOf: (id) => trip.days.findIndex((ids) => ids.includes(id)),
    }),
    [trip, setTrip, updateDay]
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const value = useContext(TripContext);
  if (!value) throw new Error("useTrip harus dipakai di dalam TripProvider");
  return value;
}
