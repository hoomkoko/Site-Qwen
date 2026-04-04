'use client';

import { useEffect, useState, useCallback } from 'react';
import { contactApi, ApiContactMessage } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import ConfirmModal from '@/components/admin/ConfirmModal';
import {
  Inbox,
  Mail,
  MailOpen,
  Trash2,
  X as XIcon,
  ExternalLink,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

type Tab = 'all' | 'unread';

export default function MessagesInbox() {
  const [tab, setTab] = useState<Tab>('all');
  const [messages, setMessages] = useState<ApiContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  // Detail panel
  const [selected, setSelected] = useState<any | null>(null);

  // Confirm delete
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: '20' };
      if (tab === 'unread') params.unread = 'true';
      const data = await contactApi.list(params);
      setMessages(data.messages || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotal(data.pagination?.total || 0);
    } catch {
      toast('Failed to load messages', 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, page]);

  const loadUnreadCount = useCallback(async () => {
    try {
      const data = await contactApi.list({ unread: 'true', limit: '1' });
      setUnreadCount(data.pagination?.total || 0);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    loadUnreadCount();
  }, [loadUnreadCount]);

  const switchTab = (t: Tab) => {
    setTab(t);
    setPage(1);
    setSelected(null);
  };

  const selectMessage = async (msg: ApiContactMessage) => {
    setSelected(msg);
    if (!msg.isRead) {
      try {
        await contactApi.markRead(msg.id, true);
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: true } : m)));
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        /* ignore */
      }
    }
  };

  const markUnread = async (msg: ApiContactMessage) => {
    try {
      await contactApi.markRead(msg.id, false);
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: false } : m)));
      setUnreadCount((prev) => prev + 1);
      toast('Marked as unread', 'success');
    } catch {
      toast('Failed to update message', 'error');
    }
  };

  const askDelete = (msg: ApiContactMessage) => {
    setDeleteTarget(msg);
    setConfirmOpen(true);
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    try {
      await contactApi.delete(deleteTarget.id);
      toast('Message deleted', 'success');
      if (selected?.id === deleteTarget.id) setSelected(null);
      if (!deleteTarget.isRead) setUnreadCount((prev) => Math.max(0, prev - 1));
      loadMessages();
    } catch {
      toast('Failed to delete message', 'error');
    }
  };

  const formatDate = (d: string) => {
    const date = new Date(d);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const formatDateFull = (d: string) =>
    new Date(d).toLocaleString([], {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: '0.5rem 1rem',
    borderRadius: '8px',
    border: 'none',
    background: active ? 'var(--primary)' : '#f1f5f9',
    color: active ? '#fff' : '#64748b',
    fontWeight: 600,
    fontSize: '0.85rem',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
  });

  const badgeSmall: React.CSSProperties = {
    background: '#ef4444',
    color: '#fff',
    fontSize: '0.7rem',
    fontWeight: 700,
    padding: '0.1rem 0.4rem',
    borderRadius: '9999px',
    lineHeight: 1.2,
  };

  return (
    <section>
      <div className="screen-header row" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1>Contact Messages</h1>
          <p>
            {total} message{total !== 1 ? 's' : ''}
            {unreadCount > 0 ? ` \u2022 ${unreadCount} unread` : ''}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button style={tabStyle(tab === 'all')} onClick={() => switchTab('all')}>
          <Inbox size={15} /> All
        </button>
        <button style={tabStyle(tab === 'unread')} onClick={() => switchTab('unread')}>
          <Mail size={15} /> Unread
          {unreadCount > 0 && <span style={badgeSmall}>{unreadCount}</span>}
        </button>
      </div>

      {/* Content: table + detail panel */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: selected ? '1fr 420px' : '1fr',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        {/* Messages table */}
        <div className="data-card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 28 }}></th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}
                    >
                      Loading...
                    </td>
                  </tr>
                ) : messages.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}
                    >
                      {tab === 'unread' ? 'No unread messages.' : 'No messages yet.'}
                    </td>
                  </tr>
                ) : (
                  messages.map((msg) => (
                    <tr
                      key={msg.id}
                      onClick={() => selectMessage(msg)}
                      style={{
                        cursor: 'pointer',
                        background:
                          selected?.id === msg.id ? '#f0f9ff' : !msg.isRead ? '#fafbff' : undefined,
                        fontWeight: msg.isRead ? 400 : 600,
                      }}
                    >
                      <td style={{ textAlign: 'center' }}>
                        {!msg.isRead && (
                          <span
                            style={{
                              display: 'inline-block',
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: 'var(--primary)',
                            }}
                          />
                        )}
                      </td>
                      <td
                        style={{
                          whiteSpace: 'nowrap',
                          maxWidth: 140,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {msg.name}
                      </td>
                      <td
                        style={{
                          fontSize: '0.85rem',
                          color: '#64748b',
                          maxWidth: 180,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {msg.email}
                      </td>
                      <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {msg.subject}
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: '#94a3b8' }}>
                        {formatDate(msg.createdAt)}
                      </td>
                      <td>
                        <div className="action-btns" onClick={(e) => e.stopPropagation()}>
                          <button
                            className="btn-icon delete"
                            onClick={() => askDelete(msg)}
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                padding: '1rem 0',
              }}
            >
              <button
                className="btn-icon"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                style={{ opacity: page <= 1 ? 0.3 : 1 }}
              >
                <ChevronLeft size={18} />
              </button>
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                Page {page} of {totalPages}
              </span>
              <button
                className="btn-icon"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                style={{ opacity: page >= totalPages ? 0.3 : 1 }}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Slide-out detail panel */}
        {selected && (
          <div
            className="data-card"
            style={{
              position: 'sticky',
              top: 100,
              maxHeight: 'calc(100vh - 140px)',
              overflowY: 'auto',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '1rem',
              }}
            >
              <h3
                style={{
                  fontSize: '1.05rem',
                  color: 'var(--secondary)',
                  margin: 0,
                  flex: 1,
                  marginRight: '0.5rem',
                }}
              >
                {selected.subject}
              </h3>
              <button
                className="btn-icon"
                onClick={() => setSelected(null)}
                title="Close"
                style={{ flexShrink: 0 }}
              >
                <XIcon size={18} />
              </button>
            </div>

            {/* Meta */}
            <div
              style={{
                fontSize: '0.85rem',
                color: '#64748b',
                marginBottom: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
              }}
            >
              <div>
                <strong>From:</strong> {selected.name}
              </div>
              <div>
                <strong>Email:</strong> {selected.email}
              </div>
              {selected.phone && (
                <div>
                  <strong>Phone:</strong> {selected.phone}
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Clock size={13} />
                {formatDateFull(selected.createdAt)}
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '1rem 0' }} />

            {/* Message body */}
            <div
              style={{
                fontSize: '0.9rem',
                lineHeight: 1.7,
                color: '#334155',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                marginBottom: '1.5rem',
              }}
            >
              {selected.message}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <a
                href={`mailto:${encodeURIComponent(selected.email)}?subject=${encodeURIComponent('Re: ' + selected.subject)}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.55rem 1rem',
                  background: 'var(--primary)',
                  color: '#fff',
                  borderRadius: 10,
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  textDecoration: 'none',
                }}
              >
                <ExternalLink size={14} />
                Reply via Email
              </a>
              {selected.isRead ? (
                <button
                  onClick={() => {
                    markUnread(selected);
                    setSelected({ ...selected, isRead: false });
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.55rem 1rem',
                    background: '#f1f5f9',
                    color: '#64748b',
                    border: 'none',
                    borderRadius: 10,
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  <Mail size={14} />
                  Mark Unread
                </button>
              ) : (
                <button
                  onClick={() => {
                    selectMessage(selected);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.55rem 1rem',
                    background: '#f1f5f9',
                    color: '#64748b',
                    border: 'none',
                    borderRadius: 10,
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  <MailOpen size={14} />
                  Mark Read
                </button>
              )}
              <button
                onClick={() => askDelete(selected)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.55rem 1rem',
                  background: '#fef2f2',
                  color: '#dc2626',
                  border: 'none',
                  borderRadius: 10,
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete Message?"
        message={`Delete the message from "${deleteTarget?.name || ''}"? This cannot be undone.`}
        onConfirm={() => {
          doDelete();
          setConfirmOpen(false);
        }}
        onClose={() => {
          setConfirmOpen(false);
          setDeleteTarget(null);
        }}
      />
    </section>
  );
}
