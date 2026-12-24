import { useEffect, useState } from "react";
import { fallback } from "../data/fallback";
import {
  getCachedLandingData,
  getLandingProgress,
  loadLandingData,
  subscribeLandingProgress,
  type LandingData,
} from "../services/landing-api";

interface LandingState {
  data: LandingData;
  loading: boolean;
}

export function useLandingData() {
  const [result, setResult] = useState<LandingState>(() => {
    const cached = getCachedLandingData();
    return { data: cached ?? fallback, loading: !cached };
  });

  const [progress, setProgress] = useState(getLandingProgress);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeLandingProgress(setProgress);
    void loadLandingData().then(
      (data) => {
        if (active) setResult({ data, loading: false });
      },
      (error: unknown) => {
        if (!active) return;
        if (import.meta.env.DEV) console.warn("Falha ao carregar os dados da landing", error);
        setResult({ data: fallback, loading: false });
      },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return { ...result, progress, hasData: result.data !== fallback };
}
