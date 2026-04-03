'use client';

import { Copy, Download, Trash2 } from 'lucide-react';
import { PaginationBar, exportCSV } from './AdminScreenUtils';
import { newsletterApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface NewsletterScreenProps {
  subscribers: any[];
  subscriberPage: number;
  subscriberTotal: number;
  setSubscriberPage: (p: number) => void;
  onReload: () => void;
  askConfirm: (title: string, msg: string, fn: () => void) => void;
}

export default function NewsletterScreen({
  subscribers,
  subscriberPage,
  subscriberTotal,
  setSubscriberPage,
  onReload,
  askConfirm,
}: NewsletterScreenProps) {
  const sorted = [...subscribers].sort(
    (a: any, b: any) =>
      new Date(b.createdAt || b.date || 0).getTime() -
      new Date(a.createdAt || a.date || 0).getTime()
  );

  return (
    <section>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Newsletter Subscribers</h1>
          <p className="mt-1 text-sm text-slate-500">Collect and export emails.</p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              navigator.clipboard.writeText(subscribers.map((s: any) => s.email).join(', '));
              toast('All emails copied!', 'success');
            }}
          >
            <Copy size={14} /> Copy All
          </Button>
          <Button
            size="sm"
            className="bg-slate-800 text-white hover:bg-slate-900"
            onClick={() => {
              exportCSV(
                'subscribers.csv',
                ['Email', 'Date'],
                subscribers.map((s: any) => [
                  s.email,
                  new Date(s.createdAt || s.date).toLocaleDateString(),
                ])
              );
            }}
          >
            <Download size={14} /> Export CSV
          </Button>
        </div>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  {['Email', 'Date', 'Actions'].map((h) => (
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
                {sorted.map((sub: any) => (
                  <tr
                    key={sub.id || sub.email}
                    className="border-b last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-4 py-3 font-semibold text-slate-800">{sub.email}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(sub.createdAt || sub.date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => {
                            navigator.clipboard.writeText(sub.email);
                            toast('Email copied', 'success');
                          }}
                          title="Copy"
                        >
                          <Copy size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-red-500 hover:bg-red-50 hover:text-red-700"
                          onClick={() =>
                            askConfirm(
                              'Remove Subscriber',
                              `Remove ${sub.email} from newsletter?`,
                              async () => {
                                try {
                                  await newsletterApi.unsubscribe(sub.email);
                                  toast('Subscriber removed', 'success');
                                  onReload();
                                } catch {
                                  toast('Failed to remove subscriber', 'error');
                                }
                              }
                            )
                          }
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {subscribers.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-10 text-center text-sm text-slate-400">
                      No subscribers yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={subscriberPage}
            total={subscriberTotal}
            perPage={50}
            onPageChange={setSubscriberPage}
          />
        </CardContent>
      </Card>
    </section>
  );
}
