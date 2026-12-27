import { useState, type ReactNode } from "react";
import { CalendarPlus, Car, Clock, ExternalLink, Hourglass, Ticket } from "lucide-react";
import { KIND_LABEL, VIBE_LABEL } from "../../data/labels";
import { useTrip } from "../../context/TripContext";
import {
  formatHours, formatKm, formatMinutes, formatPrice, isOpenAt, nowInJogja,
} from "../../lib/format";
import { googleMapsRoute } from "../../lib/geo";
import type { Recommendation } from "../../types/place";
import { Modal } from "../ui/Modal";
import { Rating } from "../ui/Rating";
import { SaveButton } from "../ui/SaveButton";
import { BentoGallery } from "./BentoGallery";
import { RouteMap } from "./RouteMap";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-6">
      <h3 className="mb-3 text-lg font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function PlanControl({ id }: { id: number }) {
  const { days, dayOf, addToDay, removeFromPlan } = useTrip();
  const current = dayOf(id);
  const [day, setDay] = useState(Math.max(0, current));
  const target = Math.min(day, days.length - 1);
  return (
    <>
      <label className="min-w-0 flex-1 sm:flex-none">
        <span className="sr-only">Pilih hari</span>
        <select
          className="field !px-3 !text-sm font-semibold sm:!w-auto"
          value={target}
          onChange={(e) => {
            const next = Number(e.target.value);
            setDay(next);
            if (current >= 0) addToDay(id, next);
          }}
        >
          {days.map((stops, i) => (
            <option key={i} value={i}>
              Hari {i + 1}{stops.length > 0 && ` (${stops.length} tempat)`}
            </option>
          ))}
        </select>
      </label>
      {current >= 0 ? (
        <button type="button" className="btn btn-quiet shrink-0" onClick={() => removeFromPlan(id)}>
          Hapus dari rencana
        </button>
      ) : (
        <button type="button" className="btn btn-primary shrink-0" onClick={() => addToDay(id, target)}>
          <CalendarPlus size={18} aria-hidden /> Tambah ke Rencana
        </button>
      )}
    </>
  );
}

export function PlaceDetail({ rec, onClose }: { rec: Recommendation; onClose: () => void }) {
  const { place, score, parts } = rec;
  const open = place.hours && isOpenAt(place.hours, nowInJogja());
  const facts = [
    { icon: Clock, label: "Jam buka", value: formatHours(place.hours), note: open === null ? undefined : open ? "Buka sekarang" : "Sedang tutup" },
    { icon: Hourglass, label: "Lama kunjungan", value: `±${formatMinutes(place.visitMinutes)}` },
    { icon: Ticket, label: "Biaya masuk", value: formatPrice(place), note: place.priceMax ? "per orang" : undefined },
    { icon: Car, label: "Dari pusat kota", value: `±${formatKm(place.distanceKm)}`, note: `±${formatMinutes(place.travelMinutes)} berkendara` },
  ];

  return (
    <Modal title={`${KIND_LABEL[place.kind]}, ${place.area}`} hideTitle variant="side" onClose={onClose} footer={<PlanControl id={place.id} />}>
      <div className="px-5 pb-4 pt-5 sm:px-6">
        <BentoGallery place={place} />

        <div className="flex items-start justify-between gap-4 pb-5 pt-5">
          <div>
            <h2 className="font-display text-[34px] font-medium leading-[1.1] tracking-tight">{place.name}</h2>
            <p className="mt-2">
              <Rating value={place.rating} count={place.reviewCount} />
            </p>
          </div>
          <SaveButton place={place} className="shrink-0 border border-line-strong !shadow-none" />
        </div>

        <div className="rounded-2xl bg-terra-tint p-5">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <p className="font-display text-4xl font-semibold tabular-nums text-terra">{score}%</p>
            <h3 className="font-semibold">{score >= 70 ? "Kenapa tempat ini cocok" : "Rincian kecocokan"}</h3>
          </div>
          <ul className="mt-4 space-y-3">
            {parts.map((part) => (
              <li key={part.key} className="grid grid-cols-[7.5rem_1fr] items-center gap-x-4 text-sm">
                <span className="text-ink-muted">{part.label}</span>
                <span>
                  <span className="block font-medium tabular-nums">{part.reason}</span>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-terra/15" role="img" aria-label={`${Math.round(part.value * 100)} dari 100`}>
                    <span className="block h-full rounded-full bg-terra" style={{ width: `${part.value * 100}%` }} />
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {place.vibes.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Vibe">
              {place.vibes.map((v) => (
                <li key={v} className="rounded-full bg-paper px-3 py-1 text-sm font-medium">
                  {VIBE_LABEL[v]}
                </li>
              ))}
            </ul>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 py-6">
          {facts.map(({ icon: Icon, label, value, note }) => (
            <div key={label} className="flex gap-3">
              <Icon size={20} className="mt-0.5 shrink-0 text-ocean" aria-hidden />
              <div>
                <dt className="text-sm text-ink-muted">{label}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
                {note && <dd className="text-sm text-ink-muted">{note}</dd>}
              </div>
            </div>
          ))}
        </dl>

        <Section title="Tentang tempat ini">
          {place.description ? (
            <p className="max-w-[65ch] whitespace-pre-line leading-relaxed">{place.description}</p>
          ) : (
            <p className="max-w-[65ch] text-ink-muted">Belum ada deskripsi untuk tempat ini.</p>
          )}
          {place.origin === "osm" && (
            <p className="mt-2 max-w-[65ch] text-sm text-ink-muted">
              Tempat ini berasal dari OpenStreetMap, peta yang disusun sukarelawan. Pastikan jam buka dan biaya masuk sebelum berangkat.
            </p>
          )}
          {place.origin === "media" && (
            <p className="mt-2 max-w-[65ch] text-sm text-ink-muted">
              Tempat ini berasal dari daftar rekomendasi media, dengan letak dari OpenStreetMap. Pastikan jam buka dan harganya sebelum berangkat.
            </p>
          )}
          {place.highlights.length > 0 && (
            <ul className="mt-4 max-w-[65ch] list-disc space-y-1.5 pl-5 leading-relaxed marker:text-terra">
              {place.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          )}
        </Section>

        {place.facilities.length > 0 && (
          <Section title="Fasilitas">
            <p className="leading-relaxed">{place.facilities.join(", ")}</p>
          </Section>
        )}

        <Section title="Rute dari pusat kota">
          <RouteMap place={place} />
          <p className="mt-3 text-sm text-ink-muted">{place.address}</p>
          <p className="mt-1 text-sm text-ink-muted">Garis di peta menunjukkan arah, bukan jalan yang dilalui.</p>
          <a className="link mt-3 inline-flex items-center gap-1.5 text-sm" href={googleMapsRoute([place])} target="_blank" rel="noreferrer">
            Buka rute di Google Maps <ExternalLink size={14} aria-hidden />
          </a>
        </Section>

        <Section title="Ulasan">
          {!place.reviews.length && <p className="text-ink-muted">Belum ada ulasan.</p>}
          {place.socialIsMock && (
            <p className="mb-4 text-sm text-ink-muted">Rating dan ulasan ini data contoh, bukan dari pengunjung sungguhan.</p>
          )}
          <ul className="space-y-5">
            {place.reviews.map((r) => (
              <li key={r.text}>
                <p className="flex items-center gap-3 text-sm">
                  <span className="font-semibold">{r.traveler}</span>
                  <Rating value={r.rating} />
                </p>
                <p className="mt-1 max-w-[65ch] leading-relaxed">{r.text}</p>
              </li>
            ))}
          </ul>
        </Section>

        {place.source && (
          <p className="border-t border-line pt-4 text-sm text-ink-muted">
            Sumber:{" "}
            <a className="link" href={place.source.url} target="_blank" rel="noreferrer">
              {place.source.title}
            </a>
            {place.origin === "osm" && place.photos.length > 0 && ". Foto dari Wikimedia Commons, klik foto untuk melihat pembuat dan lisensinya."}
          </p>
        )}
      </div>
    </Modal>
  );
}
