import { useEffect, useRef } from 'react';

/**
 * Adds `.revealed` to the element when it scrolls into view.
 * Pair with the global `.reveal` class from `src/styles/motion.css`.
 *
 * @param threshold  Fraction of element visible before triggering (default 0.12)
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(threshold = 0.12) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Already visible on first render (e.g. above-the-fold) — reveal immediately
    if (el.getBoundingClientRect().top < window.innerHeight) {
      el.classList.add('revealed');
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return ref;
}
