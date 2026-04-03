'use client';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Edit3, Copy, Trash2, MapPin, Star, Home } from 'lucide-react';
import { PaginationBar, exportCSV, matchesSearch } from './AdminScreenUtils';
import { toast } from '@/components/Toast';
import { toursApi } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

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
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tour Inventory</h1>
          <p className="mt-1 text-sm text-slate-500">
            {tourTotal} tours total — {tours.filter((t: any) => t.isFeatured).length} featured on
            homepage
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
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
          </Button>
          <Button asChild>
            <Link href="/admin/add-tour">
              <Plus size={16} /> Add Tour
            </Link>
          </Button>
        </div>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  {[
                    'Tour',
                    'Status',
                    'Category',
                    'Location',
                    'Price',
                    'Rating',
                    'Homepage',
                    'Actions',
                  ].map((h) => (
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
                {filtered.map((t: any) => {
                  const statusCls =
                    t.status === 'active'
                      ? 'bg-green-50 text-green-700'
                      : t.status === 'inactive'
                        ? 'bg-slate-100 text-slate-500'
                        : 'bg-amber-50 text-amber-600';
                  return (
                    <tr key={t.id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="mb-0.5 text-xs font-bold text-slate-400">
                          {t.refCode || t.id.slice(-8)}
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Image
                            src={t.mainImage || '/images/1.jpg'}
                            alt=""
                            width={40}
                            height={40}
                            className="shrink-0 rounded-lg object-cover"
                            unoptimized
                          />
                          <span className="font-semibold text-slate-800">{t.title}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${statusCls}`}>
                          {(t.status || 'active').toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          {t.category?.name || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1 text-slate-500">
                          <MapPin size={13} />
                          {t.location?.name || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-800">{formatPrice(t.price)}</td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1 font-semibold text-amber-500">
                          <Star size={13} fill="#f59e0b" className="text-amber-400" />
                          {t.rating || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Button
                          variant="ghost"
                          size="icon"
                          className={`size-8 ${t.isFeatured ? 'bg-sky-50 text-sky-600' : ''}`}
                          title={t.isFeatured ? 'Remove from homepage' : 'Feature on homepage'}
                          onClick={() => toggleFeatured(t)}
                        >
                          <Home size={15} />
                        </Button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title="Edit"
                            asChild
                          >
                            <Link href={`/admin/add-tour?id=${t.id}`}>
                              <Edit3 size={15} />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            className="h-8 px-2 text-xs font-bold text-slate-600"
                            title="Options"
                            asChild
                          >
                            <Link href={`/admin/tours/${t.id}/options`}>Opts</Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            title="Clone"
                            onClick={() => onClone(t.id)}
                          >
                            <Copy size={15} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-red-500 hover:bg-red-50 hover:text-red-700"
                            title="Delete"
                            onClick={() => onDelete(t.id, t.title)}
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
                    <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-400">
                      No tours found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={tourPage}
            total={tourTotal}
            perPage={20}
            onPageChange={onPageChange}
          />
        </CardContent>
      </Card>
    </section>
  );
}
