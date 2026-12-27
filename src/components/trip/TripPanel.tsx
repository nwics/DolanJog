import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown, ArrowUp, Car, ChevronDown, Copy, Download, ExternalLink, Heart, Plus, Route, Trash2, X,
} from "lucide-react";
import { usePlaces } from "../../context/PlacesContext";
import { MAX_DAYS, useTrip } from "../../context/TripContext";
import { usePhotos } from "../../hooks/usePhotos";
import { formatKm, formatMinutes, formatPrice } from "../../lib/format";
import { CITY_CENTER, driveMinutes, googleMapsRoute, optimizeRoute, roadKm, routeKm } from "../../lib/geo";
import { dayDate, daySummary, itineraryText } from "../../lib/itinerary";
import type { Place } from "../../types/place";
import { NoPhoto } from "../ui/KindIcon";

function Thumb({ place }: { place: Place }) {
  const { photos, onError } = usePhotos(place);
  return (
    <div className="h-14 w-[72px] shrink-0 overflow-hidden rounded-xl bg-paper-sunk">
      {photos[0] ? (
        <img key={photos[0]} src={photos[0]} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => onError(photos[0])} className="h-full w-full object-cover" />
      ) : (
        <NoPhoto kind={place.kind} compact />
      )}
    </div>
  );
}

interface TripPanelProps {
  startDate: string;
  activeDay: number;
  onActiveDay: (day: number) => void;
  onHover: (id: number | null) => void;
  onClose: () => void;
}

export function TripPanel({ startDate, activeDay, onActiveDay, onHover, onClose }: TripPanelProps) {
  const trip = useTrip();
  const { getPlace } = usePlaces();
  const toPlaces = (ids: number[]) => ids.map(getPlace).filter((p): p is Place => Boolean(p));
  const [message, setMessage] = useState("");
  const days = trip.days.map(toPlaces);
  const unplanned = toPlaces(trip.saved).filter((p) => trip.dayOf(p.id) < 0);
  const empty = days.every((d) => !d.length);

  const optimize = (day: number) => {
    const stops = days[day];
    const next = optimizeRoute(CITY_CENTER, stops);
    const gain = routeKm(CITY_CENTER, stops) - routeKm(CITY_CENTER, next);
    if (gain > 0.05) {
      const order = next.map((p) => p.id);
      // Tempat yang datanya belum termuat tidak boleh ikut hilang dari rencana.
      const pending = trip.days[day].filter((id) => !order.includes(id));
      trip.setDayOrder(day, [...order, ...pending]);
      setMessage(`Rute Hari ${day + 1} jadi ±${formatKm(gain)} lebih pendek.`);
    } else {
      setMessage(`Urutan Hari ${day + 1} sudah yang terpendek.`);
    }
  };

  const text = () => itineraryText(days, startDate);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      setMessage("Rencana disalin.");
    } catch {
      setMessage("Browser menolak akses clipboard. Coba tombol Unduh.");
    }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([text()], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "rencana-yogyakarta.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Rencana diunduh.");
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 lg:px-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-[32px] font-medium leading-tight tracking-tight">Rencana perjalanan</h1>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup rencana">
          <X size={20} aria-hidden />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-quiet !min-h-[40px] !px-4 !text-sm" onClick={copy} disabled={empty}>
          <Copy size={16} aria-hidden /> Salin
        </button>
        <button type="button" className="btn btn-quiet !min-h-[40px] !px-4 !text-sm" onClick={download} disabled={empty}>
          <Download size={16} aria-hidden /> Unduh
        </button>
        <p role="status" className="text-sm font-medium text-ocean">{message}</p>
      </div>

      <div className="mt-5 divide-y divide-line border-y border-line">
        {days.map((stops, day) => {
          const open = day === activeDay;
          const { km, travel, total } = daySummary(stops);
          const date = dayDate(startDate, day);
          return (
            <section key={day} aria-label={`Hari ${day + 1}`}>
              <h2>
                <button type="button" aria-expanded={open} onClick={() => onActiveDay(day)} className="flex min-h-[64px] w-full items-center gap-4 py-3 text-left">
                  <span className="flex-1">
                    <span className="font-semibold">
                      Hari {day + 1}
                      {date && <span className="font-normal text-ink-muted">, {date}</span>}
                    </span>
                    <span className="block text-sm tabular-nums text-ink-muted">
                      {stops.length ? `${stops.length} tempat, ±${formatKm(km)}, ±${formatMinutes(total)} total` : "Belum ada tempat"}
                    </span>
                  </span>
                  <ChevronDown size={18} aria-hidden className={`text-ink-muted transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
              </h2>
              {open && (
                <div className="pb-5">
                  {!stops.length && (
                    <p className="max-w-[52ch] text-sm leading-relaxed text-ink-muted">
                      Buka sebuah destinasi lalu pilih Tambah ke Rencana, atau ambil dari daftar tersimpan di bawah.
                    </p>
                  )}
                  <ol>
                    {stops.map((place, i) => {
                      const leg = roadKm(i ? stops[i - 1] : CITY_CENTER, place);
                      return (
                        <li key={place.id} onMouseEnter={() => onHover(place.id)} onMouseLeave={() => onHover(null)}>
                          <p className="flex items-center gap-2 py-2 pl-2 text-sm tabular-nums text-ink-muted">
                            <Car size={14} aria-hidden />
                            ±{formatKm(leg)}, {formatMinutes(driveMinutes(leg))}
                            {i === 0 && " dari pusat kota"}
                          </p>
                          <div className="flex items-center gap-3">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ocean text-sm font-bold tabular-nums text-white">{i + 1}</span>
                            <Thumb place={place} />
                            <div className="min-w-0 flex-1">
                              <Link to={`/details/${place.id}`} className="line-clamp-2 font-semibold leading-snug hover:underline">{place.name}</Link>
                              <p className="text-sm tabular-nums text-ink-muted">±{formatMinutes(place.visitMinutes)}, {formatPrice(place)}</p>
                            </div>
                            <div className="flex">
                              <button type="button" className="icon-btn !w-8 sm:!w-10" disabled={i === 0} aria-label={`Naikkan ${place.name}`} onClick={() => trip.swapStops(day, place.id, stops[i - 1].id)}>
                                <ArrowUp size={16} aria-hidden />
                              </button>
                              <button type="button" className="icon-btn !w-8 sm:!w-10" disabled={i === stops.length - 1} aria-label={`Turunkan ${place.name}`} onClick={() => trip.swapStops(day, place.id, stops[i + 1].id)}>
                                <ArrowDown size={16} aria-hidden />
                              </button>
                              <button type="button" className="icon-btn !w-8 sm:!w-10" aria-label={`Hapus ${place.name} dari Hari ${day + 1}`} onClick={() => trip.removeFromPlan(place.id)}>
                                <X size={16} aria-hidden />
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                  {total > 600 && (
                    <p className="mt-4 rounded-xl bg-terra-tint px-4 py-3 text-sm">
                      Hari ini padat: ±{formatMinutes(total)}, {formatMinutes(travel)} di antaranya di jalan. Pertimbangkan memindahkan satu tempat.
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                    {stops.length > 1 && (
                      <button type="button" className="btn btn-primary !min-h-[40px] !px-4 !text-sm" onClick={() => optimize(day)}>
                        <Route size={16} aria-hidden /> Optimalkan rute
                      </button>
                    )}
                    {stops.length > 0 && (
                      <a className="link inline-flex min-h-[40px] items-center gap-1.5 text-sm" href={googleMapsRoute(stops)} target="_blank" rel="noreferrer">
                        Google Maps <ExternalLink size={14} aria-hidden />
                      </a>
                    )}
                    {days.length > 1 && (
                      <button
                        type="button"
                        className="ml-auto inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
                        onClick={() => {
                          trip.removeDay(day);
                          onActiveDay(Math.max(0, day - 1));
                          setMessage(stops.length ? `Hari ${day + 1} dihapus. Isinya ada di Tersimpan.` : `Hari ${day + 1} dihapus.`);
                        }}
                      >
                        <Trash2 size={15} aria-hidden /> Hapus hari
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
      {days.length < MAX_DAYS && (
        <button
          type="button"
          className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-ocean"
          onClick={() => {
            trip.addDay();
            onActiveDay(days.length);
          }}
        >
          <Plus size={16} aria-hidden /> Tambah hari
        </button>
      )}

      <section className="mt-6" aria-labelledby="saved-title">
        <h2 id="saved-title" className="text-lg font-semibold">Tersimpan, belum dijadwalkan</h2>
        {!unplanned.length && (
          <p className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
            <Heart size={14} aria-hidden /> Tempat yang kamu simpan muncul di sini.
          </p>
        )}
        <ul className="mt-3 space-y-3">
          {unplanned.map((place) => (
            <li key={place.id} className="flex items-center gap-3">
              <Thumb place={place} />
              <div className="min-w-0 flex-1">
                <Link to={`/details/${place.id}`} className="line-clamp-2 font-semibold leading-snug hover:underline">{place.name}</Link>
                <p className="text-sm tabular-nums text-ink-muted">{place.area}, ±{formatKm(place.distanceKm)}</p>
              </div>
              <button type="button" className="btn btn-quiet !min-h-[40px] !px-4 !text-sm" onClick={() => trip.addToDay(place.id, activeDay)} aria-label={`Tambah ${place.name} ke Hari ${activeDay + 1}`}>
                <Plus size={15} aria-hidden /> Hari {activeDay + 1}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
