import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { DM_Serif_Display } from 'next/font/google';
import '@/styles/tailwind.css';
import '@/styles/tokens.css';
import '@/styles/globals.css';
import '@/styles/primitives.css';
import Providers from '@/components/Providers';

const inter = localFont({
  src: '../../public/fonts/inter-latin-var.woff2',
  variable: '--font-admin',
  display: 'swap',
  weight: '100 900',
  adjustFontFallback: 'Arial',
});

const dmSerif = DM_Serif_Display({
  weight: ['400'],
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SeaLand Trip | Luxury Yacht Tours & Bosphorus Cruises in Istanbul',
  description:
    'Experience premium Bosphorus cruises, private yacht tours, Turkish night shows, and exclusive Istanbul travel packages. TURSAB licensed (#9362).',
  keywords: [
    'Istanbul tours',
    'Bosphorus cruise',
    'yacht tour Istanbul',
    'luxury boat tour',
    'Turkish night show',
    'SeaLand Trip',
    'Istanbul travel',
    'private yacht charter',
  ],
  metadataBase: new URL('https://sealandtrip.com'),
  openGraph: {
    title: 'SeaLand Trip | Luxury Yacht Tours & Bosphorus Cruises',
    description:
      'Experience premium Bosphorus cruises, private yacht tours, and exclusive Istanbul travel packages.',
    url: 'https://sealandtrip.com',
    siteName: 'SeaLand Trip',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SeaLand Trip | Luxury Yacht Tours',
    description: 'Premium Bosphorus cruises and private yacht tours in Istanbul.',
  },
  icons: {
    icon: '/images/favicon.ico',
  },
  other: {
    'theme-color': '#309cc7',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const orgLd = {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    name: 'SeaLand Trip',
    url: 'https://sealandtrip.com',
    logo: 'https://sealandtrip.com/images/logo.png',
    description: 'Luxury yacht tours, Bosphorus cruises, and exclusive Istanbul travel packages.',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Istanbul',
      addressCountry: 'TR',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 41.0082,
      longitude: 28.9784,
    },
    priceRange: '$$',
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '09:00',
      closes: '21:00',
    },
    sameAs: ['https://www.instagram.com/sealandtrip', 'https://www.tiktok.com/@sealandtrip'],
  };

  const websiteLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'SeaLand Trip',
    url: 'https://sealandtrip.com',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: 'https://sealandtrip.com/tours?q={search_term_string}',
      },
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="en">
      <head>
        {/* Material Symbols Outlined — required for icon ligatures used on PDP
            (schedule, check, flash_on, directions_boat, person_celebrating, etc.) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd) }}
        />
      </head>
      <body className={`${inter.variable} ${dmSerif.variable}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
