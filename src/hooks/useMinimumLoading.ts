import { useEffect, useRef, useState } from 'react';

export const MINIMUM_LOADING_MS = 500;

/**
 * Keeps a loading state true for at least `minMs` after loading starts, so
 * skeletons don't flash in and out when data arrives quickly. If loading is
 * already false on mount (e.g. SWR cache hit) it returns false immediately.
 */
export function useMinimumLoading(
  isLoading: boolean,
  minMs: number = MINIMUM_LOADING_MS
): boolean {
  const loadingStartRef = useRef<number | null>(null);
  const [isHolding, setIsHolding] = useState(isLoading);
  if (isLoading && !isHolding) {
    setIsHolding(true);
  }

  useEffect(() => {
    if (isLoading) {
      if (loadingStartRef.current === null) {
        loadingStartRef.current = Date.now();
      }
      return;
    }
    if (loadingStartRef.current === null) return;

    const remainingMs = minMs - (Date.now() - loadingStartRef.current);
    const release = () => {
      loadingStartRef.current = null;
      setIsHolding(false);
    };
    if (remainingMs <= 0) {
      release();
      return;
    }
    const timeoutId = setTimeout(release, remainingMs);
    return () => clearTimeout(timeoutId);
  }, [isLoading, minMs]);

  return isLoading || isHolding;
}
