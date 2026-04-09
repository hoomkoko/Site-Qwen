import '@/styles/tours.css';
import type { ReactNode } from 'react';

export default function ToursLayout({ children }: { children: ReactNode }) {
  return <div className="tours-page">{children}</div>;
}
