import { useCallback, useEffect, useState } from "react";

/** Menjalankan `load` selama tidak `null`, dengan status dan tombol coba lagi. */
export function useAsync<T>(load: (() => Promise<T>) | null) {
  const [state, setState] = useState<{ data: T | null; failed: boolean }>({ data: null, failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!load) return;
    let active = true;
    setState((s) => ({ ...s, failed: false }));
    load().then(
      (data) => active && setState({ data, failed: false }),
      () => active && setState((s) => ({ ...s, failed: true }))
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}
