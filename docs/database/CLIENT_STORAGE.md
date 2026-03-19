# Client-Side Storage Strategy

**For**: DevPrep Static GitHub Pages Site  
**Date**: 2026-03-19

---

## Overview

Since DevPrep deploys as a static site on GitHub Pages, the frontend cannot run a server-side database. All client-side data is stored using the browser's `localStorage` API with strategic caching and cleanup.

---

## Storage Keys

### Primary Keys

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `devprep:channelId` | string | `""` | Active study channel ID |
| `devprep:selectedIds` | JSON array | `[]` | Onboarding channel selections |
| `devprep:theme` | string | `"light"` | UI theme: "light" or "dark" |
| `devprep:userId` | string | UUID | Anonymous user identifier |

### Caching Keys

| Key | TTL | Max Size | Purpose |
|-----|-----|----------|---------|
| `devprep:generated-content` | 2 min | 500KB | API response cache |
| `devprep:progress` | Permanent | 100KB | Study progress data |

---

## Usage Patterns

### 1. Theme Persistence

```typescript
// hooks/useTheme.ts
export function useTheme() {
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem('devprep:theme');
    return (stored === 'dark' || stored === 'light') ? stored : 'light';
  });

  useEffect(() => {
    localStorage.setItem('devprep:theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return { theme, setTheme };
}
```

### 2. Channel Selection

```typescript
// Persisted in both localStorage and API
const channelId = localStorage.getItem('devprep:channelId') || 'javascript';
localStorage.setItem('devprep:channelId', channelId);
```

### 3. Content Cache with TTL

```typescript
// hooks/useGeneratedContent.ts
const CACHE_KEY = 'devprep:generated-content';
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

function loadCache(): GeneratedContentMap | null {
  const raw = localStorage.getItem(CACHE_KEY);
  if (!raw) return null;
  
  const { ts, data } = JSON.parse(raw);
  if (Date.now() - ts < CACHE_TTL_MS) {
    return data;
  }
  localStorage.removeItem(CACHE_KEY);
  return null;
}
```

### 4. Progress Tracking

```typescript
// services/progressApi.ts
const LS_PROGRESS_KEY = 'devprep:progress';

interface ProgressData {
  channelId: string;
  flashcards: Record<string, string>;
  coding: Record<string, string>;
  exams: Record<string, { score: number; total: number; passed: boolean }>;
  // ...
}

function lsGet(): ProgressData {
  const raw = localStorage.getItem(LS_PROGRESS_KEY);
  return raw ? JSON.parse(raw) : getEmptyProgress();
}

function lsSet(data: ProgressData) {
  localStorage.setItem(LS_PROGRESS_KEY, JSON.stringify(data));
}
```

---

## Size Limits & Monitoring

### 5MB Browser Limit

localStorage has a ~5MB limit per origin. Implement monitoring:

```typescript
export function getStorageUsage(): { used: number; available: number } {
  let used = 0;
  for (const key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      used += localStorage[key].length * 2; // UTF-16 encoding
    }
  }
  return { used, available: 5 * 1024 * 1024 - used };
}

export function isStorageNearLimit(): boolean {
  const { used, available } = getStorageUsage();
  return used > (5 * 1024 * 1024 * 0.8); // 80% threshold
}
```

### Cleanup Function

```typescript
export function cleanupStorage(): void {
  // 1. Remove expired content cache
  const contentRaw = localStorage.getItem('devprep:generated-content');
  if (contentRaw) {
    try {
      const { ts } = JSON.parse(contentRaw);
      if (Date.now() - ts > CACHE_TTL_MS) {
        localStorage.removeItem('devprep:generated-content');
      }
    } catch {
      localStorage.removeItem('devprep:generated-content');
    }
  }

  // 2. Enforce size limit
  if (isStorageNearLimit()) {
    // Keep essential data, remove cache
    localStorage.removeItem('devprep:generated-content');
  }
}
```

---

## Error Handling

localStorage can fail in various scenarios:

```typescript
export function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    // Quota exceeded, private mode, or other error
    console.warn('localStorage read failed:', e);
    return null;
  }
}

export function safeSetItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      cleanupStorage();
      try {
        localStorage.setItem(key, value);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}
```

---

## SSR/SSR Compatibility

In Next.js or Remix, localStorage is unavailable during SSR:

```typescript
function useLocalStorage<T>(key: string, initialValue: T): [T, (v: T) => void] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);

  useEffect(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item) {
        setStoredValue(JSON.parse(item));
      }
    } catch (e) {
      console.warn('localStorage unavailable:', e);
    }
  }, [key]);

  const setValue = (value: T) => {
    try {
      setStoredValue(value);
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
  };

  return [storedValue, setValue];
}
```

---

## Migration to IndexedDB

For larger datasets or complex queries, consider IndexedDB:

```typescript
// Future migration for offline-first capability
import { openDB } from 'idb';

const db = await openDB('devprep', 1, {
  upgrade(db) {
    // Content cache
    const contentStore = db.createObjectStore('content', { keyPath: 'id' });
    contentStore.createIndex('type', 'content_type');
    contentStore.createIndex('channel', 'channel_id');
    contentStore.createIndex('timestamp', 'created_at');

    // User progress
    const progressStore = db.createObjectStore('progress', { keyPath: 'id' });
    progressStore.createIndex('userId', 'user_id');
  },
});
```

Benefits of IndexedDB:
- Much larger storage capacity (50MB+)
- Transaction support
- Index-based queries
- Async API (non-blocking)

---

## Testing

Mock localStorage in tests:

```typescript
// setup.ts
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
vi.stubGlobal('localStorage', localStorageMock);

// test.spec.ts
it('should persist theme', () => {
  vi.mocked(localStorage.getItem).mockReturnValue('"dark"');
  const { theme } = useTheme();
  expect(theme).toBe('dark');
});
```

---

## Security Considerations

1. **No Sensitive Data**: localStorage is not encrypted; never store:
   - Passwords or tokens
   - PII (names, emails)
   - Payment information

2. **XSS Vulnerable**: Data in localStorage can be read by injected scripts

3. **UserId is Anonymous**: The userId is a random UUID, not personally identifiable

4. **Sanitize Before Storage**: Validate data before saving

---

## Summary

| Concern | Solution |
|---------|----------|
| Content freshness | 2-min TTL cache |
| Progress persistence | Permanent localStorage |
| Size management | 80% threshold cleanup |
| Error handling | Try/catch with graceful degradation |
| SSR compatibility | useEffect with window check |
