'use client';

import { useCallback, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/* ------------------------------------------------------------------ */
/*  useAdminUrlState                                                    */
/*                                                                      */
/*  Syncs admin page filter + pagination state with the URL.           */
/*  Replaces per-page local state with a single URL-driven model.       */
/*                                                                      */
/*  Usage:                                                              */
/*    const [filters, setFilters, page] = useAdminUrlState<{           */
/*      status: string;                                                */
/*      categoryId: string;                                            */
/*    }>({                                                              */
/*      defaults: { status: 'all', categoryId: 'all' },                */
/*    });                                                               */
/*                                                                      */
/*  - `filters` — current filter values from the URL                   */
/*  - `setFilters` — merges partial updates into the URL               */
/*  - `page` — current page number (auto-parsed)                       */
/*  - `setPage` — sets page in the URL                                 */
/*                                                                      */
/*  The URL stays clean: only values that differ from defaults appear   */
/*  in the query string.                                              */
/* ------------------------------------------------------------------ */

type Options<T extends Record<string, unknown>> = {
  defaults: T;
  pageParam?: string;
};

export function useAdminUrlState<T extends Record<string, string>>({
  defaults,
  pageParam = 'page',
}: Options<T>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(() => {
    const result = { ...defaults } as T;

    for (const key of Object.keys(defaults) as Array<keyof T>) {
      const value = searchParams.get(key as string);
      if (value !== null) {
        result[key] = value as T[keyof T];
      }
    }

    return result;
  }, [searchParams, defaults]);

  const page = useMemo(() => {
    const raw = searchParams.get(pageParam);
    const parsed = parseInt(raw ?? '1', 10);
    return isNaN(parsed) || parsed < 1 ? 1 : parsed;
  }, [searchParams, pageParam]);

  const setPage = useCallback(
    (next: number) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next <= 1) {
        params.delete(pageParam);
      } else {
        params.set(pageParam, String(next));
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, pageParam]
  );

  const setFilters = useCallback(
    (updates: Partial<T>) => {
      const params = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(updates)) {
        if (value === defaults[key as keyof T]) {
          params.delete(key);
        } else if (typeof value === 'string') {
          params.set(key, value);
        }
      }

      // Reset to page 1 when filters change
      params.delete(pageParam);

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, defaults, pageParam]
  );

  const resetFilters = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  return { filters, page, setPage, setFilters, resetFilters } as const;
}
