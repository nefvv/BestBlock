// Server-side in-memory cache for the matchup item pool.
// Module-level state persists across requests in the same Node.js process.

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export type PoolItem = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  appearances: number;
};

type CachedPool = {
  items: PoolItem[];
  lowSeenPool: PoolItem[];
  expiresAt: number;
};

const cache = new Map<string, CachedPool>();

export function getPoolFromCache(universeSlug: string): { items: PoolItem[]; lowSeenPool: PoolItem[] } | null {
  const entry = cache.get(universeSlug);
  if (entry && Date.now() < entry.expiresAt) {
    return { items: entry.items, lowSeenPool: entry.lowSeenPool };
  }
  return null;
}

export function setPoolCache(universeSlug: string, items: PoolItem[], lowSeenPool: PoolItem[]): void {
  cache.set(universeSlug, { items, lowSeenPool, expiresAt: Date.now() + CACHE_TTL_MS });
}

export function invalidatePoolCache(universeSlug?: string): void {
  if (universeSlug) {
    cache.delete(universeSlug);
  } else {
    cache.clear();
  }
}
