interface Entry<T> {
  savedAt: number;
  data: T;
}

export function readCache<T>(key: string): Entry<T> | null {
  try {
    const entry = JSON.parse(localStorage.getItem(key) ?? "null");
    return typeof entry?.savedAt === "number" && entry.data ? entry : null;
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, data: T) {
  try {
    localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // Storage penuh atau diblokir: lanjut tanpa salinan.
  }
}

/** Pakai salinan yang masih segar; bila gagal memuat, pakai salinan lama. */
export async function cached<T>(key: string, maxAge: number, load: () => Promise<T>) {
  const entry = readCache<T>(key);
  if (entry && Date.now() - entry.savedAt < maxAge) return entry;
  try {
    const data = await load();
    writeCache(key, data);
    return { savedAt: Date.now(), data };
  } catch (error) {
    if (entry) return entry;
    throw error;
  }
}
