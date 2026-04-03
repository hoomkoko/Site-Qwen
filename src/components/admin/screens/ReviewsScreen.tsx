'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Star, MessageSquare, Trash2, X as XIcon, Link as LinkIcon } from 'lucide-react';
import { PaginationBar, matchesSearch } from './AdminScreenUtils';
import { reviewsApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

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
  reviews,
  tours,
  reviewPage,
  reviewTotal,
  searchQuery,
  onPageChange,
  onDelete,
  onReload,
}: Props) {
  const [tab, setTab] = useState<string>('all');
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const openReply = (r: any) => {
    setReplyId(r.id);
    setReplyText(r.adminReply || '');
  };

  const submitReply = async () => {
    if (!replyId) return;
    try {
      await reviewsApi.update(replyId, { adminReply: replyText });
      toast('Reply posted', 'success');
      setReplyId(null);
      onReload();
    } catch {
      toast('Failed to post reply', 'error');
    }
  };

  const toggleFeatured = async (r: any) => {
    try {
      await reviewsApi.update(r.id, { isFeatured: !r.isFeatured });
      toast(r.isFeatured ? 'Removed from homepage' : 'Featured on homepage', 'success');
      onReload();
    } catch {
      toast('Failed', 'error');
    }
  };

  const toggleApproved = async (r: any) => {
    const newStatus = r.status === 'approved' ? 'pending' : 'approved';
    try {
      await reviewsApi.update(r.id, { status: newStatus });
      toast(`Review ${newStatus}`, 'success');
      onReload();
    } catch {
      toast('Failed', 'error');
    }
  };

  let filtered = reviews.filter((r: any) =>
    matchesSearch((r.user?.name || '') + (r.content || ''), searchQuery)
  );
  if (tab === 'approved') filtered = filtered.filter((r: any) => r.status === 'approved');
  if (tab === 'pending') filtered = filtered.filter((r: any) => r.status === 'pending');
  if (tab === 'featured') filtered = filtered.filter((r: any) => r.isFeatured);

  return (
    <section>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Customer Reviews</h1>
        <p className="mt-1 text-sm text-slate-500">
          {reviewTotal} total — {reviews.filter((r: any) => r.isFeatured).length} featured on
          homepage
        </p>
      </div>

      <div className="mb-4 flex flex-wrap gap-1">
        {FILTER_TABS.map((t) => {
          const count =
            t === 'all'
              ? reviews.length
              : t === 'featured'
                ? reviews.filter((r: any) => r.isFeatured).length
                : reviews.filter((r: any) => r.status === t).length;
          return (
            <button
              key={t}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${tab === t ? 'border-teal-300 bg-teal-50 text-teal-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
              onClick={() => setTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${tab === t ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-500'}`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
      {/* Reply Modal */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  {['Tour', 'Customer', 'Rating', 'Review', 'Date', 'Actions'].map((h) => (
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
                {filtered.map((r: any) => {
                  const tour = tours.find((t: any) => t.id === r.tourId);
                  return (
                    <tr key={r.id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3" style={{ minWidth: 160 }}>
                        <span className="font-semibold text-slate-800">
                          {tour?.title || r.tour?.title || 'Deleted Tour'}
                        </span>
                        {(tour || r.tour) && (
                          <Link
                            href={`/tours/${tour?.slug || r.tour?.slug || r.tourId}`}
                            target="_blank"
                            className="mt-1 flex items-center gap-1 text-xs text-teal-600 hover:underline"
                          >
                            <LinkIcon size={11} /> View Tour
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-800">
                          {r.user?.name || 'Anonymous'}
                        </span>
                        {r.verified && (
                          <div className="mt-0.5 text-xs text-green-600">Verified booking</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-sm font-bold text-amber-600">
                          {r.overallRating} <Star size={11} fill="currentColor" />
                        </span>
                      </td>
                      <td className="px-4 py-3" style={{ maxWidth: 320 }}>
                        <p className="text-sm leading-relaxed text-slate-600">{r.content}</p>
                        {r.adminReply && (
                          <div className="mt-1 text-xs font-semibold text-teal-600 italic">
                            Admin replied
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        <div className="whitespace-nowrap">
                          {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '-'}
                        </div>
                        <span
                          className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${r.status === 'approved' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}
                        >
                          {(r.status || 'pending').toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className={`size-8 ${r.isFeatured ? 'bg-amber-50 text-amber-600' : ''}`}
                            title={r.isFeatured ? 'Remove from homepage' : 'Feature on homepage'}
                            onClick={() => toggleFeatured(r)}
                          >
                            <Star size={15} fill={r.isFeatured ? 'currentColor' : 'none'} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={`size-8 text-xs font-bold ${r.status === 'approved' ? 'bg-green-50 text-green-700' : 'text-slate-500'}`}
                            title={r.status === 'approved' ? 'Unpublish' : 'Approve'}
                            onClick={() => toggleApproved(r)}
                          >
                            OK
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-teal-600"
                            title="Reply"
                            onClick={() => openReply(r)}
                          >
                            <MessageSquare size={15} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-red-500 hover:bg-red-50 hover:text-red-700"
                            onClick={() => onDelete(r.id, r.user?.name || 'Anonymous')}
                          >
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                      No reviews found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={reviewPage}
            total={reviewTotal}
            perPage={20}
            onPageChange={onPageChange}
          />
        </CardContent>
      </Card>
      {replyId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setReplyId(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-800">Reply to Review</h2>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => setReplyId(null)}
              >
                <XIcon size={18} />
              </Button>
            </div>
            <div className="p-6">
              <p className="mb-4 text-sm text-slate-500">
                Your reply appears publicly on the tour page as "SeaLand Trip".
              </p>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                rows={5}
                placeholder="Thank you for joining our tour! We are glad you enjoyed..."
                className="w-full resize-y rounded-xl border border-slate-200 p-4 font-[inherit] text-sm outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-400"
              />
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setReplyId(null)}>
                  Cancel
                </Button>
                <Button onClick={submitReply}>Post Reply</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
