'use client';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Edit3, Copy, Trash2, MapPin, Star, Home } from 'lucide-react';
import { PaginationBar, exportCSV, matchesSearch } from './AdminScreenUtils';
import { toast } from '@/components/Toast';
import { toursApi } from '@/lib/api-client';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface Props {
  tours: any[];
  tourPage: number;
  tourTotal: number;
  searchQuery: string;
  formatPrice: (n: number) => string;
  onPageChange: (p: number) => void;
  onDelete: (id: string, title: string) => void;
  onClone: (id: string) => void;
  onReload: () => void;
}

export default function ToursScreen({
  tours,
  tourPage,
  tourTotal,
  searchQuery,
  formatPrice,
  onPageChange,
  onDelete,
  onClone,
  onReload,
}: Props) {
  const filtered = tours.filter((t: any) =>
    matchesSearch(t.title + (t.category?.name || '') + (t.location?.name || ''), searchQuery)
  );

  const toggleFeatured = async (t: any) => {
    try {
      await toursApi.update(t.id, { isFeatured: !t.isFeatured });
      toast(t.isFeatured ? 'Removed from homepage' : 'Featured on homepage', 'success');
      onReload();
    } catch {
      toast('Failed to update', 'error');
    }
  };

  return (
    <section>
      <div className="screen-header row">
        <div>
          <h1>Tour Inventory</h1>
          <p>
            {tourTotal} tours total - {tours.filter((t: any) => t.isFeatured).length} featured on
            homepage
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            className="btn btn-ghost"
            onClick={() =>
              exportCSV(
                'tours.csv',
                ['Title', 'Status', 'Category', 'Location', 'Price', 'Rating', 'Reviews'],
                tours.map((t: any) => [
                  t.title,
                  t.status,
                  t.category?.name || '',
                  t.location?.name || '',
                  t.price,
                  t.rating,
                  t.reviewCount,
                ])
              )
            }
          >
            Export CSV
          </button>
          <Link href="/admin/add-tour" className="btn btn-primary">
            <Plus size={16} /> Add Tour
          </Link>
        </div>
      </div>

      <div className="data-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Tour</th>
                <th>Status</th>
                <th>Category</th>
                <th>Location</th>
                <th>Price</th>
                <th>Rating</th>
                <th>Homepage</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t: any) => (
                <tr key={t.id}>
                  <td>
                    <div
                      style={{
                        fontSize: '0.7rem',
                        color: 'var(--admin-muted)',
                        marginBottom: 3,
                        fontWeight: 700,
                      }}
                    >
                      {t.refCode || t.id.slice(-8)}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Image
                        src={t.mainImage || '/images/1.jpg'}
                        alt=""
                        width={40}
                        height={40}
                        style={{ borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                        unoptimized
                      />
                      <strong style={{ fontSize: '0.875rem' }}>{t.title}</strong>
                    </div>
                  </td>
                  <td>
                    <span className={`badge-tag status-${t.status || 'active'}`}>
                      {(t.status || 'active').toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <span className="badge-tag">{t.category?.name || '-'}</span>
                  </td>
                  <td>
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        color: 'var(--admin-muted)',
                        fontSize: '0.875rem',
                      }}
                    >
                      <MapPin size={13} />
                      {t.location?.name || '-'}
                    </span>
                  </td>
                  <td style={{ fontWeight: 700 }}>{formatPrice(t.price)}</td>
                  <td>
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        color: '#ffb800',
                        fontSize: '0.875rem',
                      }}
                    >
                      <Star size={13} fill="#ffb800" />
                      {t.rating || '-'}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn-icon"
                      title={t.isFeatured ? 'Remove from homepage' : 'Feature on homepage'}
                      onClick={() => toggleFeatured(t)}
                      style={{
                        background: t.isFeatured ? '#e0f2fe' : undefined,
                        color: t.isFeatured ? 'var(--admin-primary)' : undefined,
                      }}
                    >
                      <Home size={15} />
                    </button>
                  </td>
                  <td>
                    <div className="action-btns">
                      <Link href={`/admin/add-tour?id=${t.id}`} className="btn-icon" title="Edit">
                        <Edit3 size={15} />
                      </Link>
                      <Link
                        href={`/admin/tours/${t.id}/options`}
                        className="btn-icon"
                        title="Options"
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          width: 'auto',
                          padding: '0 8px',
                        }}
                      >
                        Opts
                      </Link>
                      <button className="btn-icon" title="Clone" onClick={() => onClone(t.id)}>
                        <Copy size={15} />
                      </button>
                      <button
                        className="btn-icon delete"
                        title="Delete"
                        onClick={() => onDelete(t.id, t.title)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="empty-state">
                    No tours found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar page={tourPage} total={tourTotal} perPage={20} onPageChange={onPageChange} />
      </div>
    </section>
  );
}
