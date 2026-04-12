'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AuthProvider } from '@/context/AuthContext';
import { I18nProvider } from '@/context/I18nContext';
import { CurrencyProvider } from '@/context/CurrencyContext';
import { CartProvider } from '@/context/CartContext';
import { SiteSettingsProvider } from '@/context/SiteSettingsContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ToastContainer from '@/components/Toast';

/* ── Back to Top Button ── */
function BackToTop() {
  const [visible, setVisible] = useState(false);
  const sentinelRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting), {
      threshold: 0,
      rootMargin: '0px',
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  return (
    <>
      <div
        ref={sentinelRef}
        style={{
          position: 'absolute',
          top: 400,
          left: 0,
          height: 1,
          width: 1,
          pointerEvents: 'none',
        }}
      />
      {visible && (
        <button onClick={scrollToTop} className="back-to-top" aria-label="Back to top">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 15l-6-6-6 6" />
          </svg>
        </button>
      )}
    </>
  );
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    if (isAdmin) {
      document.body.setAttribute('data-admin-surface', 'true');
      document.documentElement.setAttribute('data-admin-surface', 'true');
    } else {
      document.body.removeAttribute('data-admin-surface');
      document.documentElement.removeAttribute('data-admin-surface');
    }

    return () => {
      document.body.removeAttribute('data-admin-surface');
      document.documentElement.removeAttribute('data-admin-surface');
    };
  }, [isAdmin]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setReady(true));
    // Ensure CSRF cookie exists for mutation protection
    if (typeof document !== 'undefined' && !document.cookie.includes('csrf_token=')) {
      fetch('/api/auth/csrf', { credentials: 'include' }).catch(() => {});
    }

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, []);

  if (!ready) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#F9FAFB',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: 48,
              height: 48,
              border: '3px solid #fee2e2',
              borderTopColor: '#309cc7',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
              margin: '0 auto 1.5rem',
            }}
          />
          <p style={{ fontWeight: 600, color: '#4a1a1a', fontSize: '1rem', letterSpacing: 1 }}>
            SeaLand Trip
          </p>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  return (
    <AuthProvider>
      <I18nProvider>
        <CurrencyProvider>
          <SiteSettingsProvider>
            <CartProvider>
              {isAdmin ? (
                children
              ) : (
                <div className="public-site-shell">
                  <Navbar />
                  <main id="main-content" className="public-site-main">
                    {children}
                  </main>
                  <Footer />
                  <BackToTop />
                </div>
              )}
              <ToastContainer />
            </CartProvider>
          </SiteSettingsProvider>
        </CurrencyProvider>
      </I18nProvider>
    </AuthProvider>
  );
}
