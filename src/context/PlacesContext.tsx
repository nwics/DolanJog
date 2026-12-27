import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from "react";
import { mergePlaces } from "../data/places";
import { fetchDataset, fetchOsmPlaces, OSM_ENABLED } from "../services/places";
import { fetchTrending, linkPlaces, type TrendingFeed } from "../services/trending";
import type { Place } from "../types/place";

type Status = "loading" | "ready" | "error";

interface PlacesContextValue {
  places: Place[];
  areas: string[];
  facilities: string[];
  getPlace: (id: number) => Place | undefined;
  /** Dataset utama */
  status: Status;
  /** Tempat tambahan dari OpenStreetMap, menyusul setelah dataset */
  extraStatus: Status;
  /** Tempat yang sedang hits; yang letaknya diketahui juga masuk `places` */
  trending: TrendingFeed | null;
  trendingStatus: Status;
  retry: () => void;
}

const PlacesContext = createContext<PlacesContextValue | null>(null);

function useSource<T>(load: () => Promise<T>, enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<Status>(enabled ? "loading" : "ready");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setStatus("loading");
    load().then(
      (next) => {
        if (!active) return;
        setData(next);
        setStatus("ready");
      },
      () => active && setStatus("error")
    );
    return () => {
      active = false;
    };
  }, [load, enabled, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { data, status, retry };
}

const NONE: Place[] = [];
const unique = (values: string[]) => Array.from(new Set(values)).sort();

export function PlacesProvider({ children }: { children: ReactNode }) {
  const dataset = useSource(fetchDataset);
  const extra = useSource(fetchOsmPlaces, OSM_ENABLED);
  const hits = useSource(fetchTrending);

  const value = useMemo<PlacesContextValue>(() => {
    // Tunggu dataset: tanpa itu duplikat dari OpenStreetMap tidak bisa dikenali.
    const places =
      dataset.status === "loading"
        ? NONE
        : mergePlaces(
            mergePlaces(dataset.data ?? NONE, extra.data ?? NONE),
            (hits.data?.items ?? []).flatMap((i) => i.place ?? [])
          );
    const byId = new Map(places.map((p) => [p.id, p]));
    return {
      places,
      areas: unique(places.map((p) => p.area)),
      facilities: unique(places.flatMap((p) => p.facilities)),
      getPlace: (id) => byId.get(id),
      status: dataset.status,
      extraStatus: extra.status,
      trending: hits.data && { ...hits.data, items: linkPlaces(hits.data.items, places) },
      trendingStatus: hits.status,
      retry: () => {
        if (dataset.status === "error") dataset.retry();
        if (extra.status === "error") extra.retry();
        if (hits.status === "error") hits.retry();
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset.data, dataset.status, extra.data, extra.status, hits.data, hits.status]);

  return <PlacesContext.Provider value={value}>{children}</PlacesContext.Provider>;
}

export function usePlaces() {
  const value = useContext(PlacesContext);
  if (!value) throw new Error("usePlaces harus dipakai di dalam PlacesProvider");
  return value;
}
