import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import Script from 'next/script';
import './tailwind.css';

import { ToastProvider } from '@/components/ui';

const controlSans = Inter({
  subsets: ['latin'],
  variable: '--font-control-sans',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const controlHeading = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-control-heading',
  display: 'swap',
  weight: ['600', '700'],
});

export const metadata: Metadata = {
  title: 'SeaLand Control',
  description: 'Super admin control plane for SeaLand.',
  icons: {
    icon: '/logolar/favicon.png',
  },
};

const chunkRecoveryScript = `
(function () {
  var reloadKey = 'super-admin-static-reload-at';
  function isNextStaticAsset(url) {
    return typeof url === 'string' && url.indexOf('/_next/static/') !== -1;
  }
  function reloadOnce() {
    try {
      var lastReload = Number(sessionStorage.getItem(reloadKey) || '0');
      if (Date.now() - lastReload < 10000) return;
      sessionStorage.setItem(reloadKey, String(Date.now()));
    } catch (error) {
      // Storage can be unavailable in private browsing; still try to recover.
    }
    window.location.reload();
  }
  function messageLooksLikeChunkFailure(message) {
    return (
      typeof message === 'string' &&
      (message.indexOf('ChunkLoadError') !== -1 ||
        message.indexOf('Loading chunk') !== -1 ||
        message.indexOf('Failed to fetch dynamically imported module') !== -1 ||
        message.indexOf('/_next/static/') !== -1)
    );
  }
  window.addEventListener(
    'error',
    function (event) {
      var target = event.target;
      var assetUrl = target && (target.src || target.href);
      if (isNextStaticAsset(assetUrl) || messageLooksLikeChunkFailure(event.message)) {
        reloadOnce();
      }
    },
    true
  );
  window.addEventListener('unhandledrejection', function (event) {
    var reason = event.reason;
    var message = reason && (reason.message || String(reason));
    if (messageLooksLikeChunkFailure(message)) reloadOnce();
  });
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${controlSans.variable} ${controlHeading.variable}`}>
      <body>
        <Script
          id="super-admin-static-recovery"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: chunkRecoveryScript }}
        />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
