'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';

import type { BookingRecord } from '@/lib/super-admin-bookings-data';

import {
  cancelBookingActionResult,
  confirmBookingActionResult,
  flagBookingActionResult,
  resendConfirmationActionResult,
  undoConfirmationActionResult,
} from '@/app/(protected)/bookings/actions';
import { AlertDialog, Tooltip } from '@/components/ui';
import { useToast } from '@/components/ui/toast';

export function BookingRowActions({
  booking,
  onViewDetail,
}: {
  booking: BookingRecord;
  onViewDetail: (booking: BookingRecord) => void;
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [pendingAction, startTransition] = useTransition();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const primaryLabel = booking.issues.length > 0 ? 'Review issue' : 'View detail';
  const primaryDescription =
    booking.issues.length > 0
      ? 'Open issue context, payment state, and customer detail.'
      : 'Open customer, payment, and booking detail.';

  const availableActions = useMemo(() => {
    const actions: Array<{
      key: string;
      label: string;
      description: string;
      run: () => Promise<unknown>;
    }> = [];
    if (booking.status === 'pending') {
      actions.push({
        key: 'confirm',
        label: 'Confirm booking',
        description: 'Move this booking into confirmed operations.',
        run: async () => {
          const formData = new FormData();
          formData.append('bookingId', booking.id);
          return confirmBookingActionResult(formData);
        },
      });
    }
    if (booking.status === 'confirmed') {
      actions.push({
        key: 'undo-confirm',
        label: 'Undo confirmation',
        description: 'Return this booking to the pending queue.',
        run: async () => {
          const formData = new FormData();
          formData.append('bookingId', booking.id);
          return undoConfirmationActionResult(formData);
        },
      });
    }
    actions.push(
      {
        key: 'resend',
        label: 'Resend email',
        description: 'Send the latest confirmation email again.',
        run: async () => {
          const formData = new FormData();
          formData.append('bookingId', booking.id);
          return resendConfirmationActionResult(formData);
        },
      },
      {
        key: 'flag',
        label: booking.flagged ? 'Remove flag' : 'Flag for review',
        description: booking.flagged
          ? 'Clear the manual review flag.'
          : 'Mark this booking for support review.',
        run: async () => {
          const formData = new FormData();
          formData.append('bookingId', booking.id);
          formData.append('flagged', String(!booking.flagged));
          return flagBookingActionResult(formData);
        },
      }
    );
    return actions;
  }, [booking.flagged, booking.id, booking.status]);

  function runAction(action: () => Promise<unknown>) {
    startTransition(() => {
      setInlineError(null);
      void action()
        .then((result) => {
          const status = (result as { status?: string; message?: string } | null)?.status;
          const message = (result as { message?: string } | null)?.message;
          if (status === 'error') {
            const errorMessage = message || 'This booking action failed.';
            setInlineError(errorMessage);
            toast.error(errorMessage);
            return;
          }
          if (message) {
            toast.success(message);
          }
          setOpen(false);
          triggerRef.current?.focus();
        })
        .catch(() => {
          const errorMessage = 'This booking action failed.';
          setInlineError(errorMessage);
          toast.error(errorMessage);
        });
    });
  }

  useEffect(() => {
    if (!open) return;

    const menuItems = menuRef.current?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([disabled])'
    );
    menuItems?.[0]?.focus();

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      if (!menuRef.current?.contains(document.activeElement)) return;

      const items = Array.from(
        menuRef.current.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])')
      );
      if (items.length === 0) return;

      event.preventDefault();
      const currentIndex = items.indexOf(document.activeElement as HTMLElement);
      if (event.key === 'Home') {
        items[0]?.focus();
        return;
      }
      if (event.key === 'End') {
        items[items.length - 1]?.focus();
        return;
      }

      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const safeIndex = currentIndex < 0 ? 0 : currentIndex;
      const nextIndex = (safeIndex + delta + items.length) % items.length;
      items[nextIndex]?.focus();
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;

    const updateMenuPosition = () => {
      const trigger = triggerRef.current;
      const menu = menuRef.current;
      if (!trigger || !menu) return;

      const triggerRect = trigger.getBoundingClientRect();
      const menuRect = menu.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const gap = 8;

      let left = triggerRect.right - menuRect.width;
      left = Math.max(gap, Math.min(left, viewportWidth - menuRect.width - gap));

      let top = triggerRect.bottom + gap;
      if (top + menuRect.height > viewportHeight - gap) {
        top = Math.max(gap, triggerRect.top - menuRect.height - gap);
      }

      menu.style.position = 'fixed';
      menu.style.top = `${Math.round(top)}px`;
      menu.style.left = `${Math.round(left)}px`;
      menu.style.visibility = 'visible';
    };

    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);

    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [open]);

  const actionMenu =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            className="row-action-popover booking-action-popover"
            role="menu"
            style={{ position: 'fixed', visibility: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="booking-action-popover-head">
              <span>Booking actions</span>
              <strong>{booking.reference}</strong>
            </div>
            {inlineError ? (
              <p className="tour-inline-error" role="status">
                {inlineError}
              </p>
            ) : null}
            <div className="booking-action-group" role="group" aria-label="Primary action">
              <button
                type="button"
                className="row-action-item booking-action-item"
                role="menuitem"
                data-variant="primary"
                onClick={() => {
                  onViewDetail(booking);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span className="booking-action-item-copy">
                  <span className="booking-action-title">{primaryLabel}</span>
                  <span className="booking-action-description">{primaryDescription}</span>
                </span>
              </button>
            </div>
            <div className="row-action-sep" role="separator" />
            <div className="booking-action-group" role="group" aria-label="Operational actions">
              <span className="booking-action-group-label">Operations</span>
              {availableActions.map((action) => (
                <button
                  key={action.key}
                  type="button"
                  className="row-action-item booking-action-item"
                  role="menuitem"
                  onClick={() => runAction(action.run)}
                  disabled={pendingAction}
                >
                  <span className="booking-action-item-copy">
                    <span className="booking-action-title">{action.label}</span>
                    <span className="booking-action-description">{action.description}</span>
                  </span>
                </button>
              ))}
            </div>
            {booking.status !== 'cancelled' && (
              <>
                <div className="row-action-sep" role="separator" />
                <div className="booking-action-group" role="group" aria-label="Risk actions">
                  <span className="booking-action-group-label">Risk</span>
                  <button
                    type="button"
                    className="row-action-item booking-action-item"
                    role="menuitem"
                    data-tone="danger"
                    onClick={() => {
                      setCancelOpen(true);
                      setOpen(false);
                    }}
                    disabled={pendingAction}
                  >
                    <span className="booking-action-item-copy">
                      <span className="booking-action-title">Cancel booking</span>
                      <span className="booking-action-description">
                        Open cancellation confirmation.
                      </span>
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div className="row-action-menu">
      <button
        type="button"
        className="row-action-primary"
        onClick={(e) => {
          e.stopPropagation();
          onViewDetail(booking);
        }}
      >
        {primaryLabel}
      </button>

      <Tooltip content="Booking actions">
        <button
          ref={triggerRef}
          type="button"
          className="row-action-trigger"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          aria-label="Booking actions"
          aria-expanded={open}
          aria-haspopup="menu"
        >
          ...
        </button>
      </Tooltip>
      {actionMenu}

      <AlertDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel booking"
        description={`Cancel booking ${booking.reference}? This cannot be undone from the operations table.`}
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        destructive
        typeToConfirm={booking.reference}
        onConfirm={async () => {
          const formData = new FormData();
          formData.append('bookingId', booking.id);
          formData.append('reason', 'Cancelled by booking operations');
          runAction(async () => cancelBookingActionResult(formData));
          setCancelOpen(false);
        }}
      />
    </div>
  );
}
