'use client';

import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';

export function GuardedBackLink({
  href,
  confirmDiscard,
  children,
}: {
  href: string;
  confirmDiscard: () => boolean;
  children: ReactNode;
}) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!confirmDiscard()) {
      event.preventDefault();
    }
  };

  return (
    <Link href={href} className="studio-back-link" onClick={handleClick}>
      {children}
    </Link>
  );
}
