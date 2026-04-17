'use client';

import { useEffect } from 'react';

/**
 * Measures fixed/sticky header height and sets CSS custom properties
 * `--header-offset` and `--header-offset-mobile` on the document root.
 */
export function useHeaderOffset() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;

    const measureHeaderOffset = () => {
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>(
          'header, nav, [data-sticky-header], [class*="header" i], [class*="navbar" i]'
        )
      );
      let maxBottom = 0;
      for (const el of candidates) {
        const cs = window.getComputedStyle(el);
        const isTopAnchored =
          (cs.position === 'fixed' || cs.position === 'sticky') && parseFloat(cs.top || '0') <= 2;
        if (!isTopAnchored) continue;
        const r = el.getBoundingClientRect();
        if (r.height <= 0) continue;
        maxBottom = Math.max(maxBottom, r.bottom);
      }
      if (!maxBottom) {
        const probe = document.elementFromPoint(
          Math.floor(window.innerWidth / 2),
          1
        ) as HTMLElement | null;
        let cur: HTMLElement | null = probe;
        while (cur && cur !== document.body) {
          const cs = window.getComputedStyle(cur);
          const isTopAnchored =
            (cs.position === 'fixed' || cs.position === 'sticky') && parseFloat(cs.top || '0') <= 2;
          if (isTopAnchored) {
            const r = cur.getBoundingClientRect();
            if (r.height > 0) {
              maxBottom = Math.max(maxBottom, r.bottom);
              break;
            }
          }
          cur = cur.parentElement;
        }
      }
      const desktopOffset = Math.max(72, Math.min(180, Math.ceil(maxBottom) + 8));
      const mobileOffset = Math.max(64, Math.min(140, Math.ceil(maxBottom) + 6));
      root.style.setProperty('--header-offset', `${desktopOffset}px`);
      root.style.setProperty('--header-offset-mobile', `${mobileOffset}px`);
    };

    let rafId: number | null = null;
    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measureHeaderOffset();
      });
    };

    measureHeaderOffset();
    const timeoutId = window.setTimeout(scheduleMeasure, 450);
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    return () => {
      window.clearTimeout(timeoutId);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure);
    };
  }, []);
}
