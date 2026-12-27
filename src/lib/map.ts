import L from "leaflet";

/**
 * Server umum OpenStreetMap cukup untuk pengembangan dan trafik kecil. Untuk
 * produksi, arahkan REACT_APP_TILE_URL ke penyedia tile dengan kunci sendiri.
 */
const TILE_URL =
  process.env.REACT_APP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  process.env.REACT_APP_TILE_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function createMap(element: HTMLElement, options?: L.MapOptions) {
  const map = L.map(element, { zoomControl: false, zoomSnap: 0.5, ...options });
  L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);
  // Panel bisa berubah ukuran tanpa window ikut berubah.
  const observer = new ResizeObserver(() => map.invalidateSize({ animate: false }));
  observer.observe(element);
  map.on("unload", () => observer.disconnect());
  return map;
}

/** Ikon HTML yang titik jangkarnya tepat di tengah, berapa pun lebar isinya. */
export const pinIcon = (label: string | number, className: string) =>
  L.divIcon({
    className: "pin-anchor",
    iconSize: [0, 0],
    html: `<span class="${className}">${label}</span>`,
  });
