import { cached } from "../lib/storage";

/** Situs resmi Dinas Pariwisata DIY, lewat REST API WordPress. */
const API = "https://visitingjogja.jogjaprov.go.id/wp-json/wp/v2";
export const EVENTS_PAGE = "https://visitingjogja.jogjaprov.go.id/event-agenda-pariwisata-jogja/";
const EVENT_CATEGORY = 4;
const CACHE_AGE = 3 * 60 * 60 * 1000;

export interface TourismEvent {
  id: number;
  title: string;
  /** YYYY-MM-DD */
  start: string;
  end: string;
  summary: string;
  url: string;
  image: string | null;
}

export interface EventCalendar {
  title: string;
  url: string;
  posters: { thumb: string; full: string }[];
}

export interface EventFeed {
  events: TourismEvent[];
  calendar: EventCalendar | null;
}

const MONTHS = [
  ["januari", "january", "jan"], ["februari", "february", "feb"], ["maret", "march", "mar"],
  ["april", "apr"], ["mei", "may"], ["juni", "june", "jun"], ["juli", "july", "jul"],
  ["agustus", "august", "agt", "aug"], ["september", "sept", "sep"],
  ["oktober", "october", "okt", "oct"], ["november", "nov"], ["desember", "december", "des", "dec"],
];
const monthOf = (name: string) => MONTHS.findIndex((m) => m.includes(name.toLowerCase()));

const iso = (year: number, month: number, day: number) => {
  const date = new Date(Date.UTC(year, month, day));
  return date.getUTCMonth() === month ? date.toISOString().slice(0, 10) : null;
};

const RANGE =
  /(?:(\d{1,2})(?:\s+([a-z]+))?(?:\s+(\d{4}))?\s*(?:[-–—]|s\.?d\.?)\s*)?(\d{1,2})\s+([a-z]+)\s+(\d{4})/i;

/** Membaca "(6-8 November 2026)", "(19 Juni – 30 Agustus 2026)", "(21 November 2026)". */
export function parseEventDates(title: string) {
  const match = title.match(RANGE);
  if (!match) return null;
  const [, d1, m1, y1, d2, m2, y2] = match;
  const endMonth = monthOf(m2);
  const startMonth = m1 ? monthOf(m1) : endMonth;
  if (endMonth < 0 || startMonth < 0) return null;
  const endYear = Number(y2);
  const startYear = y1 ? Number(y1) : startMonth > endMonth ? endYear - 1 : endYear;
  const end = iso(endYear, endMonth, Number(d2));
  const start = d1 ? iso(startYear, startMonth, Number(d1)) : end;
  return start && end && start <= end ? { start, end } : null;
}

export const isCalendarPost = (title: string) => /^calendar of events?\b/i.test(title.trim());

/** Tanggal hari ini di Yogyakarta (WIB). */
export const todayInJogja = (now = new Date()) =>
  new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Isi dari situs luar hanya diambil teksnya, tidak pernah dirender sebagai HTML. */
const parseHtml = (html: string) => new DOMParser().parseFromString(html, "text/html");
const plain = (html: string) => (parseHtml(html).body.textContent ?? "").replace(/\s+/g, " ").trim();
const isHttps = (url: unknown): url is string => typeof url === "string" && url.startsWith("https://");

interface WpPost {
  id: number;
  link: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  featured_media: number;
}

async function get(path: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(`${API}/${path}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`Situs event menjawab ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export function toEvents(posts: WpPost[]): (TourismEvent & { media: number })[] {
  return posts.flatMap((post) => {
    const raw = plain(post.title.rendered);
    const dates = parseEventDates(raw);
    if (!dates || isCalendarPost(raw) || !isHttps(post.link)) return [];
    return [{
      id: post.id,
      // Tanggal sudah tampil sendiri, jadi dibuang dari judul.
      title: raw.replace(/\s*\([^()]*\d{4}\s*\)\s*$/, ""),
      ...dates,
      summary: plain(post.excerpt.rendered).replace(/\s*\[…\]$/, "…"),
      url: post.link,
      image: null,
      media: post.featured_media,
    }];
  });
}

async function fetchImages(ids: number[]) {
  const images = new Map<number, string>();
  if (!ids.length) return images;
  try {
    const media = await get(`media?per_page=50&include=${ids.join(",")}&_fields=id,source_url,media_details`);
    for (const m of media) {
      const url = m.media_details?.sizes?.medium?.source_url ?? m.source_url;
      if (isHttps(url)) images.set(m.id, url);
    }
  } catch {
    // Event tetap berguna tanpa gambar.
  }
  return images;
}

async function fetchCalendar(posts: WpPost[], today: string): Promise<EventCalendar | null> {
  const year = today.slice(0, 4);
  const month = MONTHS[Number(today.slice(5, 7)) - 1];
  const post = posts.find((p) => {
    const title = plain(p.title.rendered).toLowerCase();
    return isCalendarPost(title) && title.includes(year) && month.slice(0, 2).some((m) => title.includes(m));
  });
  if (!post || !isHttps(post.link)) return null;
  try {
    const { content } = await get(`posts/${post.id}?_fields=content`);
    const posters = Array.from(parseHtml(content.rendered).querySelectorAll("img")).flatMap((img) => {
      const full = img.getAttribute("src");
      if (!isHttps(full)) return [];
      const thumb = img.getAttribute("srcset")?.split(",").map((s) => s.trim().split(" ")).find(([, w]) => {
        const width = parseInt(w, 10);
        return width >= 300 && width <= 500;
      })?.[0];
      return [{ full, thumb: isHttps(thumb) ? thumb : full }];
    });
    return posters.length ? { title: plain(post.title.rendered), url: post.link, posters } : null;
  } catch {
    return null;
  }
}

async function loadFeed(): Promise<EventFeed> {
  const today = todayInJogja();
  const posts: WpPost[] = await get(
    `posts?per_page=100&categories=${EVENT_CATEGORY}&_fields=id,link,title,excerpt,featured_media`
  );
  const upcoming = toEvents(posts).filter((e) => e.end >= today);
  const [images, calendar] = await Promise.all([
    fetchImages(upcoming.map((e) => e.media).filter(Boolean)),
    fetchCalendar(posts, today),
  ]);
  return {
    events: upcoming.map(({ media, ...event }) => ({ ...event, image: images.get(media) ?? null })),
    calendar,
  };
}

export async function fetchEvents() {
  const { data, savedAt } = await cached("dolanjo:events:v3", CACHE_AGE, loadFeed);
  // Disaring lagi: salinan bisa berasal dari kemarin.
  const today = todayInJogja();
  const events = data.events
    .filter((e) => e.end >= today)
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  return { ...data, events, savedAt, today };
}
