'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import NewsletterScreen from '@/components/admin/screens/NewsletterScreen';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { useAdminConfirmDialog } from '@/features/admin/shared/hooks/use-admin-confirm-dialog';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useNewsletterQuery } from '@/features/admin/newsletter/queries';

export default function NewsletterPageClient() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const newsletterQuery = useNewsletterQuery(page);
  const { askConfirm, confirmDialog } = useAdminConfirmDialog();

  const refreshNewsletter = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.newsletter.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  };

  if (newsletterQuery.isPending) {
    return <AdminLoadingState label="Loading subscribers..." />;
  }

  if (newsletterQuery.error) {
    return (
      <AdminErrorState
        title="Subscribers unavailable"
        message="The newsletter subscriber list could not be loaded."
        onRetry={() => {
          void refreshNewsletter();
        }}
      />
    );
  }

  return (
    <>
      <NewsletterScreen
        subscribers={newsletterQuery.data?.subscribers ?? []}
        subscriberPage={page}
        subscriberTotal={newsletterQuery.data?.pagination?.total ?? 0}
        setSubscriberPage={setPage}
        onReload={() => {
          void refreshNewsletter();
        }}
        askConfirm={(title, message, onConfirm) => askConfirm(title, message, onConfirm)}
      />
      {confirmDialog}
    </>
  );
}
