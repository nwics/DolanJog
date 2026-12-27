import type { Place } from "../types/place";
import { formatHours, formatKm, formatMinutes, formatPrice } from "./format";
import { CITY_CENTER, driveMinutes, googleMapsRoute, roadKm, routeKm } from "./geo";

export function daySummary(stops: Place[]) {
  let previous: { lat: number; lng: number } = CITY_CENTER;
  let travel = 0;
  for (const stop of stops) {
    travel += driveMinutes(roadKm(previous, stop));
    previous = stop;
  }
  return {
    km: routeKm(CITY_CENTER, stops),
    travel,
    total: travel + stops.reduce((sum, s) => sum + s.visitMinutes, 0),
  };
}

export function dayDate(startDate: string, index: number) {
  if (!startDate) return "";
  const date = new Date(`${startDate}T00:00`);
  date.setDate(date.getDate() + index);
  return date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
}

export function itineraryText(days: Place[][], startDate: string) {
  const blocks = days.map((stops, i) => {
    const date = dayDate(startDate, i);
    const title = `HARI ${i + 1}${date ? `, ${date}` : ""}`;
    if (!stops.length) return `${title}\nBelum ada rencana`;
    const { km, total } = daySummary(stops);
    return [
      title,
      ...stops.map(
        (s, n) =>
          `${n + 1}. ${s.name} (${s.area})\n   Buka ${formatHours(s.hours)}, masuk ${formatPrice(s)}, kunjungan ±${formatMinutes(s.visitMinutes)}`
      ),
      `Perkiraan ±${formatKm(km)}, total ±${formatMinutes(total)}`,
      `Rute: ${googleMapsRoute(stops)}`,
    ].join("\n");
  });
  return `Rencana perjalanan Yogyakarta\n\n${blocks.join("\n\n")}\n`;
}
