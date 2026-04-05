'use client';

import { useScrollReveal } from '../hooks/useScrollReveal';

interface RevealWrapperProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Thin client wrapper that applies the scroll-reveal animation.
 * Keeps parent server components free of client hooks.
 */
export function RevealWrapper({ children, className = '' }: RevealWrapperProps) {
  const ref = useScrollReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal ${className}`.trim()}>
      {children}
    </div>
  );
}
