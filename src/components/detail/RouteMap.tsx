import { useEffect, useRef } from "react";
import L from "leaflet";
import { CITY_CENTER } from "../../lib/geo";
import { createMap, pinIcon } from "../../lib/map";
import type { Place } from "../../types/place";

export function RouteMap({ place }: { place: Place }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const map = createMap(container.current!, { scrollWheelZoom: false, dragging: !L.Browser.mobile });
    L.polyline([CITY_CENTER, place], { color: "#0B5A60", weight: 3, dashArray: "2 8" }).addTo(map);
    const fixed = { interactive: false, keyboard: false };
    L.marker(CITY_CENTER, { icon: pinIcon("Pusat kota", "pin"), ...fixed }).addTo(map);
    L.marker(place, { icon: pinIcon("Tujuan", "pin pin-stop !w-auto !px-3"), ...fixed }).addTo(map);
    map.fitBounds(L.latLngBounds([CITY_CENTER, place]), { padding: [56, 40], maxZoom: 15 });
    return () => {
      map.remove();
    };
  }, [place]);
  return (
    <div role="img" aria-label={`Peta dari pusat kota ke ${place.name}`} className="isolate h-56 overflow-hidden rounded-2xl border border-line">
      <div ref={container} className="h-full" />
    </div>
  );
}
