import { RefObject, useCallback } from 'react';

export function useScrollableRail(ref: RefObject<HTMLElement | null>, fallbackStep = 320) {
  const scrollByDirection = useCallback(
    (direction: 1 | -1, selector?: string) => {
      const node = ref.current;
      if (!node) return;

      const card = selector ? (node.querySelector(selector) as HTMLElement | null) : null;
      const step = card ? card.offsetWidth + 20 : fallbackStep;
      node.scrollBy({ left: step * direction, behavior: 'smooth' });
    },
    [fallbackStep, ref]
  );

  const scrollPrev = useCallback(
    (selector?: string) => scrollByDirection(-1, selector),
    [scrollByDirection]
  );
  const scrollNext = useCallback(
    (selector?: string) => scrollByDirection(1, selector),
    [scrollByDirection]
  );

  return { scrollPrev, scrollNext };
}
