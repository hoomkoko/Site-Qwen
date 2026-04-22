'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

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

interface PopupPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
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
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState<PopupPosition | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const unreadCount = notifications.filter((n) => n.unread).length;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportPadding = 16;
    const popupWidth = Math.min(420, window.innerWidth - viewportPadding * 2);
    const left = Math.min(
      Math.max(viewportPadding, rect.right - popupWidth),
      window.innerWidth - popupWidth - viewportPadding
    );
    const top = Math.max(viewportPadding, rect.bottom + 12);
    const maxHeight = Math.max(260, window.innerHeight - top - viewportPadding);

    setPosition({ top, left, width: popupWidth, maxHeight });
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    updatePosition();

    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };

    const handleViewportChange = () => updatePosition();

    document.addEventListener('keydown', handle);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    return () => {
      document.removeEventListener('keydown', handle);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [open, close, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handle = (e: PointerEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(e.target as Node) &&
        !triggerRef.current?.contains(e.target as Node)
      ) {
        close();
      }
    };

    document.addEventListener('pointerdown', handle);
    return () => document.removeEventListener('pointerdown', handle);
  }, [open, close]);

  useEffect(() => {
    if (!open || !popupRef.current) return;

    const first = popupRef.current.querySelector<HTMLElement>(
      'button, [href], input, [tabindex]:not([tabindex="-1"])'
    );
    first?.focus();
  }, [open]);

  const grouped = groupBySeverity(notifications);

  const popup =
    open && mounted && position
      ? createPortal(
          <div
            ref={popupRef}
            id="notification-center-popup"
            className="notification-center-popup"
            role="dialog"
            aria-modal="false"
            aria-label="Notification center"
            style={{
              top: `${position.top}px`,
              left: `${position.left}px`,
              width: `${position.width}px`,
              maxHeight: `${position.maxHeight}px`,
            }}
          >
            <div className="notification-center-header">
              <div>
                <h2 className="notification-center-title">Notifications</h2>
                <p className="notification-center-subtitle">
                  {notifications.length > 0
                    ? `${notifications.length} updates in your queue`
                    : 'No new updates right now'}
                </p>
              </div>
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
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div className="notification-shell">
        <button
          ref={triggerRef}
          type="button"
          className="notification-bell"
          aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls="notification-center-popup"
          onClick={() => {
            if (!open) {
              updatePosition();
            }
            setOpen((prev) => !prev);
          }}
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
      {popup}
    </>
  );
}
