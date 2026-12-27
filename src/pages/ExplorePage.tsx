import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PlaceDetail } from "../components/detail/PlaceDetail";
import { BottomSheet, type Snap } from "../components/explore/BottomSheet";
import { FilterDialog } from "../components/explore/FilterDialog";
import { MapPanel } from "../components/explore/MapPanel";
import { CardSkeleton, PlaceCard } from "../components/explore/PlaceCard";
import { RecommendationBanner } from "../components/explore/RecommendationBanner";
import { TopBar } from "../components/explore/TopBar";
import { VibeRail } from "../components/explore/VibeRail";
import { PreferenceQuiz } from "../components/quiz/PreferenceQuiz";
import { TripPanel } from "../components/trip/TripPanel";
import { usePlaces } from "../context/PlacesContext";
import { useTrip } from "../context/TripContext";
import { useIsDesktop } from "../hooks/useMediaQuery";
import { useRecommendations } from "../hooks/useRecommendations";
import { useStoredState } from "../hooks/useStoredState";
import { countFilters, EMPTY_FILTERS, selectRecommendations } from "../lib/filters";
import { scorePlace } from "../lib/scoring";
import type { Filters, Place, Preferences, Recommendation, SortKey, Vibe } from "../types/place";

const DEFAULT_PREFS: Preferences = {
  days: 3,
  startDate: "",
  budget: 50_000,
  vibes: ["alam", "kuliner"],
  companion: null,
  startTime: "09:00",
  note: "",
  customized: false,
};
const isPrefs = (v: unknown) => {
  const p = v as Preferences | null;
  return !!p && typeof p.days === "number" && Array.isArray(p.vibes) && typeof p.note === "string" && typeof p.startTime === "string" && typeof p.startDate === "string";
};

const PAGE_SIZE = 24;
const NO_RECS: Recommendation[] = [];
const SORT_LABEL: Record<SortKey, string> = {
  match: "Paling cocok",
  rating: "Rating tertinggi",
  distance: "Terdekat",
  price: "Termurah",
};

export default function ExplorePage() {
  const navigate = useNavigate();
  const { id: detailId } = useParams();
  const [params, setParams] = useSearchParams();
  const isDesktop = useIsDesktop();
  const { days, ensureDays } = useTrip();
  const { getPlace, status, extraStatus, retry } = usePlaces();

  const [prefs, setPrefs] = useStoredState("dolanjo:prefs", DEFAULT_PREFS, isPrefs);
  const [query, setQuery] = useState("");
  const [vibes, setVibes] = useState<Vibe[]>([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>("match");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [tripOpen, setTripOpen] = useState(false);
  const [activeDay, setActiveDay] = useState(0);
  const [snap, setSnap] = useState<Snap>("half");
  const listTop = useRef<HTMLDivElement>(null);

  const { items, source, loading } = useRecommendations(prefs);
  const quizOpen = params.has("quiz");

  const results = useMemo(
    () => selectRecommendations(items, { query, vibes, filters, sort }),
    [items, query, vibes, filters, sort]
  );
  const countResults = (draft: Filters) =>
    selectRecommendations(items, { query, vibes, filters: draft, sort }).length;

  const day = Math.min(activeDay, days.length - 1);
  const route = useMemo(() => (tripOpen ? days[day].map(getPlace).filter((p): p is Place => Boolean(p)) : null),
    [tripOpen, days, day, getPlace]);

  const findRec = (id: number) => {
    const known = items.find((r) => r.place.id === id);
    if (known) return known;
    const place = getPlace(id);
    return place ? scorePlace(place, prefs) : null;
  };
  const selected = selectedId === null ? null : findRec(selectedId);
  const detail = detailId ? findRec(Number(detailId)) : null;

  // Hasil berubah: mulai lagi dari atas.
  useEffect(() => {
    setVisible(PAGE_SIZE);
    setSelectedId(null);
    listTop.current?.scrollIntoView({ block: "start" });
  }, [query, vibes, filters, sort, prefs]);

  const selectFromMap = useCallback((id: number | null) => {
    setSelectedId(id);
    if (id !== null) setSnap("peek");
  }, []);

  // Pin dipilih: pastikan kartunya sudah dirender, lalu gulir ke sana.
  const selectedIndex = results.findIndex((r) => r.place.id === selectedId);
  useEffect(() => {
    if (selectedId === null || selectedIndex < 0) return;
    if (selectedIndex >= visible) {
      setVisible(selectedIndex + 1);
      return;
    }
    document.getElementById(`place-${selectedId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, visible]);

  const search = (next: string) => {
    setQuery(next);
    setTripOpen(false);
  };
  const updatePrefs = (patch: Partial<Preferences>) => {
    setPrefs((p) => ({ ...p, ...patch, customized: true }));
    if (patch.days) ensureDays(patch.days);
    // Budget dan mood mengubah daftar, jadi tampilkan daftarnya.
    if ("budget" in patch || "vibes" in patch) setTripOpen(false);
  };
  const openQuiz = () => setParams({ quiz: "1" });
  const closeQuiz = () => setParams({}, { replace: true });
  const resetAll = () => {
    setQuery("");
    setVibes([]);
    setFilters(EMPTY_FILTERS);
  };
  const toggleTrip = () => {
    setTripOpen(!tripOpen);
    setSelectedId(null);
    if (snap === "peek") setSnap("half");
  };

  const countLabel = loading ? "Memuat rekomendasi" : `${results.length} tempat`;

  const list = (
    <div ref={listTop} className="px-4 pb-10 pt-4 lg:px-6 lg:pt-5">
      <RecommendationBanner prefs={prefs} source={source} onEdit={openQuiz} />
      <div className="mb-4 mt-4 flex items-center justify-between gap-4 lg:mt-5">
        <h1 className="sr-only text-lg lg:not-sr-only font-semibold tabular-nums" aria-live="polite">
          {countLabel}
          {!loading && <span className="font-normal text-ink-muted"> di Yogyakarta dan sekitarnya</span>}
        </h1>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-ink-muted">Urutkan</span>
          <select aria-label="Urutkan" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="h-10 rounded-full border border-line-strong bg-paper px-3 font-semibold">
            {(Object.keys(SORT_LABEL) as SortKey[]).map((key) => (
              <option key={key} value={key}>{SORT_LABEL[key]}</option>
            ))}
          </select>
        </label>
      </div>

      {!loading && status !== "error" && extraStatus !== "ready" && (
        <p role="status" className="-mt-1 mb-4 text-sm text-ink-muted">
          {extraStatus === "loading" ? (
            "Mencari tempat lain dari OpenStreetMap…"
          ) : (
            <>
              Tempat tambahan dari OpenStreetMap gagal dimuat.{" "}
              <button type="button" className="link" onClick={retry}>Coba lagi</button>
            </>
          )}
        </p>
      )}
      {status === "error" && (
        <div role="alert" className="mb-6 rounded-2xl border border-line-strong p-5">
          <p className="font-semibold">Data tempat wisata utama gagal dimuat</p>
          <p className="mt-1 text-sm text-ink-muted">Periksa koneksi internetmu, lalu coba lagi.</p>
          <button type="button" className="btn btn-quiet mt-3" onClick={retry}>Coba lagi</button>
        </div>
      )}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,232px),1fr))] gap-x-5 gap-y-8" aria-busy={loading}>
        {loading
          ? Array.from({ length: 9 }, (_, i) => <CardSkeleton key={i} />)
          : results.slice(0, visible).map((rec) => (
              <PlaceCard key={rec.place.id} rec={rec} active={rec.place.id === selectedId || rec.place.id === hoveredId} onHover={setHoveredId} />
            ))}
      </div>

      {!loading && items.length > 0 && !results.length && (
        <div className="py-12 text-center">
          <h2 className="font-display text-2xl font-medium">Belum ada yang cocok</h2>
          <p className="mx-auto mt-2 max-w-[44ch] text-ink-muted">Kombinasi pencarian dan filter ini terlalu sempit. Coba lepas salah satunya.</p>
          <button type="button" className="btn btn-primary mt-5" onClick={resetAll}>Hapus pencarian dan filter</button>
        </div>
      )}
      {!loading && results.length > visible && (
        <div className="mt-10 text-center">
          <button type="button" className="btn btn-quiet tabular-nums" onClick={() => setVisible(visible + PAGE_SIZE)}>
            Tampilkan lagi ({results.length - visible} tersisa)
          </button>
        </div>
      )}
      {!loading && results.length > 0 && (
        <p className="mt-8 text-sm text-ink-muted">
          Jarak dan waktu tempuh adalah perkiraan dari Titik Nol Kilometer.
          {results.some((r) => r.place.socialIsMock) && " Rating dan ulasan masih data contoh."}
          {results.some((r) => r.place.origin === "osm") && " Sebagian tempat berasal dari kontributor OpenStreetMap."}
        </p>
      )}
    </div>
  );

  const panel = tripOpen ? (
    <TripPanel startDate={prefs.startDate} activeDay={day} onActiveDay={setActiveDay} onHover={setHoveredId} onClose={toggleTrip} />
  ) : (
    list
  );
  const panelKey = tripOpen ? "trip" : "list";
  const map = (
    <MapPanel recs={loading ? NO_RECS : results} route={route} hoveredId={hoveredId} selected={selected} onSelect={selectFromMap} onHover={setHoveredId} sheet={isDesktop ? null : snap} />
  );

  return (
    <div className="flex h-[100dvh] flex-col">
      <TopBar query={query} onQuery={search} prefs={prefs} onPrefs={updatePrefs} onQuiz={openQuiz} tripOpen={tripOpen} onToggleTrip={toggleTrip} />
      {!tripOpen && (
        <VibeRail
          active={vibes}
          onToggle={(v) => setVibes((all) => (all.includes(v) ? all.filter((x) => x !== v) : [...all, v]))}
          filterCount={countFilters(filters)}
          onOpenFilters={() => setFiltersOpen(true)}
        />
      )}
      {isDesktop ? (
        <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,60fr)_minmax(0,40fr)]">
          <div key={panelKey} className="overflow-y-auto">{panel}</div>
          {map}
        </main>
      ) : (
        <main className="relative min-h-0 flex-1">
          {map}
          <BottomSheet contentKey={panelKey} snap={snap} onSnap={setSnap} title={tripOpen ? `Hari ${day + 1}` : countLabel}>
            {panel}
          </BottomSheet>
        </main>
      )}

      {filtersOpen && (
        <FilterDialog filters={filters} countResults={countResults} onApply={setFilters} onClose={() => setFiltersOpen(false)} />
      )}
      {quizOpen && (
        <PreferenceQuiz
          prefs={prefs}
          onClose={closeQuiz}
          onSubmit={(next) => {
            updatePrefs(next);
            setSort("match");
            closeQuiz();
          }}
        />
      )}
      {detail && <PlaceDetail key={detail.place.id} rec={detail} onClose={() => navigate("/")} />}
    </div>
  );
}
