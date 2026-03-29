import type { Metadata } from 'next';
import { Outfit, Playfair_Display, Inter } from 'next/font/google';
import '@/styles/tokens.css';
import '@/styles/globals.css';
import '@/styles/primitives.css';
import Providers from '@/components/Providers';

const outfit = Outfit({
  variable: '--font-body',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
});

const playfair = Playfair_Display({
  variable: '--font-heading',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
});

const inter = Inter({
  variable: '--font-admin',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'SeaLand Trip | Luxury Yacht Tours & Bosphorus Cruises in Istanbul',
  description:
    'Experience premium Bosphorus cruises, private yacht tours, Turkish night shows, and exclusive Istanbul travel packages. TURSAB licensed (#9362).',
  keywords: [
    'Istanbul tours', 'Bosphorus cruise', 'yacht tour Istanbul', 'luxury boat tour',
    'Turkish night show', 'SeaLand Trip', 'Istanbul travel', 'private yacht charter',
  ],
  metadataBase: new URL('https://sealandtrip.com'),
  openGraph: {
    title: 'SeaLand Trip | Luxury Yacht Tours & Bosphorus Cruises',
    description: 'Experience premium Bosphorus cruises, private yacht tours, and exclusive Istanbul travel packages.',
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
  const jsonLd = {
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
    sameAs: [
      'https://www.instagram.com/sealandtrip',
      'https://www.tiktok.com/@sealandtrip',
    ],
  };

  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={`${outfit.variable} ${playfair.variable} ${inter.variable}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
