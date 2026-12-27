import { CalendarDays, ExternalLink } from "lucide-react";
import { useAsync } from "../../hooks/useAsync";
import { EVENTS_PAGE, fetchEvents, type TourismEvent } from "../../services/events";
import { LoadError } from "../ui/LoadError";

const day = (iso: string) => new Date(`${iso}T00:00`);

export function formatEventRange({ start, end }: Pick<TourismEvent, "start" | "end">) {
  const full = day(end).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  if (start === end) return full;
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const from = day(start).toLocaleDateString("id-ID", {
    day: "numeric",
    month: sameMonth ? undefined : "long",
    year: sameYear ? undefined : "numeric",
  });
  return `${from}–${full}`;
}

function timing(event: TourismEvent, today: string) {
  if (event.start <= today) return "Sedang berlangsung";
  const days = Math.round((day(event.start).getTime() - day(today).getTime()) / 86_400_000);
  return days === 1 ? "Mulai besok" : `${days} hari lagi`;
}

/** Hari terakhir perjalanan, dalam YYYY-MM-DD. */
function tripEnd(startDate: string, days: number) {
  const date = new Date(`${startDate}T00:00Z`);
  date.setUTCDate(date.getUTCDate() + days - 1);
  return date.toISOString().slice(0, 10);
}

export function EventList({ startDate, days }: { startDate: string; days: number }) {
  const { data, failed, retry } = useAsync(fetchEvents);
  const during = (e: TourismEvent) =>
    Boolean(startDate) && e.start <= tripEnd(startDate, days) && e.end >= startDate;

  return (
    <div>
      <h1 className="font-display text-[28px] font-medium leading-tight tracking-tight">Event di Yogyakarta</h1>
      <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-ink-muted">
        Langsung dari Visiting Jogja, situs resmi Dinas Pariwisata DIY. Pastikan lagi jadwalnya sebelum berangkat.
      </p>

      {failed && !data && (
        <div className="mt-5">
          <LoadError message="Daftar event gagal dimuat." onRetry={retry} />
        </div>
      )}
      {!failed && !data && (
        <div role="status" className="mt-5 space-y-5">
          <span className="sr-only">Memuat event</span>
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-4">
              <div className="skeleton h-40 w-32 !rounded-xl" />
              <div className="flex-1 space-y-3 pt-1">
                <div className="skeleton h-4 w-1/3" />
                <div className="skeleton h-6 w-2/3" />
                <div className="skeleton h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {data && (
        <>
          {data.events.length ? (
            <ul className="mt-3 divide-y divide-line">
              {data.events.map((event) => (
                <li key={event.id} className="relative flex gap-4 py-4">
                  <div className="flex h-36 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ocean-tint text-ocean sm:h-40 sm:w-32">
                    {event.image ? (
                      <img src={event.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <CalendarDays size={28} aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap gap-x-3 text-sm">
                      <span className="font-semibold text-terra">{timing(event, data.today)}</span>
                      {during(event) && <span className="font-semibold text-ocean">Saat perjalananmu</span>}
                    </p>
                    <h2 className="mt-0.5 font-display text-xl font-medium leading-snug">
                      <a href={event.url} target="_blank" rel="noreferrer" className="after:absolute after:inset-0 hover:underline hover:decoration-1 hover:underline-offset-4">
                        {event.title}
                        <span className="sr-only"> (buka di tab baru)</span>
                      </a>
                    </h2>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums">{formatEventRange(event)}</p>
                    <p className="mt-1.5 line-clamp-3 max-w-[60ch] text-sm leading-relaxed text-ink-muted">{event.summary}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-ink-muted">Belum ada event mendatang yang diumumkan satu per satu.</p>
          )}

          {data.calendar && (
            <section className="mt-6 border-t border-line pt-6" aria-labelledby="calendar-title">
              <h2 id="calendar-title" className="text-lg font-semibold">Poster agenda bulan ini</h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                Daftar lengkapnya hanya tersedia sebagai gambar. Klik poster untuk memperbesar.
              </p>
              <ul className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 lg:-mx-6 lg:px-6">
                {data.calendar.posters.map((poster, i) => (
                  <li key={poster.full} className="shrink-0 snap-start scroll-ml-4">
                    <a href={poster.full} target="_blank" rel="noreferrer" aria-label={`${data.calendar!.title}, poster ${i + 1} (buka di tab baru)`} className="block overflow-hidden rounded-xl border border-line">
                      <img src={poster.thumb} alt="" loading="lazy" className="h-72 w-[230px] bg-paper-sunk object-cover" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
            <a className="link inline-flex items-center gap-1.5" href={EVENTS_PAGE} target="_blank" rel="noreferrer">
              Semua event di Visiting Jogja <ExternalLink size={14} aria-hidden />
            </a>
            <span>Diperbarui {new Date(data.savedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</span>
          </p>
        </>
      )}
    </div>
  );
}
