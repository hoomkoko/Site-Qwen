import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${controlSans.variable} ${controlHeading.variable}`}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
