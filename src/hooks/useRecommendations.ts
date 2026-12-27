import { useEffect, useState } from "react";
import { getRecommendations, type RecommendationResult } from "../services/recommendations";
import type { Preferences } from "../types/place";

export function useRecommendations(prefs: Preferences) {
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    getRecommendations(prefs, controller.signal).then((next) => {
      if (controller.signal.aborted) return;
      setResult(next);
      setLoading(false);
    });
    return () => controller.abort();
  }, [prefs]);
  return { result, loading };
}
