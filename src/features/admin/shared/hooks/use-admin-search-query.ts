'use client';

import { useSearchParams } from 'next/navigation';

export function useAdminSearchQuery() {
  const searchParams = useSearchParams();

  return searchParams.get('q') ?? '';
}
