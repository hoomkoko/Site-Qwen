'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/components/Toast';
import { getCsrfToken } from '@/lib/api-client';
import {
  ArrowLeft, Plus, Trash2, Save, GripVertical, Star, ChevronUp, ChevronDown,
} from 'lucide-react';
import '../../../add-tour/page.css';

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
        .then(r => r.json())
        .then(d => { if (d.title) setTourTitle(d.title); })
        .catch(() => {});
    }
  }, [loading, user, isAdmin, fetchOptions, tourId]);

  const handleCreate = async () => {
    if (!draft.title.trim()) { toast('Title is required', 'warning'); return; }
    setSaving(true);
    try {
      await apiFetch(`/api/admin/tours/${tourId}/options`, {
        method: 'POST',
        body: JSON.stringify({ ...draft, sortOrder: draft.sortOrder || options.length }),
      });
      toast('Option created', 'success');
      setShowNew(false);
      setDraft(emptyOption());
      await fetchOptions();
    } catch (err: any) {
      toast(err.message || 'Failed to create', 'error');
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
    } catch (err: any) {
      toast(err.message || 'Failed to update', 'error');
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
    } catch (err: any) {
      toast(err.message || 'Failed to delete', 'error');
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
          method: 'PUT', body: JSON.stringify({ sortOrder: b.sortOrder }),
        }),
        apiFetch(`/api/admin/tours/${tourId}/options/${b.id}`, {
          method: 'PUT', body: JSON.stringify({ sortOrder: a.sortOrder }),
        }),
      ]);
      await fetchOptions();
    } catch {
      toast('Failed to reorder', 'error');
    }
  };

  if (loading || !user || !isAdmin) return null;

  return (
    <div className="editor-wrapper">
      <header className="editor-header">
        <div className="header-left">
          <Link href={`/admin/add-tour?id=${tourId}`} className="back-btn"><ArrowLeft size={18} /></Link>
          <div>
            <h1>Tour Options</h1>
            {tourTitle && <span style={{ fontSize: '0.85rem', color: '#64748b' }}>{tourTitle}</span>}
          </div>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={() => { setShowNew(true); setDraft({ ...emptyOption(), sortOrder: options.length }); }}>
            <Plus size={16} /> Add Option
          </button>
        </div>
      </header>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '2.5rem 1rem 5rem' }}>
        {fetching ? (
          <p style={{ textAlign: 'center', color: '#64748b', padding: '4rem 0' }}>Loading options…</p>
        ) : (
          <>
            {options.length === 0 && !showNew && (
              <div style={{ textAlign: 'center', padding: '4rem 0', color: '#64748b' }}>
                <p style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>No options defined for this tour yet.</p>
                <button className="btn btn-primary" onClick={() => { setShowNew(true); setDraft(emptyOption()); }}>
                  <Plus size={16} /> Create First Option
                </button>
              </div>
            )}

            {/* Options List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {options.map((opt, idx) => (
                <div key={opt.id} className="variant-card" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                  {editingId === opt.id ? (
                    <OptionForm
                      data={opt}
                      saving={saving}
                      onSave={(updated) => handleUpdate({ ...opt, ...updated })}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="vc-info">
                        <GripVertical size={18} style={{ color: '#cbd5e1' }} />
                        <div>
                          <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {opt.title}
                            {opt.isPopular && <Star size={14} style={{ color: '#f59e0b', fill: '#f59e0b' }} />}
                          </strong>
                          <span>
                            ₺{opt.price.toFixed(2)}
                            {opt.originalPrice != null && (
                              <> <s style={{ color: '#94a3b8' }}>₺{opt.originalPrice.toFixed(2)}</s></>
                            )}
                            {opt.discountPct != null && opt.discountPct > 0 && (
                              <span style={{ color: '#16a34a', fontWeight: 700, marginLeft: 6 }}>-{opt.discountPct}%</span>
                            )}
                            {' · Sort: '}{opt.sortOrder}
                          </span>
                        </div>
                      </div>
                      <div className="vc-actions" style={{ display: 'flex', gap: '0.4rem' }}>
                        <button className="btn-icon" title="Move up" onClick={() => moveOption(idx, -1)} disabled={idx === 0}>
                          <ChevronUp size={16} />
                        </button>
                        <button className="btn-icon" title="Move down" onClick={() => moveOption(idx, 1)} disabled={idx === options.length - 1}>
                          <ChevronDown size={16} />
                        </button>
                        <button className="btn btn-ghost" style={{ fontSize: '0.8rem' }} onClick={() => setEditingId(opt.id)}>Edit</button>
                        <button className="btn-icon" title="Delete" onClick={() => handleDelete(opt.id)} style={{ color: '#ef4444' }}>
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
              <div className="variant-card" style={{ marginTop: '1rem', flexDirection: 'column', alignItems: 'stretch' }}>
                <h3 style={{ margin: '0 0 1rem', fontWeight: 700, fontSize: '1.1rem', color: '#1e293b' }}>New Option</h3>
                <OptionForm
                  data={draft}
                  saving={saving}
                  onSave={(data) => { Object.assign(draft, data); handleCreate(); }}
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
  const set = (k: string, v: any) => setForm(prev => ({ ...prev, [k]: v }));

  const submit = () => {
    const { ...rest } = form;
    // strip id/tourId if present
    const out: any = { ...rest };
    delete out.id;
    delete out.tourId;
    onSave(out);
  };

  return (
    <div>
      <div className="form-row">
        <div className="field full">
          <label>Title *</label>
          <input value={form.title} onChange={e => set('title', e.target.value)} placeholder="e.g., Standard Tour" />
        </div>
      </div>
      <div className="form-row">
        <div className="field full">
          <label>Description</label>
          <textarea rows={3} value={form.description ?? ''} onChange={e => set('description', e.target.value || null)} placeholder="Option description" />
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label>Price (₺) *</label>
          <input type="number" min={0} step={0.01} value={form.price} onChange={e => set('price', parseFloat(e.target.value) || 0)} />
        </div>
        <div className="field">
          <label>Original Price (₺)</label>
          <input type="number" min={0} step={0.01} value={form.originalPrice ?? ''} onChange={e => set('originalPrice', e.target.value ? parseFloat(e.target.value) : null)} />
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label>Discount %</label>
          <input type="number" min={0} max={100} value={form.discountPct ?? ''} onChange={e => set('discountPct', e.target.value ? parseInt(e.target.value) : null)} />
        </div>
        <div className="field">
          <label>Sort Order</label>
          <input type="number" min={0} value={form.sortOrder} onChange={e => set('sortOrder', parseInt(e.target.value) || 0)} />
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label>Greeting Language</label>
          <input value={form.greetingLang ?? ''} onChange={e => set('greetingLang', e.target.value || null)} placeholder="e.g., English" />
        </div>
        <div className="field">
          <label>Meeting Point</label>
          <input value={form.meetingPoint ?? ''} onChange={e => set('meetingPoint', e.target.value || null)} placeholder="e.g., Hotel lobby" />
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label>Cancellation (hrs before)</label>
          <input type="number" min={0} value={form.cancellationHrs ?? ''} onChange={e => set('cancellationHrs', e.target.value ? parseInt(e.target.value) : null)} />
        </div>
        <div className="field" />
      </div>
      <div className="toggle-row" style={{ marginBottom: '1.5rem' }}>
        <label className="check-label">
          <input type="checkbox" checked={form.isPopular} onChange={e => set('isPopular', e.target.checked)} />
          Popular
        </label>
        <label className="check-label">
          <input type="checkbox" checked={form.reserveNowPay} onChange={e => set('reserveNowPay', e.target.checked)} />
          Reserve Now, Pay Later
        </label>
      </div>
      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
        <button className="btn btn-ghost" onClick={onCancel} disabled={saving}>Cancel</button>
        <button className="btn btn-primary" onClick={submit} disabled={saving}>
          <Save size={16} /> {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}
