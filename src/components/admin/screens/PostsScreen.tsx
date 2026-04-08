'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Edit3, Trash2, Copy, ChevronLeft, ChevronRight } from 'lucide-react';
import { matchesSearch } from './AdminScreenUtils';
import { postsApi, ApiPost } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface PostsScreenProps {
  posts: any[];
  searchQuery: string;
  onReload: () => void;
}

async function duplicatePost(slug: string) {
  const original = await postsApi.get(slug, { preview: '1' });
  const post = (
    typeof original === 'object' && original !== null && 'post' in original
      ? original.post
      : original
  ) as ApiPost | undefined;
  if (!post || !post.slug) throw new Error('Post not found');
  const { id, createdAt, updatedAt, ...rest } = post;
  void id;
  void createdAt;
  void updatedAt;
  await postsApi.create({
    ...rest,
    canonicalUrl: null,
    ogImage: post.ogImage || post.image || null,
    title: post.title + ' (Copy)',
    slug: post.slug + '-copy',
  });
}

export default function PostsScreen({ posts, searchQuery, onReload }: PostsScreenProps) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(0);

  const trashPost = async (slug: string) => {
    try {
      await postsApi.delete(slug);
      toast('Post moved to trash', 'success');
      onReload();
    } catch {
      toast('Failed to trash post', 'error');
    }
  };

  const statusCounts = {
    all: posts.length,
    published: posts.filter((p: any) => p.status === 'published').length,
    draft: posts.filter((p: any) => p.status === 'draft').length,
    trashed: posts.filter((p: any) => p.status === 'trashed').length,
  };

  let filtered = posts.filter((p: any) => matchesSearch(p.title + (p.author || ''), searchQuery));
  if (statusFilter !== 'all') filtered = filtered.filter((p: any) => p.status === statusFilter);

  const PER_PAGE = 10;
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice(page * PER_PAGE, (page + 1) * PER_PAGE);

  return (
    <section>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Blog Management</h1>
          <p className="mt-1 text-sm text-slate-500">Manage posts, pages, and SEO.</p>
        </div>
        <Button asChild>
          <Link href="/admin/add-post">
            <Plus size={16} /> Add New Post
          </Link>
        </Button>
      </div>
      <div className="mb-4 flex flex-wrap gap-1">
        {(['all', 'published', 'draft', 'trashed'] as const).map((st) => (
          <button
            key={st}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === st
                ? 'border-teal-300 bg-teal-50 text-teal-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
            onClick={() => {
              setStatusFilter(st);
              setPage(0);
            }}
          >
            {st.charAt(0).toUpperCase() + st.slice(1)}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${statusFilter === st ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-500'}`}
            >
              {statusCounts[st]}
            </span>
          </button>
        ))}
      </div>
      );
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  {['Title', 'Author', 'Status', 'Date', 'SEO', 'Actions'].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map((post: any) => {
                  const seo = post.seo_score || 'needs_improvement';
                  const seoCls =
                    seo === 'good'
                      ? 'bg-green-50 text-green-700'
                      : seo === 'excellent'
                        ? 'bg-teal-50 text-teal-700'
                        : 'bg-amber-50 text-amber-700';
                  return (
                    <tr key={post.id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {post.image && (
                            <Image
                              src={post.image}
                              alt=""
                              width={44}
                              height={44}
                              className="rounded-xl object-cover"
                              unoptimized
                            />
                          )}
                          <div>
                            <span className="font-semibold text-slate-800">{post.title}</span>
                            <div className="text-xs text-slate-400">/{post.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{post.author}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">
                        {post.status?.toUpperCase()}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{post.date}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${seoCls}`}>
                          {(post.seo_score || 'N/A').toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title="Edit"
                            asChild
                          >
                            <Link href={`/admin/add-post?slug=${post.slug}`}>
                              <Edit3 size={16} />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title="Duplicate"
                            onClick={async () => {
                              try {
                                await duplicatePost(post.slug);
                                toast('Post duplicated!', 'success');
                                onReload();
                              } catch {
                                toast('Failed to duplicate post', 'error');
                              }
                            }}
                          >
                            <Copy size={16} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-red-500 hover:bg-red-50 hover:text-red-700"
                            title="Trash"
                            onClick={() => trashPost(post.slug)}
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                      No posts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 border-t px-4 py-3">
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft size={16} />
              </Button>
              <span className="text-sm text-slate-600">
                {page + 1} / {totalPages}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight size={16} />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
