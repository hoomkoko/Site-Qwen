'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Edit3, Trash2, Copy, ChevronLeft, ChevronRight } from 'lucide-react';
import { matchesSearch } from './AdminScreenUtils';
import { postsApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface PostsScreenProps {
  posts: any[];
  searchQuery: string;
  onReload: () => void;
}

async function duplicatePost(slug: string) {
  const original = await postsApi.get(slug);
  const post = original.post || original;
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = post;
  await postsApi.create({ ...rest, title: post.title + ' (Copy)', slug: post.slug + '-copy' });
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
      <div className="screen-header row">
        <div>
          <h1>Blog Management</h1>
          <p>Manage posts, pages, and SEO.</p>
        </div>
        <Link href="/admin/add-post" className="btn btn-primary">
          <Plus size={16} /> Add New Post
        </Link>
      </div>

      <div className="post-tabs">
        {(['all', 'published', 'draft', 'trashed'] as const).map((st) => (
          <button
            key={st}
            className={`tab-btn ${statusFilter === st ? 'active' : ''}`}
            onClick={() => {
              setStatusFilter(st);
              setPage(0);
            }}
          >
            {st.charAt(0).toUpperCase() + st.slice(1)}
            <span className="count">{statusCounts[st]}</span>
          </button>
        ))}
      </div>

      <div className="data-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Author</th>
                <th>Status</th>
                <th>Date</th>
                <th>SEO</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((post: any) => (
                <tr key={post.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {post.image && (
                        <Image
                          src={post.image}
                          alt=""
                          width={50}
                          height={50}
                          style={{ borderRadius: 10, objectFit: 'cover' }}
                          unoptimized
                        />
                      )}
                      <div>
                        <strong>{post.title}</strong>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>/{post.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td>{post.author}</td>
                  <td>
                    <strong>{post.status?.toUpperCase()}</strong>
                  </td>
                  <td>{post.date}</td>
                  <td>
                    <span className={`seo-badge ${post.seo_score || 'needs_improvement'}`}>
                      {(post.seo_score || 'N/A').toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <div className="action-btns">
                      <Link
                        href={`/admin/add-post?slug=${post.slug}`}
                        className="btn-icon"
                        title="Edit"
                      >
                        <Edit3 size={16} />
                      </Link>
                      <button
                        className="btn-icon"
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
                      </button>
                      <button
                        className="btn-icon delete"
                        title="Trash"
                        onClick={() => trashPost(post.slug)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>
                    No posts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div
            style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', padding: '1rem' }}
          >
            <button
              className="btn-icon"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <span style={{ padding: '8px 12px', fontSize: '0.85rem' }}>
              {page + 1} / {totalPages}
            </span>
            <button
              className="btn-icon"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
