'use client';

import { createContext, useCallback, useContext, useRef, useState } from 'react';

type ToastSeverity = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  message: string;
  severity: ToastSeverity;
}

interface ToastContextValue {
  success: (message?: string | null) => void;
  error: (message?: string | null) => void;
  warning: (message?: string | null) => void;
  info: (message?: string | null) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

// Auto-dismiss delay for non-error toasts (ms)
const AUTO_DISMISS_MS = 4000;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const add = useCallback(
    (message: string | null | undefined, severity: ToastSeverity) => {
      const normalizedMessage = typeof message === 'string' ? message.trim() : '';
      if (normalizedMessage.length === 0) return;

      const id = `toast-${++counter.current}`;
      // Cap at 3 visible toasts — drop oldest
      setToasts((prev) => [...prev.slice(-2), { id, message: normalizedMessage, severity }]);
      if (severity !== 'error') {
        setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
      }
    },
    [dismiss]
  );

  const ctx: ToastContextValue = {
    success: (msg) => add(msg, 'success'),
    error: (msg) => add(msg, 'error'),
    warning: (msg) => add(msg, 'warning'),
    info: (msg) => add(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={ctx}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div key={toast.id} className="toast" data-severity={toast.severity} role="status">
            <span className="toast-icon" aria-hidden="true" />
            <span className="toast-message">{toast.message}</span>
            <button
              type="button"
              className="toast-dismiss"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                <path
                  d="M1 1L9 9M9 1L1 9"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within <ToastProvider>');
  }
  return ctx;
}
