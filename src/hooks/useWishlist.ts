import { useCallback, useEffect, useState } from 'react';

const WISHLIST_KEY = 'elite_motors_wishlist';

function readWishlist(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function useWishlist() {
  const [slugs, setSlugs] = useState<string[]>(readWishlist);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === WISHLIST_KEY) setSlugs(readWishlist());
    };
    const onCustom = () => setSlugs(readWishlist());
    window.addEventListener('storage', onStorage);
    window.addEventListener('elite_wishlist_change', onCustom);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('elite_wishlist_change', onCustom);
    };
  }, []);

  const persist = useCallback((next: string[]) => {
    setSlugs(next);
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('elite_wishlist_change'));
    } catch {
      // ignore
    }
  }, []);

  const toggleWishlist = useCallback(
    (slug: string) => {
      const current = readWishlist();
      const exists = current.includes(slug);
      const next = exists ? current.filter((s) => s !== slug) : [slug, ...current];
      persist(next);
      return !exists;
    },
    [persist]
  );

  const removeFromWishlist = useCallback(
    (slug: string) => {
      persist(readWishlist().filter((s) => s !== slug));
    },
    [persist]
  );

  const clearWishlist = useCallback(() => {
    persist([]);
  }, [persist]);

  const isWishlisted = useCallback((slug: string) => slugs.includes(slug), [slugs]);

  return { slugs, count: slugs.length, toggleWishlist, removeFromWishlist, clearWishlist, isWishlisted };
}
