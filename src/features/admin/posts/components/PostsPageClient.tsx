'use client';

import { useQueryClient } from '@tanstack/react-query';

import PostsScreen from '@/components/admin/screens/PostsScreen';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { usePostsQuery } from '@/features/admin/posts/queries';

export default function PostsPageClient() {
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();
  const postsQuery = usePostsQuery();

  const refreshPosts = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.posts.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  };

  if (postsQuery.isPending) {
    return <AdminLoadingState label="Loading posts..." />;
  }

  if (postsQuery.error) {
    return (
      <AdminErrorState
        title="Posts unavailable"
        message="The editorial list could not be loaded."
        onRetry={() => {
          void refreshPosts();
        }}
      />
    );
  }

  return (
    <PostsScreen
      posts={postsQuery.data?.posts ?? []}
      searchQuery={searchQuery}
      onReload={() => {
        void refreshPosts();
      }}
    />
  );
}
