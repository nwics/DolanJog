import { useEffect, useState } from "react";

/** useState yang tersimpan di localStorage dan tetap jalan bila storage diblokir. */
export function useStoredState<T>(
  key: string,
  initial: T,
  isValid: (value: unknown) => boolean
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw === null ? null : JSON.parse(raw);
      return isValid(parsed) ? (parsed as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Mode privat atau kuota penuh: cukup simpan di memori.
    }
  }, [key, value]);
  return [value, setValue] as const;
}
