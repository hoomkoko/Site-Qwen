'use client';
import { useState } from 'react';
import { Filter, Download, Eye, X as XIcon } from 'lucide-react';
import { PaginationBar, exportCSV, matchesSearch } from './AdminScreenUtils';
import { bookingsApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  bookings: any[];
  bookingPage: number;
  bookingTotal: number;
  searchQuery: string;
  formatPrice: (n: number) => string;
  onPageChange: (p: number) => void;
  onReload: () => void;
}

export default function BookingsScreen({
  bookings,
  bookingPage,
  bookingTotal,
  searchQuery,
  formatPrice,
  onPageChange,
  onReload,
}: Props) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<any>(null);

  const changeStatus = async (id: string, status: string) => {
    try {
      await bookingsApi.updateStatus(id, status);
      toast(`Status -> ${status}`, 'success');
      onReload();
    } catch {
      toast('Failed', 'error');
    }
  };

  const changePayment = async (id: string, current: string) => {
    const next = current === 'PAID' ? 'PENDING' : 'PAID';
    try {
      await bookingsApi.updatePayment(id, next);
      toast(next === 'PAID' ? 'Marked paid' : 'Marked unpaid', 'success');
      onReload();
    } catch {
      toast('Failed', 'error');
    }
  };

  const bulkUpdate = async (status: string) => {
    if (!selected.size) return;
    await Promise.all([...selected].map((id) => bookingsApi.updateStatus(id, status)));
    toast(`${selected.size} bookings -> ${status}`, 'success');
    setSelected(new Set());
    onReload();
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  let filtered = bookings.filter((b: any) =>
    matchesSearch((b.orderId || '') + (b.user?.name || '') + (b.tour?.title || ''), searchQuery)
  );
  if (statusFilter !== 'all') filtered = filtered.filter((b: any) => b.status === statusFilter);
  if (paymentFilter === 'paid') filtered = filtered.filter((b: any) => b.paymentStatus === 'PAID');
  if (paymentFilter === 'unpaid')
    filtered = filtered.filter((b: any) => b.paymentStatus !== 'PAID');

  const allIds = filtered.map((b: any) => b.id);
  const allChecked = allIds.length > 0 && allIds.every((id) => selected.has(id));

  const STATUS_CLS: Record<string, string> = {
    pending:
      'rounded border px-2 py-0.5 text-xs font-medium bg-amber-50 text-amber-700 border-amber-200',
    confirmed:
      'rounded border px-2 py-0.5 text-xs font-medium bg-green-50 text-green-700 border-green-200',
    cancelled:
      'rounded border px-2 py-0.5 text-xs font-medium bg-red-50 text-red-600 border-red-200',
    rejected:
      'rounded border px-2 py-0.5 text-xs font-medium bg-slate-50 text-slate-600 border-slate-200',
  };

  const filterBtn = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
      active
        ? 'border-teal bg-teal-100 text-teal-700'
        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
    }`;

  return (
    <section>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">All Bookings</h1>
          <p className="mt-1 text-sm text-slate-500">{bookingTotal} total bookings.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            exportCSV(
              'bookings.csv',
              ['Order', 'Customer', 'Email', 'Tour', 'Date', 'Total', 'Payment', 'Status'],
              bookings.map((b: any) => [
                b.orderId || b.id,
                b.user?.name || '',
                b.user?.email || '',
                b.tour?.title || '',
                b.date || '',
                b.totalPrice || 0,
                b.paymentStatus === 'PAID' ? 'Paid' : 'Unpaid',
                b.status,
              ])
            )
          }
        >
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2">
        <div className="flex items-center gap-1.5">
          <Filter size={14} className="text-slate-400" />
          {['all', 'Pending', 'Confirmed', 'Cancelled', 'Rejected'].map((s) => (
            <button
              key={s}
              className={filterBtn(statusFilter === s)}
              onClick={() => setStatusFilter(s)}
            >
              {s === 'all' ? 'All Status' : s}
              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                {s === 'all' ? bookings.length : bookings.filter((b: any) => b.status === s).length}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          {['all', 'paid', 'unpaid'].map((p) => (
            <button
              key={p}
              className={filterBtn(paymentFilter === p)}
              onClick={() => setPaymentFilter(p)}
            >
              {p === 'all' ? 'All Payment' : p === 'paid' ? '✓ Paid' : '✗ Unpaid'}
            </button>
          ))}
        </div>
      </div>

      {selected.size > 0 && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2">
          <span className="text-sm font-medium text-slate-600">{selected.size} selected</span>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="outline"
              className="h-7 border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
              onClick={() => bulkUpdate('Confirmed')}
            >
              Confirm
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
              onClick={() => bulkUpdate('Rejected')}
            >
              Reject
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
              onClick={() => bulkUpdate('Cancelled')}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-slate-500"
              onClick={() => setSelected(new Set())}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="w-10 px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={() => setSelected(allChecked ? new Set() : new Set(allIds))}
                    />
                  </th>
                  {[
                    'Order',
                    'Customer',
                    'Tour',
                    'Date',
                    'Guests',
                    'Total',
                    'Payment',
                    'Status',
                    '',
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-3 py-2.5 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((b: any) => {
                  const paid = b.paymentStatus === 'PAID';
                  const guests = (b.adultCount || 0) + (b.childCount || 0);
                  return (
                    <tr key={b.id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selected.has(b.id)}
                          onChange={() => toggle(b.id)}
                        />
                      </td>
                      <td className="px-3 py-3 text-xs font-bold">
                        {b.orderId || `#${b.id.slice(-6)}`}
                      </td>
                      <td className="px-3 py-3">
                        <span className="font-semibold text-slate-800">
                          {b.user?.name || 'Guest'}
                        </span>
                        <div className="text-xs text-slate-400">{b.user?.email}</div>
                      </td>
                      <td className="px-3 py-3 text-slate-700">{b.tour?.title || '-'}</td>
                      <td className="px-3 py-3 text-slate-600">
                        {b.date ? new Date(b.date).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-3 py-3 text-slate-600">{guests || '-'}</td>
                      <td className="px-3 py-3 font-bold">{formatPrice(b.totalPrice || 0)}</td>
                      <td className="px-3 py-3">
                        <span
                          className={`cursor-pointer rounded border px-2 py-0.5 text-xs font-bold uppercase ${paid ? 'border-green-200 bg-green-50 text-green-700' : 'border-slate-200 bg-slate-50 text-slate-500'}`}
                          onClick={() => changePayment(b.id, b.paymentStatus)}
                        >
                          {paid ? 'PAID' : 'UNPAID'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <select
                          className={
                            STATUS_CLS[(b.status || '').toLowerCase()] ??
                            'rounded border px-2 py-0.5 text-xs'
                          }
                          value={b.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => changeStatus(b.id, e.target.value)}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Cancelled">Cancelled</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => setDetail(b)}
                        >
                          <Eye size={14} />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={10} className="px-4 py-10 text-center text-sm text-slate-400">
                      No bookings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={bookingPage}
            total={bookingTotal}
            perPage={25}
            onPageChange={onPageChange}
          />
        </CardContent>
      </Card>

      {/* Booking Detail Modal */}
      {detail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setDetail(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-bold text-slate-800">Booking Details</h2>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => setDetail(null)}
              >
                <XIcon size={18} />
              </Button>
            </div>
            <div className="divide-y px-6 py-2">
              {[
                ['Order ID', detail.orderId || `#${detail.id.slice(-6)}`],
                ['Customer', `${detail.user?.name || 'Guest'} — ${detail.user?.email || ''}`],
                ['Tour', detail.tour?.title || '-'],
                ['Date', detail.date ? new Date(detail.date).toLocaleDateString() : '-'],
                [
                  'Guests',
                  `${detail.adultCount || 0}A / ${detail.childCount || 0}C / ${detail.infantCount || 0}I`,
                ],
                ['Total', formatPrice(detail.totalPrice || 0)],
                ['Created', detail.createdAt ? new Date(detail.createdAt).toLocaleString() : '-'],
              ].map(([label, value]) => (
                <div key={label} className="flex gap-4 py-2.5 text-sm">
                  <span className="w-24 shrink-0 font-medium text-slate-500">{label}</span>
                  <span className="text-slate-800">{value}</span>
                </div>
              ))}
              <div className="flex gap-4 py-2.5 text-sm">
                <span className="w-24 shrink-0 font-medium text-slate-500">Status</span>
                <select
                  className={
                    STATUS_CLS[(detail.status || '').toLowerCase()] ??
                    'rounded border px-2 py-0.5 text-xs'
                  }
                  value={detail.status}
                  onChange={(e) => {
                    changeStatus(detail.id, e.target.value);
                    setDetail({ ...detail, status: e.target.value });
                  }}
                >
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
              <div className="flex gap-4 py-2.5 text-sm">
                <span className="w-24 shrink-0 font-medium text-slate-500">Payment</span>
                <span
                  className={`cursor-pointer rounded border px-2 py-0.5 text-xs font-bold uppercase ${detail.paymentStatus === 'PAID' ? 'border-green-200 bg-green-50 text-green-700' : 'border-slate-200 bg-slate-50 text-slate-500'}`}
                  onClick={() => {
                    changePayment(detail.id, detail.paymentStatus);
                    setDetail({
                      ...detail,
                      paymentStatus: detail.paymentStatus === 'PAID' ? 'PENDING' : 'PAID',
                    });
                  }}
                >
                  {detail.paymentStatus === 'PAID' ? 'PAID' : 'UNPAID'}
                </span>
              </div>
            </div>
            <div className="border-t px-6 py-4">
              <Button variant="outline" className="w-full" onClick={() => setDetail(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
