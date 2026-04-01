'use client';
import { useState } from 'react';
import { Filter, Download, Eye, X as XIcon } from 'lucide-react';
import { PaginationBar, exportCSV, matchesSearch } from './AdminScreenUtils';
import { bookingsApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';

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
  bookings, bookingPage, bookingTotal, searchQuery,
  formatPrice, onPageChange, onReload,
}: Props) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<any>(null);

  const changeStatus = async (id: string, status: string) => {
    try { await bookingsApi.updateStatus(id, status); toast(`Status -> ${status}`, 'success'); onReload(); }
    catch { toast('Failed', 'error'); }
  };

  const changePayment = async (id: string, current: string) => {
    const next = current === 'PAID' ? 'PENDING' : 'PAID';
    try { await bookingsApi.updatePayment(id, next); toast(next === 'PAID' ? 'Marked paid' : 'Marked unpaid', 'success'); onReload(); }
    catch { toast('Failed', 'error'); }
  };

  const bulkUpdate = async (status: string) => {
    if (!selected.size) return;
    await Promise.all([...selected].map(id => bookingsApi.updateStatus(id, status)));
    toast(`${selected.size} bookings -> ${status}`, 'success');
    setSelected(new Set());
    onReload();
  };

  const toggle = (id: string) => setSelected(prev => {
    const n = new Set(prev);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });

  let filtered = bookings.filter((b: any) =>
    matchesSearch((b.orderId || '') + (b.user?.name || '') + (b.tour?.title || ''), searchQuery)
  );
  if (statusFilter !== 'all') filtered = filtered.filter((b: any) => b.status === statusFilter);
  if (paymentFilter === 'paid') filtered = filtered.filter((b: any) => b.paymentStatus === 'PAID');
  if (paymentFilter === 'unpaid') filtered = filtered.filter((b: any) => b.paymentStatus !== 'PAID');

  const allIds = filtered.map((b: any) => b.id);
  const allChecked = allIds.length > 0 && allIds.every(id => selected.has(id));

  return (
    <section>
      <div className="screen-header row">
        <div><h1>All Bookings</h1><p>{bookingTotal} total bookings.</p></div>
        <button className="btn btn-ghost" onClick={() =>
          exportCSV('bookings.csv',
            ['Order', 'Customer', 'Email', 'Tour', 'Date', 'Total', 'Payment', 'Status'],
            bookings.map((b: any) => [
              b.orderId || b.id, b.user?.name || '', b.user?.email || '',
              b.tour?.title || '', b.date || '', b.totalPrice || 0,
              b.paymentStatus === 'PAID' ? 'Paid' : 'Unpaid', b.status
            ])
          )}>
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <Filter size={15} />
          {['all', 'Pending', 'Confirmed', 'Cancelled', 'Rejected'].map(s => (
            <button key={s} className={`filter-btn ${statusFilter === s ? 'active' : ''}`}
              onClick={() => setStatusFilter(s)}>
              {s === 'all' ? 'All Status' : s}
              <span className="filter-count">
                {s === 'all' ? bookings.length : bookings.filter((b: any) => b.status === s).length}
              </span>
            </button>
          ))}
        </div>
        <div className="filter-group">
          {['all', 'paid', 'unpaid'].map(p => (
            <button key={p} className={`filter-btn ${paymentFilter === p ? 'active' : ''}`}
              onClick={() => setPaymentFilter(p)}>
              {p === 'all' ? 'All Payment' : p === 'paid' ? '✓ Paid' : '✗ Unpaid'}
            </button>
          ))}
        </div>
      </div>

      {selected.size > 0 && (
        <div className="bulk-bar">
          <span>{selected.size} selected</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-sm" style={{ background: '#166534', color: '#fff' }} onClick={() => bulkUpdate('Confirmed')}>Confirm</button>
            <button className="btn btn-sm" style={{ background: '#92400e', color: '#fff' }} onClick={() => bulkUpdate('Rejected')}>Reject</button>
            <button className="btn btn-sm" style={{ background: '#991b1b', color: '#fff' }} onClick={() => bulkUpdate('Cancelled')}>Cancel</button>
            <button className="btn btn-sm" style={{ background: '#64748b', color: '#fff' }} onClick={() => setSelected(new Set())}>Clear</button>
          </div>
        </div>
      )}

      <div className="data-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input type="checkbox" checked={allChecked}
                    onChange={() => setSelected(allChecked ? new Set() : new Set(allIds))} />
                </th>
                <th>Order</th><th>Customer</th><th>Tour</th>
                <th>Date</th><th>Guests</th><th>Total</th>
                <th>Payment</th><th>Status</th><th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b: any) => {
                const paid = b.paymentStatus === 'PAID';
                const guests = (b.adultCount || 0) + (b.childCount || 0);
                return (
                  <tr key={b.id} className="clickable-row">
                    <td><input type="checkbox" checked={selected.has(b.id)} onChange={() => toggle(b.id)} /></td>
                    <td style={{ fontWeight: 700, fontSize: '0.8rem' }}>
                      {b.orderId || `#${b.id.slice(-6)}`}
                    </td>
                    <td>
                      <strong>{b.user?.name || 'Guest'}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--admin-muted)' }}>{b.user?.email}</div>
                    </td>
                    <td style={{ fontSize: '0.875rem' }}>{b.tour?.title || '-'}</td>
                    <td style={{ fontSize: '0.875rem' }}>
                      {b.date ? new Date(b.date).toLocaleDateString() : '-'}
                    </td>
                    <td style={{ fontSize: '0.875rem' }}>{guests || '-'}</td>
                    <td style={{ fontWeight: 700 }}>{formatPrice(b.totalPrice || 0)}</td>
                    <td>
                      <span className={`payment-badge ${paid ? 'paid' : 'unpaid'}`}
                        onClick={() => changePayment(b.id, b.paymentStatus)}>
                        {paid ? 'PAID' : 'UNPAID'}
                      </span>
                    </td>
                    <td>
                      <select className={`status-select-inline ${(b.status || '').toLowerCase()}`}
                        value={b.status}
                        onClick={e => e.stopPropagation()}
                        onChange={e => changeStatus(b.id, e.target.value)}>
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Cancelled">Cancelled</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                    <td>
                      <button className="btn-icon" onClick={() => setDetail(b)}>
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={10} className="empty-state">No bookings found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar page={bookingPage} total={bookingTotal} perPage={25} onPageChange={onPageChange} />
      </div>

      {/* Booking Detail Modal */}
      {detail && (
        <div className="modal-overlay" onClick={() => setDetail(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Booking Details</h2>
              <button className="btn-icon" onClick={() => setDetail(null)}><XIcon size={18} /></button>
            </div>
            <div style={{ padding: '1.5rem 2rem' }}>
              {[
                ['Order ID', detail.orderId || `#${detail.id.slice(-6)}`],
                ['Customer', `${detail.user?.name || 'Guest'} - ${detail.user?.email || ''}`],
                ['Tour', detail.tour?.title || '-'],
                ['Date', detail.date ? new Date(detail.date).toLocaleDateString() : '-'],
                ['Guests', `${detail.adultCount || 0}A / ${detail.childCount || 0}C / ${detail.infantCount || 0}I`],
                ['Total', formatPrice(detail.totalPrice || 0)],
                ['Created', detail.createdAt ? new Date(detail.createdAt).toLocaleString() : '-'],
              ].map(([label, value]) => (
                <div key={label} className="bd-row">
                  <div className="bd-label">{label}</div>
                  <div className="bd-value">{value}</div>
                </div>
              ))}
              <div className="bd-row">
                <div className="bd-label">Status</div>
                <div className="bd-value">
                  <select className={`status-select-inline ${(detail.status || '').toLowerCase()}`}
                    value={detail.status}
                    onChange={e => { changeStatus(detail.id, e.target.value); setDetail({ ...detail, status: e.target.value }); }}>
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>
              <div className="bd-row">
                <div className="bd-label">Payment</div>
                <div className="bd-value">
                  <span className={`payment-badge ${detail.paymentStatus === 'PAID' ? 'paid' : 'unpaid'}`}
                    onClick={() => { changePayment(detail.id, detail.paymentStatus); setDetail({ ...detail, paymentStatus: detail.paymentStatus === 'PAID' ? 'PENDING' : 'PAID' }); }}>
                    {detail.paymentStatus === 'PAID' ? 'PAID' : 'UNPAID'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
