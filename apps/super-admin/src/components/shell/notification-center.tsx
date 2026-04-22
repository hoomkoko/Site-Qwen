'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface NotificationItem {
  id: string;
  title: string;
  time: string;
  href: string;
  unread: boolean;
  severity: 'blocker' | 'warning' | 'info';
}

interface NotificationCenterProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onItemRead: (id: string) => void;
}

const SEVERITY_ORDER: Record<string, number> = { blocker: 0, warning: 1, info: 2 };
const SEVERITY_LABEL: Record<string, string> = {
  blocker: 'Requires action',
  warning: 'Attention',
  info: 'Informational',
};

function groupBySeverity(items: NotificationItem[]) {
  const groups: Record<string, NotificationItem[]> = {};
  for (const item of items) {
    (groups[item.severity] ??= []).push(item);
  }
  return Object.entries(groups).sort(
    ([a], [b]) => (SEVERITY_ORDER[a] ?? 9) - (SEVERITY_ORDER[b] ?? 9)
  );
}

export function NotificationCenter({
  notifications,
  onMarkAllRead,
  onItemRead,
}: NotificationCenterProps) {
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const unreadCount = notifications.filter((n) => n.unread).length;

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [open, close]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (
        drawerRef.current &&
        !drawerRef.current.contains(e.target as Node) &&
        !triggerRef.current?.contains(e.target as Node)
      ) {
        close();
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open, close]);

  // Trap focus inside drawer
  useEffect(() => {
    if (!open || !drawerRef.current) return;
    const first = drawerRef.current.querySelector<HTMLElement>(
      'button, [href], input, [tabindex]:not([tabindex="-1"])'
    );
    first?.focus();
  }, [open]);

  const grouped = groupBySeverity(notifications);

  return (
    <>
      <div className="notification-shell">
        <button
          ref={triggerRef}
          type="button"
          className="notification-bell"
          aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
          aria-expanded={open}
          aria-controls="notification-center-drawer"
          onClick={() => setOpen((p) => !p)}
        >
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M10 2a6 6 0 0 0-6 6v2.5L2.5 12v1h15v-1L16 10.5V8a6 6 0 0 0-6-6zm0 16a2 2 0 0 0 2-2H8a2 2 0 0 0 2 2z"
              fill="currentColor"
            />
          </svg>
          {unreadCount > 0 && <span className="notification-count">{unreadCount}</span>}
        </button>
      </div>

      {open && (
        <>
          <div className="notification-backdrop" aria-hidden="true" onClick={close} />
          <aside
            ref={drawerRef}
            id="notification-center-drawer"
            className="notification-center-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Notification center"
          >
            <div className="notification-center-header">
              <h2 className="notification-center-title">Notifications</h2>
              <div className="notification-center-actions">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="notification-action-link"
                    onClick={onMarkAllRead}
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  className="notification-center-close"
                  onClick={close}
                  aria-label="Close notifications"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <path
                      d="M1 1l12 12M13 1L1 13"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
            </div>

            <div className="notification-center-body">
              {notifications.length === 0 ? (
                <div className="notification-center-empty">
                  <p>No notifications</p>
                </div>
              ) : (
                grouped.map(([severity, items]) => (
                  <div key={severity} className="notification-group">
                    <h3 className="notification-group-label" data-severity={severity}>
                      {SEVERITY_LABEL[severity] ?? severity}
                      <span className="notification-group-count">{items.length}</span>
                    </h3>
                    <ul className="notification-group-list" role="list">
                      {items.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            className="notification-center-item"
                            data-unread={item.unread ? 'true' : 'false'}
                            onClick={() => {
                              onItemRead(item.id);
                              close();
                            }}
                          >
                            <span
                              className="notification-dot"
                              data-severity={item.severity}
                              aria-hidden="true"
                            />
                            <span className="notification-item-body">
                              <span className="notification-item-title">{item.title}</span>
                              <span className="notification-item-time">{item.time}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>

            <div className="notification-center-footer">
              <Link href="/bookings" className="notification-footer-link" onClick={close}>
                Open bookings
              </Link>
              <Link href="/reviews" className="notification-footer-link" onClick={close}>
                Open reviews
              </Link>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
