import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PlaceDetail } from "../components/detail/PlaceDetail";
import { BottomSheet, type Snap } from "../components/explore/BottomSheet";
import { EventList } from "../components/explore/EventList";
import { FilterDialog } from "../components/explore/FilterDialog";
import { MapPanel } from "../components/explore/MapPanel";
import { PopularList } from "../components/explore/PopularList";
import { CardSkeleton, PlaceCard } from "../components/explore/PlaceCard";
import { RecommendationBanner } from "../components/explore/RecommendationBanner";
import { TopBar } from "../components/explore/TopBar";
import { matchesFilter, TrendingList, type TrendingFilter } from "../components/explore/TrendingList";
import { VibeRail } from "../components/explore/VibeRail";
import { PreferenceQuiz } from "../components/quiz/PreferenceQuiz";
import { TripPanel } from "../components/trip/TripPanel";
import { usePlaces } from "../context/PlacesContext";
import { useTrip } from "../context/TripContext";
import { useAsync } from "../hooks/useAsync";
import { useIsDesktop } from "../hooks/useMediaQuery";
import { useRecommendations } from "../hooks/useRecommendations";
import { useStoredState } from "../hooks/useStoredState";
import { countFilters, EMPTY_FILTERS, selectRecommendations } from "../lib/filters";
import { fetchPopular } from "../services/popularity";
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

type Tab = "forYou" | "popular" | "trending" | "events";
const TAB_LABEL: Record<Tab, string> = {
  forYou: "Untukmu",
  popular: "Top 10",
  trending: "Lagi hits",
  events: "Event",
};

const PAGE_SIZE = 24;
const HITS_PAGE = 10;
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
  const { places, getPlace, status, extraStatus, trending, trendingStatus, retry } = usePlaces();

  const [prefs, setPrefs] = useStoredState("dolanjo:prefs", DEFAULT_PREFS, isPrefs);
  const [tab, setTab] = useState<Tab>("forYou");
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
  // Baru dihitung saat tabnya dibuka, setelah semua sumber tempat selesai dimuat.
  const placesSettled = status !== "loading" && extraStatus !== "loading" && places.length > 0;
  const loadPopular = useMemo(
    () => (tab === "popular" && placesSettled ? () => fetchPopular(places) : null),
    [tab, placesSettled, places]
  );
  const popular = useAsync(loadPopular);
  const popularRecs = useMemo(
    () =>
      (popular.data?.items ?? []).map(
        ({ place }) => items.find((r) => r.place.id === place.id) ?? scorePlace(place, prefs)
      ),
    [popular.data, items, prefs]
  );

  const [hitsFilter, setHitsFilter] = useState<TrendingFilter>("all");
  const [hitsVisible, setHitsVisible] = useState(HITS_PAGE);
  // Tunggu dataset, supaya nama yang sudah dikenal langsung mengarah ke tempatnya.
  const hits = useMemo(
    () => (trending && status !== "loading" ? trending.items.filter((i) => matchesFilter(i, hitsFilter)) : null),
    [trending, status, hitsFilter]
  );
  const ranked = useMemo(() => {
    if (tripOpen) return null;
    if (tab === "popular") return { recs: popularRecs, ranks: popularRecs.map((_, i) => i + 1) };
    if (tab !== "trending") return null;
    // Tempat tanpa letak dilewati di peta, tetapi nomornya tetap sama dengan daftar.
    const located = (hits ?? []).slice(0, hitsVisible).flatMap(({ place }, i) =>
      place ? [{ rec: items.find((r) => r.place.id === place.id) ?? scorePlace(place, prefs), rank: i + 1 }] : []
    );
    return { recs: located.map((l) => l.rec), ranks: located.map((l) => l.rank) };
  }, [tripOpen, tab, popularRecs, hits, hitsVisible, items, prefs]);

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
    if (selectedId === null) return;
    if (tab === "forYou" && selectedIndex >= visible) {
      setVisible(selectedIndex + 1);
      return;
    }
    document.getElementById(`place-${selectedId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, visible]);

  const openTab = (next: Tab) => {
    setTab(next);
    setSelectedId(null);
    setHoveredId(null);
  };
  const search = (next: string) => {
    setQuery(next);
    setTripOpen(false);
    setTab("forYou");
  };
  const updatePrefs = (patch: Partial<Preferences>) => {
    setPrefs((p) => ({ ...p, ...patch, customized: true }));
    if (patch.days) ensureDays(patch.days);
    // Budget dan mood mengubah daftar, jadi tampilkan daftarnya.
    if ("budget" in patch || "vibes" in patch) {
      setTripOpen(false);
      setTab("forYou");
    }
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

  const tabs = (
    <div role="group" aria-label="Jenis daftar" className="sticky top-0 z-20 flex gap-6 border-b border-line bg-paper px-4 lg:px-6">
      {(Object.keys(TAB_LABEL) as Tab[]).map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={tab === key}
          onClick={() => openTab(key)}
          className="-mb-px h-12 border-b-2 border-transparent font-semibold text-ink-muted transition-colors hover:text-ink aria-pressed:border-ocean aria-pressed:text-ink"
        >
          {TAB_LABEL[key]}
        </button>
      ))}
    </div>
  );
  const browse = (
    <>
      {tabs}
      {tab === "forYou" ? (
        list
      ) : (
        <div className="px-4 pb-10 pt-5 lg:px-6">
          {tab === "popular" ? (
            <PopularList
              items={popular.data?.items ?? null}
              savedAt={popular.data?.savedAt}
              failed={popular.failed || (status === "error" && !places.length)}
              activeId={hoveredId ?? selectedId}
              onRetry={places.length ? popular.retry : retry}
              onHover={setHoveredId}
            />
          ) : tab === "trending" ? (
            <TrendingList
              items={hits}
              visible={hitsVisible}
              updatedAt={trending?.updatedAt}
              failed={trendingStatus === "error"}
              filter={hitsFilter}
              activeId={hoveredId ?? selectedId}
              onFilter={(next) => {
                setHitsFilter(next);
                setHitsVisible(HITS_PAGE);
                setSelectedId(null);
              }}
              onMore={() => setHitsVisible(hitsVisible + HITS_PAGE)}
              onRetry={retry}
              onHover={setHoveredId}
            />
          ) : (
            <EventList startDate={prefs.startDate} days={prefs.days} />
          )}
        </div>
      )}
    </>
  );

  const panel = tripOpen ? (
    <TripPanel startDate={prefs.startDate} activeDay={day} onActiveDay={setActiveDay} onHover={setHoveredId} onClose={toggleTrip} />
  ) : (
    browse
  );
  const panelKey = tripOpen ? "trip" : tab;
  const map = (
    <MapPanel recs={ranked ? ranked.recs : loading ? NO_RECS : results} ranks={ranked?.ranks} route={route} hoveredId={hoveredId} selected={selected} onSelect={selectFromMap} onHover={setHoveredId} sheet={isDesktop ? null : snap} />
  );

  return (
    <div className="flex h-[100dvh] flex-col">
      <TopBar query={query} onQuery={search} prefs={prefs} onPrefs={updatePrefs} onQuiz={openQuiz} tripOpen={tripOpen} onToggleTrip={toggleTrip} />
      {!tripOpen && (
        <VibeRail
          active={vibes}
          onToggle={(v) => {
            setTab("forYou");
            setVibes((all) => (all.includes(v) ? all.filter((x) => x !== v) : [...all, v]));
          }}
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
          <BottomSheet contentKey={panelKey} snap={snap} onSnap={setSnap} title={tripOpen ? `Hari ${day + 1}` : tab === "forYou" ? countLabel : TAB_LABEL[tab]}>
            {panel}
          </BottomSheet>
        </main>
      )}

      {filtersOpen && (
        <FilterDialog filters={filters} countResults={countResults} onApply={(next) => {
            setFilters(next);
            setTab("forYou");
          }} onClose={() => setFiltersOpen(false)} />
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
