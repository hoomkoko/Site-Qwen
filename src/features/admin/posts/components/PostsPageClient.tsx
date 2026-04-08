'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import {
  BookOpen,
  Download,
  ExternalLink,
  FilePenLine,
  FileText,
  Search,
  Sparkles,
} from 'lucide-react';

import { PaginationBar, exportCSV } from '@/components/admin/screens/AdminScreenUtils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminBulkActionsBar,
  AdminDataTable,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFiltersBar,
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { usePostsQuery } from '@/features/admin/posts/queries';
import { postsApi, type ApiPost } from '@/lib/api-client';

function statusTone(status?: string | null) {
  switch (status) {
    case 'published':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'draft':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    case 'trashed':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700';
  }
}

function scoreTone(score?: string | null) {
  switch (score) {
    case 'good':
    case 'excellent':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'ok':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700';
  }
}

function formatDate(value?: string | null) {
  if (!value) {
    return 'N/A';
  }

  return new Date(value).toLocaleDateString();
}

function getPublicationState(post: ApiPost) {
  if (post.status === 'published') {
    if (post.date && new Date(post.date).getTime() > Date.now()) {
      return 'scheduled' as const;
    }

    return 'live' as const;
  }

  if (post.status === 'trashed') {
    return 'trashed' as const;
  }

  return 'draft' as const;
}

function publicationTone(state: ReturnType<typeof getPublicationState>) {
  switch (state) {
    case 'live':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'scheduled':
      return 'border-sky-200 bg-sky-50 text-sky-700';
    case 'trashed':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700';
  }
}

function isPubliclyVisible(post: ApiPost) {
  return getPublicationState(post) === 'live';
}

function getAuthorName(post: ApiPost) {
  if (!post.author) {
    return 'Unassigned';
  }

  if (typeof post.author === 'string') {
    return post.author;
  }

  return post.author.name || 'Unnamed author';
}

async function duplicatePost(post: ApiPost) {
  const originalResponse = await postsApi.get(post.slug, { preview: '1' });
  const original = (
    typeof originalResponse === 'object' && originalResponse !== null && 'post' in originalResponse
      ? originalResponse.post
      : originalResponse
  ) as ApiPost | undefined;

  if (!original) {
    throw new Error('Post not found');
  }

  const copySlug = `${original.slug}-copy-${Date.now().toString().slice(-4)}`;

  await postsApi.create({
    title: `${original.title} (Copy)`,
    slug: copySlug,
    content: original.content ?? [],
    image: original.image ?? null,
    status: 'draft',
    categories: original.categories ?? [],
    metaDescription: original.metaDescription ?? '',
    focusKeyphrase: original.focusKeyphrase ?? '',
    canonicalUrl: null,
    ogImage: original.ogImage ?? original.image ?? null,
    seoScore: original.seoScore ?? 'needs_improvement',
    readability: original.readability ?? 'needs_improvement',
    isCornerstone: false,
  });
}

export default function PostsPageClient() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [publicationFilter, setPublicationFilter] = useState<'all' | 'live' | 'scheduled'>('all');
  const [authorFilter, setAuthorFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [seoFilter, setSeoFilter] = useState('all');
  const [readabilityFilter, setReadabilityFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [selectedPostSlug, setSelectedPostSlug] = useState<string | null>(null);
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();

  const queryParams = useMemo(() => {
    const params: Record<string, string> = {
      limit: '200',
    };

    if (statusFilter !== 'all') {
      params.status = statusFilter;
    }

    if (publicationFilter !== 'all') {
      params.publicationState = publicationFilter;
    }

    if (authorFilter !== 'all') {
      params.authorId = authorFilter;
    }

    if (categoryFilter !== 'all') {
      params.category = categoryFilter;
    }

    if (seoFilter !== 'all') {
      params.seoScore = seoFilter;
    }

    if (readabilityFilter !== 'all') {
      params.readability = readabilityFilter;
    }

    if (searchQuery) {
      params.q = searchQuery;
    }

    return params;
  }, [
    authorFilter,
    categoryFilter,
    publicationFilter,
    readabilityFilter,
    searchQuery,
    seoFilter,
    statusFilter,
  ]);

  const postsQuery = usePostsQuery(queryParams);

  const refreshPosts = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.posts.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  }, [queryClient]);

  const posts = useMemo(() => postsQuery.data?.posts ?? [], [postsQuery.data?.posts]);

  const authorOptions = useMemo(
    () =>
      Array.from(
        new Map(
          posts
            .filter(
              (post): post is ApiPost & { author: { id: string; name?: string | null } } =>
                typeof post.author !== 'string' && Boolean(post.author?.id)
            )
            .map((post) => [post.author.id, getAuthorName(post)])
        ).entries()
      ),
    [posts]
  );

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set(
          posts.flatMap((post) => post.categories ?? []).filter((category) => Boolean(category))
        )
      ).sort((left, right) => left.localeCompare(right)),
    [posts]
  );

  const paginatedPosts = useMemo(() => {
    const perPage = 12;
    const startIndex = (page - 1) * perPage;
    return posts.slice(startIndex, startIndex + perPage);
  }, [page, posts]);

  const selectedPost = useMemo(
    () => posts.find((post) => post.slug === selectedPostSlug) ?? null,
    [posts, selectedPostSlug]
  );

  const allSelectedOnPage =
    paginatedPosts.length > 0 && paginatedPosts.every((post) => selectedSlugs.includes(post.slug));

  const updatePostStatus = useCallback(
    async (slug: string, status: 'draft' | 'published' | 'trashed') => {
      try {
        await postsApi.update(slug, { status });
        toast('Post status updated.', 'success');
        await refreshPosts();
      } catch {
        toast('Failed to update post status.', 'error');
      }
    },
    [refreshPosts]
  );

  const bulkUpdateStatus = useCallback(
    async (status: 'draft' | 'published' | 'trashed') => {
      try {
        await Promise.all(selectedSlugs.map((slug) => postsApi.update(slug, { status })));
        toast('Bulk editorial action completed.', 'success');
        setSelectedSlugs([]);
        await refreshPosts();
      } catch {
        toast('Failed to update selected posts.', 'error');
      }
    },
    [refreshPosts, selectedSlugs]
  );

  const handleDuplicate = useCallback(
    async (post: ApiPost) => {
      try {
        await duplicatePost(post);
        toast('Post duplicated as a draft.', 'success');
        await refreshPosts();
      } catch {
        toast('Failed to duplicate post.', 'error');
      }
    },
    [refreshPosts]
  );

  const columns = useMemo<ColumnDef<ApiPost>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            checked={allSelectedOnPage}
            onCheckedChange={(value) => {
              setSelectedSlugs(value ? paginatedPosts.map((post) => post.slug) : []);
            }}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={selectedSlugs.includes(row.original.slug)}
            onCheckedChange={(value) => {
              setSelectedSlugs((current) =>
                value
                  ? Array.from(new Set([...current, row.original.slug]))
                  : current.filter((slug) => slug !== row.original.slug)
              );
            }}
          />
        ),
      },
      {
        header: 'Title',
        accessorKey: 'title',
        cell: ({ row }) => (
          <div className="flex min-w-[18rem] items-center gap-3">
            {row.original.image ? (
              <div className="relative h-14 w-14 overflow-hidden rounded-2xl border border-slate-200">
                <Image
                  src={row.original.image}
                  alt={row.original.title}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            ) : null}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate font-semibold text-slate-900">{row.original.title}</span>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>/{row.original.slug}</span>
                {row.original.date ? (
                  <span>
                    {getPublicationState(row.original) === 'scheduled' ? 'Scheduled ' : ''}
                    {formatDate(row.original.date)}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        ),
      },
      {
        header: 'Status',
        accessorKey: 'status',
        cell: ({ row }) => (
          <div className="flex flex-col gap-2">
            <Badge className={statusTone(row.original.status)} variant="outline">
              {row.original.status || 'draft'}
            </Badge>
            <Badge className={publicationTone(getPublicationState(row.original))} variant="outline">
              {getPublicationState(row.original)}
            </Badge>
          </div>
        ),
      },
      {
        header: 'Author',
        id: 'author',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-slate-900">{getAuthorName(row.original)}</span>
            <span className="text-xs text-slate-500">
              {row.original.categories?.slice(0, 2).join(', ') || 'Uncategorized'}
            </span>
          </div>
        ),
      },
      {
        header: 'Editorial Health',
        id: 'health',
        cell: ({ row }) => (
          <div className="flex flex-col gap-2">
            <Badge className={scoreTone(row.original.seoScore)} variant="outline">
              SEO: {row.original.seoScore || 'needs_improvement'}
            </Badge>
            <Badge className={scoreTone(row.original.readability)} variant="outline">
              Readability: {row.original.readability || 'needs_improvement'}
            </Badge>
          </div>
        ),
      },
      {
        header: 'Updated',
        accessorKey: 'updatedAt',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1 text-sm text-slate-600">
            <span>{formatDate(row.original.updatedAt ?? row.original.createdAt)}</span>
            <span className="text-xs text-slate-500">{row.original.views ?? 0} views</span>
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelectedPostSlug(row.original.slug)}
            >
              Open
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link href={`/admin/add-post?slug=${row.original.slug}`}>Edit</Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void handleDuplicate(row.original);
              }}
            >
              Duplicate
            </Button>
          </div>
        ),
      },
    ],
    [allSelectedOnPage, handleDuplicate, paginatedPosts, selectedSlugs]
  );

  if (postsQuery.isPending) {
    return <AdminLoadingState label="Loading posts..." />;
  }

  if (postsQuery.error) {
    return (
      <AdminErrorState
        title="Editorial inventory unavailable"
        message="The admin post list could not be loaded."
        onRetry={() => {
          void refreshPosts();
        }}
      />
    );
  }

  return (
    <>
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="Editorial Operations"
          description="Manage drafts, publishing readiness, and search visibility from a single admin table."
          meta={
            <>
              <Badge variant="secondary">{posts.length} posts in current query</Badge>
              {searchQuery ? <Badge variant="outline">Search: {searchQuery}</Badge> : null}
            </>
          }
          actions={
            <>
              <Button variant="outline" asChild>
                <Link href="/blog" target="_blank">
                  <ExternalLink data-icon="inline-start" />
                  Public blog
                </Link>
              </Button>
              <Button asChild>
                <Link href="/admin/add-post">
                  <FilePenLine data-icon="inline-start" />
                  New post
                </Link>
              </Button>
            </>
          }
        />

        <AdminStatsStrip
          items={[
            {
              label: 'Published',
              value: posts.filter((post) => getPublicationState(post) === 'live').length,
              icon: BookOpen,
              hint: 'Posts currently live on the site',
            },
            {
              label: 'Scheduled',
              value: posts.filter((post) => getPublicationState(post) === 'scheduled').length,
              icon: Sparkles,
              hint: 'Posts queued for a future publish date',
            },
            {
              label: 'Drafts',
              value: posts.filter((post) => getPublicationState(post) === 'draft').length,
              icon: FileText,
              hint: 'Editorial work still in progress',
            },
            {
              label: 'SEO watchlist',
              value: posts.filter((post) => (post.seoScore || 'needs_improvement') !== 'good')
                .length,
              icon: Search,
              hint: 'Posts that still need search optimization',
            },
            {
              label: 'Readability watchlist',
              value: posts.filter((post) => (post.readability || 'needs_improvement') !== 'good')
                .length,
              icon: Sparkles,
              hint: 'Posts with weak readability signals',
            },
          ]}
          className="xl:grid-cols-5 2xl:grid-cols-5"
        />

        <AdminFiltersBar>
          <Select
            value={statusFilter}
            onValueChange={(value) => {
              setPage(1);
              setStatusFilter(value);
            }}
          >
            <SelectTrigger className="w-[11rem]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="trashed">Trashed</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={publicationFilter}
            onValueChange={(value: 'all' | 'live' | 'scheduled') => {
              setPage(1);
              setPublicationFilter(value);
            }}
          >
            <SelectTrigger className="w-[12rem]">
              <SelectValue placeholder="Publication state" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All publication states</SelectItem>
                <SelectItem value="live">Live now</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={authorFilter}
            onValueChange={(value) => {
              setPage(1);
              setAuthorFilter(value);
            }}
          >
            <SelectTrigger className="w-[12rem]">
              <SelectValue placeholder="Author" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All authors</SelectItem>
                {authorOptions.map(([id, name]) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={categoryFilter}
            onValueChange={(value) => {
              setPage(1);
              setCategoryFilter(value);
            }}
          >
            <SelectTrigger className="w-[12rem]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All categories</SelectItem>
                {categoryOptions.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={seoFilter}
            onValueChange={(value) => {
              setPage(1);
              setSeoFilter(value);
            }}
          >
            <SelectTrigger className="w-[11rem]">
              <SelectValue placeholder="SEO score" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All SEO scores</SelectItem>
                <SelectItem value="good">Good</SelectItem>
                <SelectItem value="ok">OK</SelectItem>
                <SelectItem value="needs_improvement">Needs work</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={readabilityFilter}
            onValueChange={(value) => {
              setPage(1);
              setReadabilityFilter(value);
            }}
          >
            <SelectTrigger className="w-[12rem]">
              <SelectValue placeholder="Readability" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All readability</SelectItem>
                <SelectItem value="good">Good</SelectItem>
                <SelectItem value="ok">OK</SelectItem>
                <SelectItem value="needs_improvement">Needs work</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </AdminFiltersBar>

        <AdminBulkActionsBar
          count={selectedSlugs.length}
          label={`${selectedSlugs.length} post${selectedSlugs.length === 1 ? '' : 's'} selected`}
          onClear={() => setSelectedSlugs([])}
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void bulkUpdateStatus('published')}
              >
                Publish selected
              </Button>
              <Button size="sm" variant="outline" onClick={() => void bulkUpdateStatus('draft')}>
                Move to draft
              </Button>
              <Button size="sm" variant="outline" onClick={() => void bulkUpdateStatus('trashed')}>
                Trash selected
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  exportCSV(
                    'posts.csv',
                    ['Title', 'Slug', 'Status', 'Author', 'SEO', 'Readability', 'Updated'],
                    posts
                      .filter((post) => selectedSlugs.includes(post.slug))
                      .map((post) => [
                        post.title,
                        post.slug,
                        post.status || '',
                        getAuthorName(post),
                        post.seoScore || '',
                        post.readability || '',
                        formatDate(post.updatedAt ?? post.createdAt),
                      ])
                  );
                }}
              >
                <Download data-icon="inline-start" />
                Export selected
              </Button>
            </>
          }
        />

        <Card>
          <CardContent className="p-0">
            <AdminDataTable
              columns={columns}
              data={paginatedPosts}
              emptyMessage="No posts match the current editorial filters."
            />
            <PaginationBar page={page} total={posts.length} perPage={12} onPageChange={setPage} />
          </CardContent>
        </Card>
      </section>

      <AdminEntityDrawer
        open={Boolean(selectedPost)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedPostSlug(null);
          }
        }}
        title={selectedPost?.title || 'Editorial detail'}
        description={selectedPost ? `/${selectedPost.slug}` : undefined}
        footer={
          selectedPost ? (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  void updatePostStatus(
                    selectedPost.slug,
                    selectedPost.status === 'published' ? 'draft' : 'published'
                  );
                }}
              >
                {selectedPost.status === 'published' ? 'Move to draft' : 'Publish'}
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/admin/add-post?slug=${selectedPost.slug}`}>Open editor</Link>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  void updatePostStatus(selectedPost.slug, 'trashed');
                }}
              >
                Trash
              </Button>
            </>
          ) : null
        }
      >
        {selectedPost ? (
          <div className="flex flex-col gap-6">
            {selectedPost.image ? (
              <div className="relative h-56 overflow-hidden rounded-3xl border border-slate-200">
                <Image
                  src={selectedPost.image}
                  alt={selectedPost.title}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            ) : null}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Publishing</h3>
                <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                  <span>Status: {selectedPost.status || 'draft'}</span>
                  <span>Publication state: {getPublicationState(selectedPost)}</span>
                  <span>Published date: {formatDate(selectedPost.date)}</span>
                  <span>
                    Last updated: {formatDate(selectedPost.updatedAt ?? selectedPost.createdAt)}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Discovery</h3>
                <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                  <span>SEO score: {selectedPost.seoScore || 'needs_improvement'}</span>
                  <span>Readability: {selectedPost.readability || 'needs_improvement'}</span>
                  <span>Categories: {selectedPost.categories?.join(', ') || 'Uncategorized'}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Engagement</h3>
                <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                  <span>Views: {selectedPost.views ?? 0}</span>
                  <span>Outgoing links: {selectedPost.outgoingLinks ?? 0}</span>
                  <span>Incoming links: {selectedPost.incomingLinks ?? 0}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Ownership</h3>
                <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                  <span>Author: {getAuthorName(selectedPost)}</span>
                  <span>Slug: /{selectedPost.slug}</span>
                  <span>Meta description: {selectedPost.metaDescription || 'Not set'}</span>
                  <span>Canonical: {selectedPost.canonicalUrl || 'Default blog URL'}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-900">Editorial notes</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Focus keyphrase: {selectedPost.focusKeyphrase || 'Not set'}
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                OG image: {selectedPost.ogImage || selectedPost.image || 'Not set'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <Link
                  href={
                    isPubliclyVisible(selectedPost)
                      ? `/blog/${selectedPost.slug}`
                      : `/blog/${selectedPost.slug}?preview=1`
                  }
                  target="_blank"
                >
                  <ExternalLink data-icon="inline-start" />
                  {isPubliclyVisible(selectedPost)
                    ? 'Open public page'
                    : 'Preview unpublished page'}
                </Link>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  void handleDuplicate(selectedPost);
                }}
              >
                Duplicate as draft
              </Button>
            </div>
          </div>
        ) : null}
      </AdminEntityDrawer>
    </>
  );
}
