'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useReportWebVitals } from 'next/web-vitals';

import {
  SUPER_ADMIN_WEB_VITAL_BUDGETS,
  buildSuperAdminActionEvent,
  buildSuperAdminPageViewEvent,
  buildSuperAdminRoutePerformanceEvent,
  type SuperAdminWebVitalName,
} from '@/lib/super-admin-analytics';

type TelemetryMetadata = Record<string, string | number | boolean | null>;

interface SuperAdminTelemetryContextValue {
  trackAction: (name: string, metadata?: TelemetryMetadata) => void;
}

interface WebVitalMetric {
  id: string;
  name: string;
  value: number;
  rating?: string;
}

const SuperAdminTelemetryContext = createContext<SuperAdminTelemetryContextValue | null>(null);

function postTelemetry(payload: unknown) {
  const body = JSON.stringify(payload);

  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const blob = new Blob([body], { type: 'application/json' });
    navigator.sendBeacon('/api/telemetry', blob);
    return;
  }

  void fetch('/api/telemetry', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    keepalive: true,
  });
}

export function SuperAdminTelemetryProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const routeKey = `${pathname}?${search}`;
  const lastTrackedRoute = useRef('');
  const hasTrackedInitialLoad = useRef(false);
  const currentRouteRef = useRef({
    path: pathname,
    search,
  });

  const trackAction = useCallback((name: string, metadata?: TelemetryMetadata) => {
    const { path, search } = currentRouteRef.current;
    postTelemetry(
      buildSuperAdminActionEvent({
        name,
        path,
        search,
        metadata,
      })
    );
  }, []);

  const handleWebVital = useCallback(
    (metric: WebVitalMetric) => {
      if (!(metric.name in SUPER_ADMIN_WEB_VITAL_BUDGETS)) {
        return;
      }

      const vitalName = metric.name as SuperAdminWebVitalName;
      const budget = SUPER_ADMIN_WEB_VITAL_BUDGETS[vitalName];
      const metricValue =
        vitalName === 'CLS'
          ? Number(metric.value.toFixed(4))
          : Math.max(0, Math.round(metric.value));
      const exceeded = metricValue > budget;
      const { path, search } = currentRouteRef.current;

      postTelemetry(
        buildSuperAdminRoutePerformanceEvent({
          path,
          search,
          durationMs: metricValue,
          mode: 'web-vitals',
          metrics: {
            [vitalName]: metricValue,
          },
          metadata: {
            metricId: metric.id,
            rating: metric.rating ?? null,
            budget,
            exceeded,
          },
        })
      );

      if (!exceeded) {
        return;
      }

      trackAction('performance_budget_exceeded', {
        metric: vitalName,
        value: metricValue,
        budget,
      });
    },
    [trackAction]
  );

  useReportWebVitals((metric) => {
    handleWebVital(metric as WebVitalMetric);
  });

  useEffect(() => {
    currentRouteRef.current = {
      path: pathname,
      search,
    };
  }, [pathname, search]);

  useEffect(() => {
    if (!pathname) return;
    if (lastTrackedRoute.current === routeKey) return;

    lastTrackedRoute.current = routeKey;

    postTelemetry(
      buildSuperAdminPageViewEvent({
        path: pathname,
        search,
        locale: document.documentElement.lang || null,
        referrer: document.referrer || null,
      })
    );

    const isInitialLoad = !hasTrackedInitialLoad.current;
    hasTrackedInitialLoad.current = true;
    const startedAt = performance.now();

    const frame = window.requestAnimationFrame(() => {
      const navigationEntry = performance.getEntriesByType(
        'navigation'
      )[0] as PerformanceNavigationTiming | null;
      const metrics: Record<string, number> =
        navigationEntry && isInitialLoad
          ? {
              domContentLoadedMs: Math.round(navigationEntry.domContentLoadedEventEnd),
              loadEventMs: Math.round(navigationEntry.loadEventEnd),
              responseMs: Math.round(navigationEntry.responseEnd),
            }
          : {
              renderMs: Math.round(performance.now() - startedAt),
            };

      const durationMs =
        navigationEntry && isInitialLoad && navigationEntry.loadEventEnd > 0
          ? navigationEntry.loadEventEnd
          : performance.now() - startedAt;

      postTelemetry(
        buildSuperAdminRoutePerformanceEvent({
          path: pathname,
          search,
          durationMs,
          mode: isInitialLoad ? 'initial-load' : 'client-navigation',
          metrics,
        })
      );
    });

    return () => window.cancelAnimationFrame(frame);
  }, [pathname, routeKey, search]);

  const value = useMemo(() => ({ trackAction }), [trackAction]);

  return (
    <SuperAdminTelemetryContext.Provider value={value}>
      {children}
    </SuperAdminTelemetryContext.Provider>
  );
}

export function useSuperAdminTelemetry() {
  const context = useContext(SuperAdminTelemetryContext);

  if (!context) {
    throw new Error('useSuperAdminTelemetry must be used within <SuperAdminTelemetryProvider>.');
  }

  return context;
}
