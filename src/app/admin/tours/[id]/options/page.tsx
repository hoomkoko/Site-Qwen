'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import { getCsrfToken } from '@/lib/api-client';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  GripVertical,
  Star,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface TourOption {
  id: string;
  tourId: string;
  title: string;
  description: string | null;
  price: number;
  originalPrice: number | null;
  discountPct: number | null;
  isPopular: boolean;
  greetingLang: string | null;
  meetingPoint: string | null;
  cancellationHrs: number | null;
  reserveNowPay: boolean;
  sortOrder: number;
}

const emptyOption = (): Omit<TourOption, 'id' | 'tourId'> => ({
  title: '',
  description: null,
  price: 0,
  originalPrice: null,
  discountPct: null,
  isPopular: false,
  greetingLang: null,
  meetingPoint: null,
  cancellationHrs: null,
  reserveNowPay: true,
  sortOrder: 0,
});

async function apiFetch<T = any>(url: string, options?: RequestInit): Promise<T> {
  const csrfToken = getCsrfToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
  };
  const res = await fetch(url, { ...options, headers, credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export default function TourOptionsPage() {
  const { id: tourId } = useParams<{ id: string }>();
  const { user, isAdmin, loading } = useAuth();

  const [options, setOptions] = useState<TourOption[]>([]);
  const [fetching, setFetching] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [draft, setDraft] = useState<Omit<TourOption, 'id' | 'tourId'>>(emptyOption());
  const [saving, setSaving] = useState(false);
  const [tourTitle, setTourTitle] = useState('');

  const fetchOptions = useCallback(async () => {
    try {
      const data = await apiFetch<TourOption[]>(`/api/admin/tours/${tourId}/options`);
      setOptions(data);
    } catch {
      toast('Failed to load options', 'error');
    } finally {
      setFetching(false);
    }
  }, [tourId]);

  useEffect(() => {
    if (!loading && user && isAdmin) {
      fetchOptions();
      fetch(`/api/tours/${tourId}`, { credentials: 'include' })
        .then((r) => r.json())
        .then((d) => {
          if (d.title) setTourTitle(d.title);
        })
        .catch(() => {});
    }
  }, [loading, user, isAdmin, fetchOptions, tourId]);

  const handleCreate = async (pendingDraft: Omit<TourOption, 'id' | 'tourId'>) => {
    if (!pendingDraft.title.trim()) {
      toast('Title is required', 'warning');
      return;
    }
    setSaving(true);
    try {
      await apiFetch(`/api/admin/tours/${tourId}/options`, {
        method: 'POST',
        body: JSON.stringify(pendingDraft),
      });
      toast('Option created', 'success');
      setShowNew(false);
      setDraft(emptyOption());
      await fetchOptions();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Failed to create', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (opt: TourOption) => {
    setSaving(true);
    try {
      const { id, tourId: _tid, ...data } = opt;
      await apiFetch(`/api/admin/tours/${tourId}/options/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      toast('Option updated', 'success');
      setEditingId(null);
      await fetchOptions();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Failed to update', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (optionId: string) => {
    if (!confirm('Delete this option?')) return;
    try {
      await apiFetch(`/api/admin/tours/${tourId}/options/${optionId}`, { method: 'DELETE' });
      toast('Option deleted', 'success');
      await fetchOptions();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Failed to delete', 'error');
    }
  };

  const moveOption = async (idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= options.length) return;
    const a = options[idx];
    const b = options[swapIdx];
    try {
      await Promise.all([
        apiFetch(`/api/admin/tours/${tourId}/options/${a.id}`, {
          method: 'PUT',
          body: JSON.stringify({ sortOrder: b.sortOrder }),
        }),
        apiFetch(`/api/admin/tours/${tourId}/options/${b.id}`, {
          method: 'PUT',
          body: JSON.stringify({ sortOrder: a.sortOrder }),
        }),
      ]);
      await fetchOptions();
    } catch {
      toast('Failed to reorder', 'error');
    }
  };

  if (loading || !user || !isAdmin) return null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-700">
      <header className="sticky top-0 z-[100] flex items-center justify-between gap-4 border-b border-slate-100 bg-white/90 px-8 py-5 backdrop-blur-md">
        <div className="flex items-center gap-5">
          <Link
            href={`/admin/add-tour?id=${tourId}`}
            className="flex size-[42px] shrink-0 items-center justify-center rounded-[14px] border border-slate-200 bg-white text-slate-600 transition-all hover:bg-slate-50 hover:text-teal-600"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1>Tour Options</h1>
            {tourTitle && (
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>{tourTitle}</span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-teal-700"
            onClick={() => {
              setShowNew(true);
              setDraft({ ...emptyOption(), sortOrder: options.length });
            }}
          >
            <Plus size={16} /> Add Option
          </button>
        </div>
      </header>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '2.5rem 1rem 5rem' }}>
        {fetching ? (
          <p style={{ textAlign: 'center', color: '#64748b', padding: '4rem 0' }}>
            Loading options…
          </p>
        ) : (
          <>
            {options.length === 0 && !showNew && (
              <div style={{ textAlign: 'center', padding: '4rem 0', color: '#64748b' }}>
                <p style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>
                  No options defined for this tour yet.
                </p>
                <button
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-teal-700 disabled:opacity-50"
                  onClick={() => {
                    setShowNew(true);
                    setDraft(emptyOption());
                  }}
                >
                  <Plus size={16} /> Create First Option
                </button>
              </div>
            )}

            {/* Options List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {options.map((opt, idx) => (
                <div
                  key={opt.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-slate-300 hover:shadow-md"
                  style={{ flexDirection: 'column', alignItems: 'stretch' }}
                >
                  {editingId === opt.id ? (
                    <OptionForm
                      data={opt}
                      saving={saving}
                      onSave={(updated) => handleUpdate({ ...opt, ...updated })}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div className="flex items-center gap-3.5">
                        <GripVertical size={18} style={{ color: '#cbd5e1' }} />
                        <div>
                          <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {opt.title}
                            {opt.isPopular && (
                              <Star size={14} style={{ color: '#f59e0b', fill: '#f59e0b' }} />
                            )}
                          </strong>
                          <span>
                            ₺{opt.price.toFixed(2)}
                            {opt.originalPrice != null && (
                              <>
                                {' '}
                                <s style={{ color: '#94a3b8' }}>₺{opt.originalPrice.toFixed(2)}</s>
                              </>
                            )}
                            {opt.discountPct != null && opt.discountPct > 0 && (
                              <span style={{ color: '#16a34a', fontWeight: 700, marginLeft: 6 }}>
                                -{opt.discountPct}%
                              </span>
                            )}
                            {' · Sort: '}
                            {opt.sortOrder}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2" style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          className="flex size-[38px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                          title="Move up"
                          onClick={() => moveOption(idx, -1)}
                          disabled={idx === 0}
                        >
                          <ChevronUp size={16} />
                        </button>
                        <button
                          className="flex size-[38px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                          title="Move down"
                          onClick={() => moveOption(idx, 1)}
                          disabled={idx === options.length - 1}
                        >
                          <ChevronDown size={16} />
                        </button>
                        <button
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                          style={{ fontSize: '0.8rem' }}
                          onClick={() => setEditingId(opt.id)}
                        >
                          Edit
                        </button>
                        <button
                          className="flex size-[38px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                          title="Delete"
                          onClick={() => handleDelete(opt.id)}
                          style={{ color: '#ef4444' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* New Option Form */}
            {showNew && (
              <div
                className="rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-slate-300 hover:shadow-md"
                style={{ marginTop: '1rem', flexDirection: 'column', alignItems: 'stretch' }}
              >
                <h3
                  style={{
                    margin: '0 0 1rem',
                    fontWeight: 700,
                    fontSize: '1.1rem',
                    color: '#1e293b',
                  }}
                >
                  New Option
                </h3>
                <OptionForm
                  data={draft}
                  saving={saving}
                  onSave={handleCreate}
                  onCancel={() => setShowNew(false)}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ── Option Form ── */
function OptionForm({
  data,
  saving,
  onSave,
  onCancel,
}: {
  data: Omit<TourOption, 'id' | 'tourId'> | TourOption;
  saving: boolean;
  onSave: (d: Omit<TourOption, 'id' | 'tourId'>) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({ ...data });
  const set = (k: string, v: unknown) => setForm((prev) => ({ ...prev, [k]: v }));

  const submit = () => {
    const { ...rest } = form;
    // strip id/tourId if present
    const out = { ...rest } as Omit<TourOption, 'id' | 'tourId'> &
      Partial<Pick<TourOption, 'id' | 'tourId'>>;
    delete out.id;
    delete out.tourId;
    onSave(out);
  };

  return (
    <div>
      <div className="mb-6 grid grid-cols-2 gap-6">
        <div className="relative col-span-full">
          <label className="mb-1.5 block text-sm font-bold text-slate-700">Title *</label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="e.g., Standard Tour"
          />
        </div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-6">
        <div className="relative col-span-full">
          <label className="mb-1.5 block text-sm font-bold text-slate-700">Description</label>
          <textarea
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            rows={3}
            value={form.description ?? ''}
            onChange={(e) => set('description', e.target.value || null)}
            placeholder="Option description"
          />
        </div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-6">
        <div className="relative">
          <label className="mb-1.5 block text-sm font-bold text-slate-700">Price (₺) *</label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            type="number"
            min={0}
            step={0.01}
            value={form.price}
            onChange={(e) => set('price', parseFloat(e.target.value) || 0)}
          />
        </div>
        <div className="relative">
          <label className="mb-1.5 block text-sm font-bold text-slate-700">
            Original Price (₺)
          </label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            type="number"
            min={0}
            step={0.01}
            value={form.originalPrice ?? ''}
            onChange={(e) =>
              set('originalPrice', e.target.value ? parseFloat(e.target.value) : null)
            }
          />
        </div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-6">
        <div className="relative">
          <label className="mb-1.5 block text-sm font-bold text-slate-700">Discount %</label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            type="number"
            min={0}
            max={100}
            value={form.discountPct ?? ''}
            onChange={(e) => set('discountPct', e.target.value ? parseInt(e.target.value) : null)}
          />
        </div>
        <div className="relative">
          <label className="mb-1.5 block text-sm font-bold text-slate-700">Sort Order</label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            type="number"
            min={0}
            value={form.sortOrder}
            onChange={(e) => set('sortOrder', parseInt(e.target.value) || 0)}
          />
        </div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-6">
        <div className="relative">
          <label className="mb-1.5 block text-sm font-bold text-slate-700">Greeting Language</label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            value={form.greetingLang ?? ''}
            onChange={(e) => set('greetingLang', e.target.value || null)}
            placeholder="e.g., English"
          />
        </div>
        <div className="relative">
          <label className="mb-1.5 block text-sm font-bold text-slate-700">Meeting Point</label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            value={form.meetingPoint ?? ''}
            onChange={(e) => set('meetingPoint', e.target.value || null)}
            placeholder="e.g., Hotel lobby"
          />
        </div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-6">
        <div className="relative">
          <label className="mb-1.5 block text-sm font-bold text-slate-700">
            Cancellation (hrs before)
          </label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            type="number"
            min={0}
            value={form.cancellationHrs ?? ''}
            onChange={(e) =>
              set('cancellationHrs', e.target.value ? parseInt(e.target.value) : null)
            }
          />
        </div>
        <div className="relative" />
      </div>
      <div
        className="mb-6 flex flex-wrap gap-8 rounded-2xl border border-slate-200 bg-slate-50 p-4"
        style={{ marginBottom: '1.5rem' }}
      >
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600">
          <input
            type="checkbox"
            checked={form.isPopular}
            onChange={(e) => set('isPopular', e.target.checked)}
          />
          Popular
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600">
          <input
            type="checkbox"
            checked={form.reserveNowPay}
            onChange={(e) => set('reserveNowPay', e.target.checked)}
          />
          Reserve Now, Pay Later
        </label>
      </div>
      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
        <button
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>
        <button
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-teal-700 disabled:opacity-50"
          onClick={submit}
          disabled={saving}
        >
          <Save size={16} /> {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}
