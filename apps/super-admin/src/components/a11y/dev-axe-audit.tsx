'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export function DevAxeAudit() {
  const pathname = usePathname();

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') {
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.webdriver) {
      return;
    }

    let cancelled = false;

    void import('axe-core').then((axe) => {
      if (cancelled) return;

      void axe
        .run(document, {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa'],
          },
        })
        .then((results) => {
          if (cancelled || results.violations.length === 0) {
            return;
          }

          console.warn(
            `[super-admin][axe] ${pathname}: ${results.violations.length} violation(s) detected.`,
            results.violations.map((violation) => ({
              id: violation.id,
              impact: violation.impact,
              description: violation.description,
              nodes: violation.nodes.length,
            }))
          );
        })
        .catch(() => {
          // ignore dev-only audit errors
        });
    });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return null;
}
