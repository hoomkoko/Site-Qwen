'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

function measureElement(node: HTMLElement | null) {
  if (!node) return { width: 0, height: 0 };
  const rect = node.getBoundingClientRect();
  return {
    width: Math.max(0, rect.width),
    height: Math.max(0, rect.height),
  };
}

export function SafeResponsiveChart({
  children,
  className,
  fallback,
}: {
  children: ReactNode | ((size: { width: number; height: number }) => ReactNode);
  className?: string;
  fallback?: ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    let frameId = 0;

    const updateSize = (next: { width: number; height: number }) => {
      setSize((current) =>
        current.width === next.width && current.height === next.height ? current : next
      );
    };

    const syncMeasure = () => {
      updateSize(measureElement(node));
    };

    syncMeasure();

    if (typeof ResizeObserver === 'undefined') {
      frameId = window.requestAnimationFrame(syncMeasure);
      window.addEventListener('resize', syncMeasure);

      return () => {
        if (frameId) window.cancelAnimationFrame(frameId);
        window.removeEventListener('resize', syncMeasure);
      };
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;

      updateSize({
        width: Math.max(0, entry.contentRect.width),
        height: Math.max(0, entry.contentRect.height),
      });
    });

    observer.observe(node);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, []);

  const isReady = size.width > 0 && size.height > 0;

  return (
    <div
      ref={containerRef}
      className={className}
      data-chart-ready={isReady ? 'true' : 'false'}
      data-chart-width={Math.round(size.width)}
      data-chart-height={Math.round(size.height)}
    >
      {isReady
        ? typeof children === 'function'
          ? children(size)
          : children
        : (fallback ?? <div className="ds-analytics-chart-fallback" aria-hidden="true" />)}
    </div>
  );
}
