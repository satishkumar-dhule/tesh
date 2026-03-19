import { useState, useEffect } from "react";

export type GeneratedContentMap = {
  question?: any[];
  flashcard?: any[];
  exam?: any[];
  voice?: any[];
  coding?: any[];
};

const API_URL = "/api/content";
const CACHE_KEY = "devprep:generated-content";
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

type CacheEntry = { ts: number; data: GeneratedContentMap };

function loadCache(): GeneratedContentMap | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entry: CacheEntry = JSON.parse(raw);
    if (Date.now() - entry.ts < CACHE_TTL_MS) return entry.data;
    localStorage.removeItem(CACHE_KEY);
  } catch {}
  return null;
}

function saveCache(data: GeneratedContentMap) {
  try {
    const entry: CacheEntry = { ts: Date.now(), data };
    localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {}
}

export function useGeneratedContent() {
  const [generated, setGenerated] = useState<GeneratedContentMap>(
    () => loadCache() ?? {}
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cached = loadCache();
    if (cached) {
      setGenerated(cached);
      return;
    }

    setLoading(true);
    fetch(API_URL)
      .then((r) => r.json())
      .then((json) => {
        if (json.ok && json.data) {
          setGenerated(json.data);
          saveCache(json.data);
        }
      })
      .catch((e) => {
        setError(e.message);
      })
      .finally(() => setLoading(false));
  }, []);

  return { generated, loading, error };
}
