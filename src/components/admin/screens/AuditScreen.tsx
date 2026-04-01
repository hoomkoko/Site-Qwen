'use client';

import { Filter } from 'lucide-react';
import { PaginationBar } from './AdminScreenUtils';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface AuditScreenProps {
  auditLogs: any[];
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
  auditLogs, auditPage, auditTotal, setAuditPage,
  auditActionFilter, setAuditActionFilter,
  auditTypeFilter, setAuditTypeFilter,
}: AuditScreenProps) {
  return (
    <section>
      <div className="screen-header">
        <h1>Audit Logs</h1>
        <p>Track all administrative actions and changes.</p>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <Filter size={16} />
          {['all', 'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'].map(act => (
            <button
              key={act}
              className={`filter-btn ${auditActionFilter === (act === 'all' ? '' : act) ? 'active' : ''}`}
              onClick={() => setAuditActionFilter(act === 'all' ? '' : act)}
            >
              {act === 'all' ? 'All Actions' : act}
            </button>
          ))}
        </div>
        <div className="filter-group">
          {['all', 'USER', 'TOUR', 'BOOKING', 'REVIEW', 'POST', 'SETTING'].map(tt => (
            <button
              key={tt}
              className={`filter-btn ${auditTypeFilter === (tt === 'all' ? '' : tt) ? 'active' : ''}`}
              onClick={() => setAuditTypeFilter(tt === 'all' ? '' : tt)}
            >
              {tt === 'all' ? 'All Types' : tt}
            </button>
          ))}
        </div>
      </div>

      <div className="data-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Admin</th><th>Action</th><th>Target</th><th>IP Address</th><th>Details</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log: any) => {
                const actionStyle = ACTION_COLORS[log.action] || { bg: '#f8fafc', color: '#64748b' };
                return (
                  <tr key={log.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <small>{new Date(log.createdAt).toLocaleDateString()}</small><br />
                      <small style={{ color: '#94a3b8' }}>{new Date(log.createdAt).toLocaleTimeString()}</small>
                    </td>
                    <td>
                      <strong>{log.userName || 'System'}</strong>
                      {log.userEmail && <><br /><small style={{ color: '#64748b' }}>{log.userEmail}</small></>}
                    </td>
                    <td>
                      <span className="badge-tag" style={{ background: actionStyle.bg, color: actionStyle.color }}>
                        {log.action}
                      </span>
                    </td>
                    <td>
                      <span className="badge-tag">{log.targetType}</span>
                      {log.targetId && <><br /><small style={{ color: '#94a3b8' }}>#{String(log.targetId).slice(-8)}</small></>}
                    </td>
                    <td><small style={{ color: '#64748b' }}>{log.ipAddress || '-'}</small></td>
                    <td style={{ maxWidth: 250 }}>
                      <small style={{ color: '#64748b', wordBreak: 'break-word' }}>
                        {log.details ? (typeof log.details === 'string' ? log.details : JSON.stringify(log.details).slice(0, 100)) : '-'}
                      </small>
                    </td>
                  </tr>
                );
              })}
              {auditLogs.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem' }}>No audit logs found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar page={auditPage} total={auditTotal} perPage={50} onPageChange={setAuditPage} />
      </div>
    </section>
  );
}
