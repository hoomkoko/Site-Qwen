import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './tailwind.css';
import './globals.css';

import { ToastProvider } from '@/components/workspace/toast';

const controlSans = localFont({
  src: '../../../storefront/public/fonts/outfit-latin-var.woff2',
  variable: '--font-control-sans',
  display: 'swap',
});

const controlSerif = localFont({
  src: '../../../storefront/public/fonts/playfair-latin-var.woff2',
  variable: '--font-control-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SeaLand Control',
  description: 'Super admin control plane for SeaLand.',
  icons: {
    icon: '/logolar/favicon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${controlSans.variable} ${controlSerif.variable}`}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
