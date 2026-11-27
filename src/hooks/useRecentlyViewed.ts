import { useCallback, useState } from 'react';

const RECENT_KEY = 'elite_motors_recently_viewed';

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string').slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function useRecentlyViewed() {
  const [slugs, setSlugs] = useState<string[]>(readRecent);

  const recordViewed = useCallback((slug: string) => {
    const next = [slug, ...readRecent().filter((s) => s !== slug)].slice(0, 6);
    setSlugs(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  return { slugs, recordViewed };
}
