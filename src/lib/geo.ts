export interface LatLng {
  lat: number;
  lng: number;
}

/** Titik Nol Kilometer Yogyakarta */
export const CITY_CENTER: LatLng = { lat: -7.8014, lng: 110.3647 };

/** Jalan hampir selalu lebih panjang dari garis lurus. */
const ROAD_FACTOR = 1.3;

/** Perkiraan jarak jalan dalam km, dari garis lurus dikali faktor jalan. */
export function roadKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h)) * ROAD_FACTOR;
}

/** Perkiraan waktu tempuh: 20 km/jam di dalam kota, 35 km/jam selebihnya. */
export function driveMinutes(km: number): number {
  const city = Math.min(km, 6);
  return Math.max(1, Math.round((city / 20 + (km - city) / 35) * 60));
}

/** Panjang rute terbuka yang dimulai dari `start`. */
export function routeKm(start: LatLng, stops: LatLng[]): number {
  let previous = start;
  let total = 0;
  for (const stop of stops) {
    total += roadKm(previous, stop);
    previous = stop;
  }
  return total;
}

/** Urutan kunjungan yang lebih pendek: tetangga terdekat lalu perbaikan 2-opt. */
export function optimizeRoute<T extends LatLng>(start: LatLng, stops: T[]): T[] {
  const remaining = [...stops];
  let route: T[] = [];
  let current: LatLng = start;
  while (remaining.length) {
    let best = 0;
    for (let i = 1; i < remaining.length; i++) {
      if (roadKm(current, remaining[i]) < roadKm(current, remaining[best])) best = i;
    }
    const [next] = remaining.splice(best, 1);
    route.push(next);
    current = next;
  }

  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < route.length - 1; i++) {
      for (let j = i + 1; j < route.length; j++) {
        const candidate = [
          ...route.slice(0, i),
          ...route.slice(i, j + 1).reverse(),
          ...route.slice(j + 1),
        ];
        if (routeKm(start, candidate) < routeKm(start, route) - 1e-6) {
          route = candidate;
          improved = true;
        }
      }
    }
  }
  // Jangan pernah mengembalikan rute yang lebih panjang dari urutan semula.
  return routeKm(start, route) < routeKm(start, stops) - 1e-6 ? route : stops;
}

export function googleMapsRoute(stops: LatLng[], origin: LatLng = CITY_CENTER) {
  const points = [origin, ...stops].map((p) => `${p.lat},${p.lng}`);
  return `https://www.google.com/maps/dir/${points.join("/")}`;
}
