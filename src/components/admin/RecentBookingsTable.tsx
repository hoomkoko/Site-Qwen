'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const STATUS_SELECT_CLS: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-green-50 text-green-700 border-green-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  rejected: 'bg-slate-50 text-slate-600 border-slate-200',
};

interface RecentBookingsTableProps {
  bookings: any[];
  formatPrice: (price: number) => string;
  onStatusChange: (id: string, status: string) => void;
  onViewAll: () => void;
}

export default function RecentBookingsTable({
  bookings,
  formatPrice,
  onStatusChange,
  onViewAll,
}: RecentBookingsTableProps) {
  return (
    <Card className="mt-8">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base">Recent Bookings</CardTitle>
        <Button variant="link" size="sm" className="h-auto p-0" onClick={onViewAll}>
          View All
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="px-4 py-2 text-left font-medium text-slate-500">Order / Customer</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Tour</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Date</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Total</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.slice(0, 5).map((b: any) => (
                <tr key={b.id} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <span className="font-semibold">
                      {b.orderId || `#${String(b.id).slice(-6)}`}
                    </span>
                    <br />
                    <span className="text-xs text-slate-500">{b.user?.name || 'Guest'}</span>
                  </td>
                  <td className="px-4 py-3">{b.tour?.title || 'Unknown'}</td>
                  <td className="px-4 py-3">
                    {b.date ? new Date(b.date).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatPrice(b.totalPrice || 0)}</td>
                  <td className="px-4 py-3">
                    <select
                      className={`rounded border px-2 py-1 text-xs font-medium ${STATUS_SELECT_CLS[(b.status || '').toLowerCase()] ?? ''}`}
                      value={b.status}
                      onChange={(e) => onStatusChange(b.id, e.target.value)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Cancelled">Cancelled</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No bookings found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
