'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Star, MessageSquare, Trash2, X as XIcon, Link as LinkIcon } from 'lucide-react';
import { PaginationBar, matchesSearch } from './AdminScreenUtils';
import { reviewsApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  reviews: any[];
  tours: any[];
  reviewPage: number;
  reviewTotal: number;
  searchQuery: string;
  onPageChange: (p: number) => void;
  onDelete: (id: string, name: string) => void;
  onReload: () => void;
}

const FILTER_TABS = ['all', 'approved', 'pending', 'featured'] as const;

export default function ReviewsScreen({
  reviews, tours, reviewPage, reviewTotal, searchQuery,
  onPageChange, onDelete, onReload,
}: Props) {
  const [tab, setTab] = useState<string>('all');
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const openReply = (r: any) => { setReplyId(r.id); setReplyText(r.adminReply || ''); };

  const submitReply = async () => {
    if (!replyId) return;
    try {
      await reviewsApi.update(replyId, { adminReply: replyText });
      toast('Reply posted', 'success');
      setReplyId(null);
      onReload();
    } catch { toast('Failed to post reply', 'error'); }
  };

  const toggleFeatured = async (r: any) => {
    try {
      await reviewsApi.update(r.id, { isFeatured: !r.isFeatured });
      toast(r.isFeatured ? 'Removed from homepage' : 'Featured on homepage', 'success');
      onReload();
    } catch { toast('Failed', 'error'); }
  };

  const toggleApproved = async (r: any) => {
    const newStatus = r.status === 'approved' ? 'pending' : 'approved';
    try {
      await reviewsApi.update(r.id, { status: newStatus });
      toast(`Review ${newStatus}`, 'success');
      onReload();
    } catch { toast('Failed', 'error'); }
  };

  let filtered = reviews.filter((r: any) =>
    matchesSearch((r.user?.name || '') + (r.content || ''), searchQuery)
  );
  if (tab === 'approved') filtered = filtered.filter((r: any) => r.status === 'approved');
  if (tab === 'pending') filtered = filtered.filter((r: any) => r.status === 'pending');
  if (tab === 'featured') filtered = filtered.filter((r: any) => r.isFeatured);

  return (
    <section>
      <div className="screen-header">
        <h1>Customer Reviews</h1>
        <p>{reviewTotal} total - {reviews.filter((r: any) => r.isFeatured).length} featured on homepage</p>
      </div>

      <div className="post-tabs">
        {FILTER_TABS.map(t => (
          <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
            <span className="count">
              {t === 'all' ? reviews.length
                : t === 'featured' ? reviews.filter((r: any) => r.isFeatured).length
                : reviews.filter((r: any) => r.status === t).length}
            </span>
          </button>
        ))}
      </div>

      <div className="data-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Tour</th><th>Customer</th><th>Rating</th>
                <th>Review</th><th>Date</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r: any) => {
                const tour = tours.find((t: any) => t.id === r.tourId);
                return (
                  <tr key={r.id}>
                    <td style={{ minWidth: 160 }}>
                      <strong style={{ fontSize: '0.875rem' }}>
                        {tour?.title || r.tour?.title || 'Deleted Tour'}
                      </strong>
                      {(tour || r.tour) && (
                        <Link href={`/tours/${tour?.slug || r.tour?.slug || r.tourId}`} target="_blank"
                          style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem',
                            color: 'var(--admin-primary)', textDecoration: 'none', marginTop: 4 }}>
                          <LinkIcon size={11} /> View Tour
                        </Link>
                      )}
                    </td>
                    <td>
                      <strong style={{ fontSize: '0.875rem' }}>{r.user?.name || 'Anonymous'}</strong>
                      {r.verified && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--admin-success)', marginTop: 2 }}>
                          Verified booking
                        </div>
                      )}
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', background: '#fffbeb',
                        color: '#d97706', padding: '2px 8px', borderRadius: 12,
                        fontSize: '0.85rem', fontWeight: 700, border: '1px solid #fde68a' }}>
                        {r.overallRating} <Star size={11} fill="currentColor" style={{ marginLeft: 4 }} />
                      </span>
                    </td>
                    <td style={{ maxWidth: 320 }}>
                      <p style={{ fontSize: '0.875rem', color: '#475569', lineHeight: 1.5, margin: 0 }}>
                        {r.content}
                      </p>
                      {r.adminReply && (
                        <div style={{ marginTop: 6, fontSize: '0.75rem', color: 'var(--admin-primary)',
                          fontWeight: 600, fontStyle: 'italic' }}>
                          Admin replied
                        </div>
                      )}
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: 'var(--admin-muted)' }}>
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '-'}
                      <div style={{ marginTop: 4 }}>
                        <span style={{
                          padding: '2px 7px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 700,
                          background: r.status === 'approved' ? '#dcfce7' : '#fef3c7',
                          color: r.status === 'approved' ? '#166534' : '#92400e',
                        }}>
                          {(r.status || 'pending').toUpperCase()}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="action-btns">
                        <button className="btn-icon" title={r.isFeatured ? 'Remove from homepage' : 'Feature on homepage'}
                          onClick={() => toggleFeatured(r)}
                          style={{ background: r.isFeatured ? '#fef3c7' : undefined, color: r.isFeatured ? '#d97706' : undefined }}>
                          <Star size={15} fill={r.isFeatured ? 'currentColor' : 'none'} />
                        </button>
                        <button className="btn-icon" title={r.status === 'approved' ? 'Unpublish' : 'Approve'}
                          onClick={() => toggleApproved(r)}
                          style={{ background: r.status === 'approved' ? '#dcfce7' : undefined,
                            color: r.status === 'approved' ? '#166534' : undefined }}>
                          OK
                        </button>
                        <button className="btn-icon" title="Reply" style={{ color: 'var(--admin-primary)' }}
                          onClick={() => openReply(r)}>
                          <MessageSquare size={15} />
                        </button>
                        <button className="btn-icon delete" onClick={() => onDelete(r.id, r.user?.name || 'Anonymous')}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && <tr><td colSpan={6} className="empty-state">No reviews found.</td></tr>}
            </tbody>
          </table>
        </div>
        <PaginationBar page={reviewPage} total={reviewTotal} perPage={20} onPageChange={onPageChange} />
      </div>

      {/* Reply Modal */}
      {replyId && (
        <div className="modal-overlay" onClick={() => setReplyId(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Reply to Review</h2>
              <button className="btn-icon" onClick={() => setReplyId(null)}><XIcon size={18} /></button>
            </div>
            <div style={{ padding: '1.5rem 2rem' }}>
              <p style={{ color: 'var(--admin-muted)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                Your reply appears publicly on the tour page as "SeaLand Trip".
              </p>
              <textarea value={replyText} onChange={e => setReplyText(e.target.value)} rows={5}
                placeholder="Thank you for joining our tour! We are glad you enjoyed..."
                style={{ width: '100%', padding: '1rem', borderRadius: 12,
                  border: '1px solid var(--admin-border)', resize: 'vertical', fontFamily: 'inherit',
                  fontSize: '0.875rem' }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
                <button className="btn btn-ghost" onClick={() => setReplyId(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={submitReply}>Post Reply</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
