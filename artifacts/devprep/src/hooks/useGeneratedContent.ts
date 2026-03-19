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
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

type CacheEntry = { ts: number; data: GeneratedContentMap };

function hasContent(data: GeneratedContentMap): boolean {
  return Object.values(data).some((arr) => Array.isArray(arr) && arr.length > 0);
}

function loadCache(): GeneratedContentMap | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entry: CacheEntry = JSON.parse(raw);
    // Only use cache if it actually has content AND it hasn't expired
    if (hasContent(entry.data) && Date.now() - entry.ts < CACHE_TTL_MS) {
      return entry.data;
    }
    // Expired or empty — drop it so we re-fetch
    localStorage.removeItem(CACHE_KEY);
  } catch {
    localStorage.removeItem(CACHE_KEY);
  }
  return null;
}

function saveCache(data: GeneratedContentMap) {
  if (!hasContent(data)) return; // Never cache empty responses
  try {
    const entry: CacheEntry = { ts: Date.now(), data };
    localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {}
}

export function useGeneratedContent() {
  const [generated, setGenerated] = useState<GeneratedContentMap>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cached = loadCache();
    if (cached) {
      setGenerated(cached);
      return;
    }

    setLoading(true);
    setError(null);

    fetch(API_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`API error ${r.status}`);
        return r.json();
      })
      .then((json) => {
        if (json.ok && json.data) {
          setGenerated(json.data);
          saveCache(json.data); // only saves if non-empty
        }
      })
      .catch((e) => {
        // Silently fail — static data still shows
        setError(e.message);
        console.warn("[DevPrep] Generated content unavailable:", e.message);
      })
      .finally(() => setLoading(false));
  }, []);

  function refresh() {
    localStorage.removeItem(CACHE_KEY);
    setLoading(true);
    setError(null);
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
        console.warn("[DevPrep] Refresh failed:", e.message);
      })
      .finally(() => setLoading(false));
  }

  return { generated, loading, error, refresh };
}
