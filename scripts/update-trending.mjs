/**
 * Memperbarui public/data/trending.json: tempat yang sedang sering masuk daftar
 * rekomendasi media (kafe, kuliner, spot foto). Jalankan: npm run update:trending
 *
 * Instagram dan TikTok tidak menyediakan data lokasi populer untuk umum, jadi
 * yang dihitung adalah berapa media berbeda yang memuat tempat itu. Yang disimpan
 * hanya fakta (nama, alamat, akun) dan tautan ke artikelnya, bukan isi artikel.
 */
import { readFile, writeFile } from "node:fs/promises";

const OUTPUT = new URL("../public/data/trending.json", import.meta.url);
const MAX_AGE_DAYS = 365;
const MAX_NEW_ARTICLES = 60;
const AGENT = "Mozilla/5.0 (compatible; trending-list-updater/1.0)";

/** Halaman kanal yang dibaca untuk menemukan artikel baru. */
const LISTINGS = [
  "https://jogja.idntimes.com/food/dining-guide",
  "https://jogja.idntimes.com/travel/destination",
  "https://jogja.tribunnews.com/travel",
  "https://www.detik.com/jogja/kuliner",
  "https://www.detik.com/jogja/plesir",
  "https://food.detik.com/resto-dan-kafe",
];
/** Artikel tentang satu tempat, jadi namanya ditulis di sini. */
const SINGLES = {
  "https://www.detik.com/jogja/plesir/d-8284713/on-the-rock-drini-destinasi-wisata-baru-di-gunungkidul-yang-lagi-viral": "On The Rock Drini",
  "https://rri.co.id/yogyakarta/wisata/3002549/ibarbo-park-wisata-dunia-kartun-yang-instagramable": "Ibarbo Park",
  "https://travel.detik.com/domestic-destination/d-8528004/5-rekomendasi-wahana-seru-dan-info-tiket-ibarbo-park-terbaru-2026": "Ibarbo Park",
  "https://food.detik.com/resto-dan-kafe/d-8441931/campagna-kafe-pinggir-sawah-di-jogja-ini-punya-nasi-hingga-jajanan-pasar-enak": "Campagna",
};
/** Artikel daftar yang sudah tidak ada di halaman kanal. Tambahkan URL lain di sini. */
const EXTRA = [
  "https://www.idntimes.com/food/dining-guide/5-rekomendasi-kafe-terbaru-di-jogja-cocok-buat-nongkrong-di-akhir-pekan-c1c2-01-9w8kf-xlkmhq",
  "https://jogja.tribunnews.com/travel/1228272/tengah-digandrungi-ini-7-kafe-di-jogja-yang-punya-menu-minuman-ube",
  "https://food.detik.com/resto-dan-kafe/d-8429653/nongkrong-seru-di-prawirotaman-jogja-ada-5-kafe-estetik-buat-ngopi-pagi",
  "https://food.detik.com/resto-dan-kafe/d-8813433/liburan-nataru-ke-jogja-mampir-ke-7-tempat-makan-keluarga-yang-asri-ini",
  "https://food.detik.com/tempat-makan/d-8277990/bosan-gudeg-ini-5-tempat-makan-baru-di-jogja-yang-lagi-viral",
  "https://www.detik.com/jogja/kuliner/d-8368593/7-tempat-buka-bersama-di-jogja-yang-enak-dan-aesthetic-ada-banyak-resto-baru",
  "https://style.tribunnews.com/life/374287/5-bakso-enak-dan-paling-viral-di-jogja-sepanjang-2026-selalu-ramai-hingga-rela-antre",
  "https://jogja.idntimes.com/food/dining-guide/tempat-makan-baru-dan-hits-di-jogja-sepanjang-2025-c1c2-01-5fz5v-vvt8yf",
  "https://www.popbela.com/lifestyle/travel/tempat-wisata-di-yogyakarta-saat-libur-nataru-n3v01-00-fzpls-09mf51",
  "https://radarnganjuk.jawapos.com/amp/culinary/2606090005/19-viral-cafes-in-yogyakarta-with-stunning-views-aesthetic-interiors-and-trendy-atmospheres",
  "https://explorenusantara.co.id/cafe-instagramable-jogja-2026/",
];

const PUBLISHERS = [
  [/idntimes\.com$/, "IDN Times"], [/^jogja\.tribunnews\.com$/, "Tribun Jogja"], [/tribunnews\.com$/, "Tribunnews"], [/rri\.co\.id$/, "RRI"], [/detik\.com$/, "detikcom"],
  [/popbela\.com$/, "Popbela"], [/jawapos\.com$/, "Jawa Pos"], [/explorenusantara\.co\.id$/, "Explore Nusantara"],
];
const publisherOf = (url) => {
  const host = new URL(url).hostname;
  return PUBLISHERS.find(([pattern]) => pattern.test(host))?.[1] ?? host.replace(/^www\./, "");
};

const ABOUT = /kafe|cafe|coffee|ngopi|nongkrong|spot-foto|estetik|aesthetic|instagramable|viral|hits|tempat-makan|resto|hidden-gem|wisata-baru/;
const AREA = /jogja|yogya|sleman|bantul|gunungkidul|kulon-progo/;
const NOT_ABOUT = /resep|menu-|minuman|jajanan|itinerary|oleh-oleh|promo|warisan|polisi|penganiayaan|pameran|mancing|beringharjo|legendaris|event|festival/;

const ENTITIES = { amp: "&", quot: '"', apos: "'", nbsp: " ", lt: "<", gt: ">", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", eacute: "é" };
const decode = (s) =>
  s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) =>
    dec ? String.fromCodePoint(+dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITIES[name] ?? all);
const text = (html) => decode(html.replace(/<(?:"[^"]*"|'[^']*'|[^'">])*>/g, " ")).replace(/\s+/g, " ").trim();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, retries = 1) {
  try {
    return await request(url);
  } catch (error) {
    // Hanya koneksi yang putus yang dicoba lagi, bukan penolakan dari situsnya.
    if (!retries || /^\d{3} /.test(error.message)) throw error;
    await wait(1500);
    return get(url, retries - 1);
  }
}
async function request(url) {
  const response = await fetch(url, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(25_000) });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

const clean = (url) => url.split(/[?#]/)[0];
const slugOf = (url) => new URL(url).pathname;

function findArticles(html, listing) {
  const host = new URL(listing).hostname;
  const links = [...html.matchAll(/href="([^"]+)"/g)].flatMap(([, href]) => {
    try { return [clean(new URL(decode(href), listing).href)]; } catch { return []; }
  });
  return links.filter((url) => {
    const slug = slugOf(url);
    return new URL(url).hostname === host && /\d/.test(slug) && slug.length > 45 && ABOUT.test(slug) &&
      (AREA.test(slug) || host.startsWith("jogja.")) && !NOT_ABOUT.test(slug) && !/\/(tag|topic)\//.test(slug);
  });
}

const words = (name) => name.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const GENERIC = new Set("jogja jogjakarta yogya yogyakarta yk cafe kafe coffee kopi resto restoran eatery and dan the di by milk kitchen space specialty roastery roasters heritage park wisata pantai kotabaru".split(" "));
/** Kata khas pada nama; dipakai untuk menggabungkan ejaan yang berbeda. */
export function keyOf(name) {
  const all = words(name.replace(/\([^)]*\)/g, ""));
  const special = all.filter((w) => !GENERIC.has(w));
  return (special.length ? special : all).join(" ");
}

/** "3. Cafe Contoh: suasana alam" menjadi "Cafe Contoh". */
export function placeName(heading) {
  return heading
    .replace(/^\s*\d+\s*[.)]\s*/, "")
    .replace(/\s*\([^)]*\)?\s*$/, "")
    .split(/\s*[:–—]\s*|\s+-\s+|,\s+|\s+\/\s+/)[0]
    .replace(/[™®]/g, "")
    .trim()
    // "PETSAGA YOGYAKARTA" ditulis biasa supaya tidak berteriak di daftar.
    .replace(/^[^a-z]{9,}$/, (all) => all.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()));
}

const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Kredit foto sering milik orang lain; hanya akun yang memuat nama tempatnya yang dipakai. */
export function sameHandle(handle, name) {
  const account = flat(handle);
  const found = [flat(name), flat(keyOf(name))].find((n) => n.length > 2 && account.includes(n));
  if (!found) return false;
  const rest = account.replace(found, "").replace(/jogja|yogyakarta|yogya|official|coffee|kopi|cafe|kitchen|yk|id/g, "");
  return rest.length <= 7;
}

function parseArticle(html, url) {
  const body = html.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, "");
  const date = html.match(/"datePublished"\s*:\s*"(\d{4}-\d\d-\d\d)/)?.[1] ?? html.match(/published_time" content="(\d{4}-\d\d-\d\d)/)?.[1];
  const title = text(html.match(/property="og:title"\s+content="([^"]+)"/)?.[1] ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] ?? "")
    .replace(/\s*[|-]\s*(Tribunjogja\.com|IDN Times.*|detik\w*|Popbela.*|Radar.*|RRI\.co\.id)$/i, "");
  if (!date || !title) return null;

  const headings = [...body.matchAll(/<(h[2-4]|strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => ({ start: m.index, end: m.index + m[0].length, label: text(m[2]) }))
    .filter((h) => /^\d{1,2}\s*[.)]\s*\S/.test(h.label) && h.label.length < 110);
  const single = SINGLES[url];
  // Hanya deret 1, 2, 3, …; nomor lain di halaman bukan bagian daftar.
  const list = [];
  for (const h of headings) if (parseInt(h.label, 10) === list.length + 1) list.push(h);

  if (single) list.splice(0, list.length, { end: 0, label: single });
  const items = list.map((h, i) => {
    // Butir terakhir tidak boleh ikut mengambil alamat dari artikel terkait di bawahnya.
    const rest = body.slice(h.end, list[i + 1]?.start);
    const section = rest.slice(0, rest.search(/Related Articles?|Artikel Terkait|Berita Terkait|Baca Juga<|Editor(?:ial Team)?</i) >>> 0);
    const plain = text(section).slice(0, single ? 6000 : 2500);
    const name = placeName(h.label);
    const address = plain.match(/(?:Lokasi|Alamat)\s*(?::\s*(?=[A-Z])|(?=Jl\b|Jalan\b))([^:]{8,150}?(?:Yogyakarta|Sleman|Bantul|Gunung ?kidul|Kulon Progo|Magelang))\b/i)?.[1];
    const instagram = [...section.matchAll(/instagram\.com\/([A-Za-z0-9_.]{3,30})/g)]
      .map((m) => m[1].replace(/\.$/, "")).find((handle) => sameHandle(handle, name));
    return {
      name, address, instagram,
      photogenic: /instagram(m)?able|estetik|aesthetic|spot foto|berfoto|foto-foto/i.test(`${title} ${plain.slice(0, 1500)}`),
    };
  }).filter((item) => item.name.length > 2 && item.name.length < 50);
  return items.length >= (single ? 1 : 3) ? { url, title, publisher: publisherOf(url), date, items } : null;
}

const CAFE = /kafe|cafe|café|coffee|kopi|koffie|ngopi/i;
const FOOD = /makan|bakso|kuliner|resto|warung|waroeng|bakmi|gudeg|sate|soto|ayam/i;
function typeOf(name, articles) {
  if (/angkringan|kopi klotok/i.test(name)) return "kuliner";
  if (CAFE.test(name)) return "kafe";
  if (/warung|waroeng|resto|bakmi|bakso|gudeg|sate|soto/i.test(name)) return "kuliner";
  if (/\b(pantai|candi|museum|hutan|pinus|view|castle|on the rock|bukit|puncak|gunung|taman|tebing|keraton|malioboro|zoo|park|edupark|pecinan)\b/i.test(name)) return "wisata";
  const votes = { kafe: 0, kuliner: 0, wisata: 0 };
  for (const a of articles) votes[CAFE.test(a.title) ? "kafe" : FOOD.test(a.title) ? "kuliner" : "wisata"]++;
  return Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
}

/** Nominatim: paling banyak satu permintaan per detik. Hanya nama yang cocok yang diterima. */
async function locate(name) {
  const query = new URLSearchParams({
    q: name.replace(/\b(jogja|yogyakarta|yk)\b/gi, "").trim() + " Yogyakarta",
    format: "jsonv2", limit: "5", countrycodes: "id", bounded: "1", viewbox: "109.95,-7.35,110.9,-8.25",
  });
  const results = JSON.parse(await get(`https://nominatim.openstreetmap.org/search?${query}`));
  const want = keyOf(name).split(" ");
  const hit = results.find((r) => {
    const have = keyOf(r.name ?? "").split(" ");
    return have.length && want.every((w) => have.includes(w)) && have.length <= want.length + 1 && (!/^(highway|boundary|place)$/.test(r.category) || /^jalan /i.test(name));
  });
  return hit ? { lat: +(+hit.lat).toFixed(6), lng: +(+hit.lon).toFixed(6) } : null;
}

async function main() {
  const previous = await readFile(OUTPUT, "utf8").then(JSON.parse, () => ({ articles: [], locations: {} }));
  const today = new Date().toISOString().slice(0, 10);
  const oldest = new Date(Date.now() - MAX_AGE_DAYS * 86_400_000).toISOString().slice(0, 10);

  const pages = await Promise.allSettled(LISTINGS.map(async (url) => findArticles(await get(url), url)));
  pages.forEach((p, i) => p.status === "rejected" && console.warn("Kanal gagal:", LISTINGS[i], p.reason.message));
  // Berjalan terjadwal tanpa diawasi: gagal lebih baik daripada menandai data lama sebagai baru.
  if (!pages.some((p) => p.value?.length)) throw new Error("Tidak ada kanal yang terbaca; berkas lama dibiarkan.");
  const known = new Set(previous.articles.map((a) => a.url));
  const urls = [...new Set([...EXTRA, ...Object.keys(SINGLES), ...pages.flatMap((p) => p.value ?? [])])].filter((u) => !known.has(u)).slice(0, MAX_NEW_ARTICLES);

  const fresh = [];
  for (let i = 0; i < urls.length; i += 5) {
    const batch = await Promise.allSettled(urls.slice(i, i + 5).map(async (url) =>
      parseArticle(await get(/tribunnews\.com/.test(url) ? `${url}?page=all` : url), url)));
    batch.forEach((r, j) => {
      const label = slugOf(urls[i + j]).split("/").pop().slice(0, 70);
      if (r.status === "rejected") console.warn("  gagal   ", label, r.reason.message);
      else if (!r.value) console.log("  dilewati", label);
      else { fresh.push(r.value); console.log(`  ${String(r.value.items.length).padStart(2)} tempat`, r.value.date, label); }
    });
  }
  const articles = [...previous.articles, ...fresh].filter((a) => a.date >= oldest && a.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url));
  if (!articles.length) throw new Error("Tidak ada artikel yang terbaca; berkas lama dibiarkan.");

  // Artikel terbaru lebih dulu, jadi ejaan dan alamat terbaru yang dipakai.
  const groups = new Map();
  for (const article of articles) for (const item of article.items) {
    const key = keyOf(item.name);
    const group = groups.get(key) ?? { key, items: [], articles: [] };
    group.items.push(item);
    if (!group.articles.includes(article)) group.articles.push(article);
    groups.set(key, group);
  }

  // Yang belum tercatat di OpenStreetMap dicari lagi setelah 90 hari.
  const retryBefore = new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10);
  const locations = previous.locations ?? {};
  for (const { key, items } of groups.values()) {
    const seen = locations[key];
    if (seen && (seen.lat || seen.tried > retryBefore)) continue;
    try {
      locations[key] = (await locate(items[0].name)) ?? { tried: today };
    } catch (error) {
      console.warn("  lokasi gagal", items[0].name, error.message);
    }
    await wait(1100);
  }

  const places = [...groups.values()].map(({ key, items, articles: from }) => ({
    key,
    name: items[0].name,
    type: typeOf(items[0].name, from),
    photogenic: items.some((i) => i.photogenic),
    address: items.find((i) => i.address)?.address,
    instagram: items.find((i) => i.instagram)?.instagram,
    ...(locations[key]?.lat ? locations[key] : {}),
    mentions: from.map((a) => articles.indexOf(a)),
  }));
  const before = previous.places?.length ?? 0;
  if (places.length < before / 2) throw new Error(`Hasil menyusut dari ${before} ke ${places.length} tempat; berkas lama dibiarkan.`);
  await writeFile(OUTPUT, JSON.stringify({ updatedAt: today, places, articles, locations }, null, 1) + "\n");
  console.log(`${places.length} tempat dari ${articles.length} artikel, ${places.filter((p) => p.lat).length} punya koordinat.`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) await main();
