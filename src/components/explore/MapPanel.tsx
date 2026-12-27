import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet.markercluster";
import { Minus, Plus } from "lucide-react";
import { formatPrice, formatRating } from "../../lib/format";
import { CITY_CENTER } from "../../lib/geo";
import { createMap, pinIcon } from "../../lib/map";
import type { Place, Recommendation } from "../../types/place";
import { PEEK_HEIGHT, sheetInset, type Snap } from "./BottomSheet";
import { MapPreviewCard } from "./MapPreviewCard";

/** Rekomendasi teratas selalu tampil sebagai pin, tidak pernah masuk klaster. */
const TOP_PINS = 6;
const TOP_Z = 500;

type PinMode = "price" | "rating";

interface MapPanelProps {
  recs: Recommendation[];
  /** Nomor peringkat tiap rekomendasi, sejajar dengan `recs`; pin tidak diklaster */
  ranks?: number[] | null;
  /** Bila terisi, peta menampilkan rute hari ini, bukan hasil pencarian. */
  route: Place[] | null;
  hoveredId: number | null;
  selected: Recommendation | null;
  onSelect: (id: number | null) => void;
  onHover: (id: number | null) => void;
  /** Posisi bottom sheet di ponsel, `null` di desktop. */
  sheet: Snap | null;
}

export function MapPanel({ recs, ranks = null, route, hoveredId, selected, onSelect, onHover, sheet }: MapPanelProps) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map>();
  const clusterRef = useRef<L.MarkerClusterGroup>();
  const markers = useRef(new Map<number, L.Marker>());
  const [mode, setMode] = useState<PinMode>("price");
  const [clusterTick, setClusterTick] = useState(0);

  useEffect(() => {
    const map = createMap(container.current!).setView(CITY_CENTER, 11);
    // Di ponsel sudut bawah tertutup sheet, sedangkan atribusi wajib terlihat.
    if (!window.matchMedia("(min-width: 1024px)").matches)
      map.attributionControl.setPosition("topright");
    const cluster = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 38,
      iconCreateFunction: (c) => pinIcon(c.getChildCount(), "pin-cluster"),
    });
    cluster.addTo(map);
    // Setelah zoom, penanda bisa masuk atau keluar klaster: sorot ulang.
    const refresh = () => setClusterTick((t) => t + 1);
    cluster.on("animationend", refresh);
    map.on("moveend", refresh);
    map.on("click", () => onSelect(null));
    mapRef.current = map;
    clusterRef.current = cluster;
    return () => {
      map.remove();
    };
  }, [onSelect]);

  // Penanda hasil pencarian
  useEffect(() => {
    const cluster = clusterRef.current;
    if (!cluster) return;
    cluster.clearLayers();
    markers.current.clear();
    if (route) return;
    recs.forEach(({ place }, i) => {
      const label = ranks ? `${ranks[i]}` : mode === "price" ? formatPrice(place) : `★ ${formatRating(place.rating)}`;
      const marker = L.marker(place, { icon: pinIcon(label, ranks ? "pin pin-stop" : "pin"), riseOnHover: true });
      marker.on("add", () =>
        marker.getElement()?.setAttribute("aria-label", ranks ? `Peringkat ${label}, ${place.name}` : `${place.name}, ${label}`)
      );
      marker.on("click", () => onSelect(place.id));
      marker.on("mouseover", () => onHover(place.id));
      marker.on("mouseout", () => onHover(null));
      markers.current.set(place.id, marker);
    });
    const all = Array.from(markers.current.values());
    const loose = ranks ? all.length : TOP_PINS;
    const top = L.layerGroup(all.slice(0, loose)).addTo(mapRef.current!);
    top.eachLayer((m) => (m as L.Marker).setZIndexOffset(TOP_Z));
    cluster.addLayers(all.slice(loose));
    setClusterTick((t) => t + 1);
    return () => {
      top.remove();
    };
  }, [recs, ranks, route, mode, onSelect, onHover]);

  // Bingkai peta mengikuti isi daftar, bukan mode label atau urutannya.
  const frameKey = (route ?? recs.map((r) => r.place)).map((p) => p.id).sort().join();
  useEffect(() => {
    const places = route ? [CITY_CENTER, ...route] : recs.map((r) => r.place);
    if (!places.length || selected) return;
    const inset = sheetInset(sheet, container.current?.clientHeight ?? 0);
    mapRef.current?.fitBounds(L.latLngBounds(places.map((p) => [p.lat, p.lng])), {
      paddingTopLeft: [36, 64],
      paddingBottomRight: [36, 32 + inset],
      maxZoom: 14,
      // Leaflet mengabaikan perintah baru selagi animasi zoom berjalan.
      animate: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameKey, Boolean(route), sheet]);

  // Rute harian
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !route) return;
    const layer = L.layerGroup().addTo(map);
    L.polyline([CITY_CENTER, ...route], { color: "#0B5A60", weight: 3, dashArray: "2 8" }).addTo(layer);
    L.marker(CITY_CENTER, { icon: pinIcon("Pusat kota", "pin"), interactive: false, keyboard: false }).addTo(layer);
    route.forEach((place, i) => {
      const marker = L.marker(place, { icon: pinIcon(i + 1, "pin pin-stop") });
      marker.on("add", () =>
        marker.getElement()?.setAttribute("aria-label", `Titik ${i + 1}, ${place.name}`)
      );
      marker.on("click", () => onSelect(place.id));
      marker.addTo(layer);
      markers.current.set(place.id, marker);
    });
    return () => {
      layer.remove();
    };
  }, [route, onSelect]);

  // Sorot pin, atau klaster yang memuatnya
  const activeId = hoveredId ?? selected?.place.id ?? null;
  useEffect(() => {
    if (activeId === null) return;
    const marker = markers.current.get(activeId);
    if (!marker) return;
    const cluster = clusterRef.current;
    const visible = cluster?.hasLayer(marker) ? cluster.getVisibleParent(marker) : marker;
    const element = visible?.getElement();
    if (!visible || !element) return;
    element.classList.add("is-active");
    const restingZ = visible.options.zIndexOffset ?? 0;
    visible.setZIndexOffset(1000);
    return () => {
      element.classList.remove("is-active");
      visible.setZIndexOffset(restingZ);
    };
  }, [activeId, clusterTick]);

  return (
    <section aria-label="Peta destinasi" className="relative isolate h-full overflow-hidden">
      <div ref={container} className="absolute inset-0 z-0" />
      {!route && !ranks && (
        <div className="absolute left-3 top-3 z-10 flex rounded-full border border-line bg-paper p-1 shadow-card" role="group" aria-label="Label pin">
          {(["price", "rating"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className="h-9 rounded-full px-4 text-sm font-semibold text-ink-muted transition-colors hover:text-ink aria-pressed:bg-ocean aria-pressed:text-white"
            >
              {m === "price" ? "Harga" : "Rating"}
            </button>
          ))}
        </div>
      )}
      <div className="absolute right-3 top-3 z-10 hidden flex-col rounded-full border border-line bg-paper shadow-card sm:flex">
        <button type="button" className="icon-btn" aria-label="Perbesar peta" onClick={() => mapRef.current?.zoomIn()}>
          <Plus size={18} aria-hidden />
        </button>
        <button type="button" className="icon-btn" aria-label="Perkecil peta" onClick={() => mapRef.current?.zoomOut()}>
          <Minus size={18} aria-hidden />
        </button>
      </div>
      {selected && (
        <div className="absolute inset-x-3 z-10 mx-auto max-w-sm" style={{ bottom: `calc(${sheet === "half" ? "60%" : `${sheet ? PEEK_HEIGHT : 0}px`} + 24px)` }}>
          <MapPreviewCard rec={selected} onClose={() => onSelect(null)} />
        </div>
      )}
    </section>
  );
}
