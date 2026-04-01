'use client';

import { Copy, Download, Trash2 } from 'lucide-react';
import { PaginationBar, exportCSV } from './AdminScreenUtils';
import { newsletterApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';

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
  subscribers, subscriberPage, subscriberTotal, setSubscriberPage, onReload, askConfirm
}: NewsletterScreenProps) {
  const sorted = [...subscribers].sort((a: any, b: any) =>
    new Date(b.createdAt || b.date || 0).getTime() - new Date(a.createdAt || a.date || 0).getTime()
  );

  return (
    <section>
      <div className="screen-header row">
        <div><h1>Newsletter Subscribers</h1><p>Collect and export emails.</p></div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-primary" onClick={() => {
            navigator.clipboard.writeText(subscribers.map((s: any) => s.email).join(', '));
            toast('All emails copied!', 'success');
          }}>
            <Copy size={16} /> Copy All
          </button>
          <button className="btn btn-primary" style={{ background: '#1e293b' }} onClick={() => {
            exportCSV('subscribers.csv', ['Email', 'Date'],
              subscribers.map((s: any) => [s.email, new Date(s.createdAt || s.date).toLocaleDateString()])
            );
          }}>
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>
      <div className="data-card">
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Email</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>
              {sorted.map((sub: any) => (
                <tr key={sub.id || sub.email}>
                  <td><strong>{sub.email}</strong></td>
                  <td>{new Date(sub.createdAt || sub.date).toLocaleDateString()}</td>
                  <td>
                    <div className="action-btns">
                      <button className="btn-icon" onClick={() => { navigator.clipboard.writeText(sub.email); toast('Email copied', 'success'); }} title="Copy">
                        <Copy size={14} />
                      </button>
                      <button className="btn-icon delete"
                        onClick={() => askConfirm('Remove Subscriber', `Remove ${sub.email} from newsletter?`, async () => {
                          try { await newsletterApi.unsubscribe(sub.email); toast('Subscriber removed', 'success'); onReload(); }
                          catch { toast('Failed to remove subscriber', 'error'); }
                        })}
                        title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {subscribers.length === 0 && (
                <tr><td colSpan={3} style={{ textAlign: 'center', padding: '3rem' }}>No subscribers yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar page={subscriberPage} total={subscriberTotal} perPage={50} onPageChange={setSubscriberPage} />
      </div>
    </section>
  );
}
