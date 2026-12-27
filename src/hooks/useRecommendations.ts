import { useEffect, useMemo, useState } from "react";
import { usePlaces } from "../context/PlacesContext";
import { scorePlace } from "../lib/scoring";
import { askModel, type ModelResult } from "../services/recommendations";
import type { Preferences } from "../types/place";

export function useRecommendations(prefs: Preferences) {
  const { places, status } = usePlaces();
  const [answer, setAnswer] = useState<{ prefs: Preferences; model: ModelResult } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    askModel(prefs, controller.signal).then((model) => {
      if (!controller.signal.aborted) setAnswer({ prefs, model });
    });
    return () => controller.abort();
  }, [prefs]);

  // Data tempat bisa bertambah kapan saja tanpa bertanya ulang ke model.
  const items = useMemo(() => {
    if (!answer) return [];
    const { similarity } = answer.model;
    return places.map((place) =>
      scorePlace(
        place,
        answer.prefs,
        // Model hanya mengenal dataset sendiri, jadi tempat lain tidak dihukum.
        similarity && place.origin === "dataset" ? similarity.get(place.id) ?? 0 : undefined
      )
    );
  }, [places, answer]);

  return {
    items,
    source: answer?.model.source,
    loading: status === "loading" || answer?.prefs !== prefs,
  };
}
