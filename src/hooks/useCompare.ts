import { useCallback, useEffect, useState } from 'react';

const COMPARE_KEY = 'elite_motors_compare';
export const MAX_COMPARE_CARS = 3;

function readCompare(): string[] {
  try {
    const raw = localStorage.getItem(COMPARE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string').slice(0, MAX_COMPARE_CARS) : [];
  } catch {
    return [];
  }
}

export function useCompare() {
  const [slugs, setSlugs] = useState<string[]>(readCompare);

  useEffect(() => {
    const onCustom = () => setSlugs(readCompare());
    const onStorage = (e: StorageEvent) => {
      if (e.key === COMPARE_KEY) setSlugs(readCompare());
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('elite_compare_change', onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('elite_compare_change', onCustom);
    };
  }, []);

  const persist = useCallback((next: string[]) => {
    const bounded = next.slice(0, MAX_COMPARE_CARS);
    setSlugs(bounded);
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(bounded));
      window.dispatchEvent(new Event('elite_compare_change'));
    } catch {
      // ignore
    }
  }, []);

  const toggleCompare = useCallback(
    (slug: string): { added: boolean; limitReached: boolean } => {
      const current = readCompare();
      if (current.includes(slug)) {
        persist(current.filter((s) => s !== slug));
        return { added: false, limitReached: false };
      }
      if (current.length >= MAX_COMPARE_CARS) {
        return { added: false, limitReached: true };
      }
      persist([...current, slug]);
      return { added: true, limitReached: false };
    },
    [persist]
  );

  const removeCompare = useCallback(
    (slug: string) => {
      persist(readCompare().filter((s) => s !== slug));
    },
    [persist]
  );

  const clearCompare = useCallback(() => persist([]), [persist]);

  const isCompared = useCallback((slug: string) => slugs.includes(slug), [slugs]);

  return { slugs, count: slugs.length, toggleCompare, removeCompare, clearCompare, isCompared, setCompareSlugs: persist };
}
