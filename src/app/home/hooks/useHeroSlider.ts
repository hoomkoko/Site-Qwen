import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export function useHeroSlider(images: string[], delayMs = 7000) {
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const count = images.length;

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    stop();
    if (count <= 1) return;
    timerRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % count);
    }, delayMs);
  }, [count, delayMs, stop]);

  const goTo = useCallback(
    (index: number) => {
      if (!count) return;
      const normalized = ((index % count) + count) % count;
      setCurrent(normalized);
      start();
    },
    [count, start]
  );

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  useEffect(() => {
    if (current >= count) setCurrent(0);
  }, [count, current]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;
    }
    start();
    return stop;
  }, [start, stop]);

  const visibleIndexes = useMemo(() => {
    if (!count) return [] as number[];
    return [current, (current + 1) % count, (current - 1 + count) % count];
  }, [count, current]);

  return {
    current,
    count,
    visibleIndexes,
    goTo,
    next,
    prev,
    start,
    stop,
  };
}
