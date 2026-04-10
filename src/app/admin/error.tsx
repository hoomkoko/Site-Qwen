'use client';

import { AdminErrorState } from '@/features/admin/shared/components';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AdminErrorState
      className="min-h-[60vh] px-8"
      title="Admin paneli hatası"
      message={error.message || 'Admin paneli yüklenirken bir sorun oluştu.'}
      details={error.digest ? <>Hata kodu: {error.digest}</> : undefined}
      actionLabel="Tekrar dene"
      onRetry={reset}
    />
  );
}
