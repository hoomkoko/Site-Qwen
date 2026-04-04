'use client';

import { Filter } from 'lucide-react';
import { PaginationBar } from './AdminScreenUtils';
import { Card, CardContent } from '@/components/ui/card';

interface AuditLog {
  id: string;
  action: string;
  entityType?: string;
  entityId?: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  targetType?: string;
  targetId?: string;
  ipAddress?: string;
  details?: string;
  createdAt?: string;
}

interface AuditScreenProps {
  auditLogs: AuditLog[];
  auditPage: number;
  auditTotal: number;
  setAuditPage: (p: number) => void;
  auditActionFilter: string;
  setAuditActionFilter: (v: string) => void;
  auditTypeFilter: string;
  setAuditTypeFilter: (v: string) => void;
}

const ACTION_COLORS: Record<string, { bg: string; color: string }> = {
  DELETE: { bg: '#fef2f2', color: '#dc2626' },
  CREATE: { bg: '#f0fdf4', color: '#16a34a' },
  UPDATE: { bg: '#eff6ff', color: '#2563eb' },
};

export default function AuditScreen({
  auditLogs,
  auditPage,
  auditTotal,
  setAuditPage,
  auditActionFilter,
  setAuditActionFilter,
  auditTypeFilter,
  setAuditTypeFilter,
}: AuditScreenProps) {
  return (
    <section>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Audit Logs</h1>
        <p className="mt-1 text-sm text-slate-500">Track all administrative actions and changes.</p>
      </div>

      <div className="mb-4 flex flex-wrap gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Filter size={14} className="text-slate-400" />
          {['all', 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'].map((act) => {
            const active = auditActionFilter === (act === 'all' ? '' : act);
            return (
              <button
                key={act}
                className={`inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${active ? 'border-teal bg-teal-100 text-teal-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                onClick={() => setAuditActionFilter(act === 'all' ? '' : act)}
              >
                {act === 'all' ? 'All Actions' : act}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {['all', 'USER', 'TOUR', 'BOOKING', 'REVIEW', 'POST', 'SETTING'].map((tt) => {
            const active = auditTypeFilter === (tt === 'all' ? '' : tt);
            return (
              <button
                key={tt}
                className={`inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${active ? 'border-teal bg-teal-100 text-teal-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                onClick={() => setAuditTypeFilter(tt === 'all' ? '' : tt)}
              >
                {tt === 'all' ? 'All Types' : tt}
              </button>
            );
          })}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  {['Date', 'Admin', 'Action', 'Target', 'IP Address', 'Details'].map((h) => (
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
                {auditLogs.map((log) => {
                  const actionStyle = ACTION_COLORS[log.action] || {
                    bg: '#f8fafc',
                    color: '#64748b',
                  };
                  return (
                    <tr key={log.id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="block text-xs text-slate-700">
                          {new Date(log.createdAt ?? '').toLocaleDateString()}
                        </span>
                        <span className="block text-xs text-slate-400">
                          {new Date(log.createdAt ?? '').toLocaleTimeString()}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-800">
                          {log.userName || 'System'}
                        </span>
                        {log.userEmail && (
                          <span className="block text-xs text-slate-400">{log.userEmail}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="rounded px-2 py-0.5 text-xs font-semibold"
                          style={{ background: actionStyle.bg, color: actionStyle.color }}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          {log.targetType}
                        </span>
                        {log.targetId && (
                          <span className="mt-0.5 block text-xs text-slate-400">
                            #{String(log.targetId).slice(-8)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{log.ipAddress || '-'}</td>
                      <td className="max-w-[250px] px-4 py-3 text-xs break-words text-slate-500">
                        {log.details
                          ? typeof log.details === 'string'
                            ? log.details
                            : JSON.stringify(log.details).slice(0, 100)
                          : '-'}
                      </td>
                    </tr>
                  );
                })}
                {auditLogs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                      No audit logs found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={auditPage}
            total={auditTotal}
            perPage={50}
            onPageChange={setAuditPage}
          />
        </CardContent>
      </Card>
    </section>
  );
}
