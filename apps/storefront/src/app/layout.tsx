import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Cormorant_Garamond } from 'next/font/google';
import '@/styles/tailwind.css';
import '@/styles/tokens.css';
import '@/styles/globals.css';
import '@/styles/base.css';
import '@/styles/typography.css';
import '@/styles/layout.css';
import '@/styles/surfaces.css';
import '@/styles/components/buttons.css';
import '@/styles/components/forms.css';
import '@/styles/components/cards.css';
import '@/styles/components/navbar.css';
import '@/styles/components/footer.css';
import '@/styles/components/chips.css';
import '@/styles/components/overlays.css';
import '@/styles/components/hero.css';
import '@/styles/components/reviews.css';
import '@/styles/components/blog.css';
import '@/styles/components/checkout.css';
import '@/styles/motion.css';
import '@/styles/utilities.css';
import '@/styles/home.css';
import '@/styles/tours.css';
import '@/styles/pages/about.css';
import '@/styles/pages/profile.css';
import '@/styles/patch.css';
import Providers from '@/components/Providers';

const BASE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL || 'https://sitesealandtrip.duckdns.org'
).replace(/\/$/, '');

const inter = localFont({
  src: '../../public/fonts/inter-latin-var.woff2',
  variable: '--font-public-sans',
  display: 'swap',
  weight: '100 900',
  adjustFontFallback: 'Arial',
});

const cormorant = Cormorant_Garamond({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-public-serif',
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
  metadataBase: new URL(BASE_URL),
  openGraph: {
    title: 'SeaLand Trip | Luxury Yacht Tours & Bosphorus Cruises',
    description:
      'Experience premium Bosphorus cruises, private yacht tours, and exclusive Istanbul travel packages.',
    url: BASE_URL,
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
    icon: '/logolar/favicon.png',
  },
  other: {
    'theme-color': '#4D7C8A',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const shouldLoadMaterialSymbols = process.env.NEXT_PUBLIC_ENABLE_MATERIAL_SYMBOLS !== 'false';
  const orgLd = {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    name: 'SeaLand Trip',
    url: BASE_URL,
    logo: `${BASE_URL}/images/logo.png`,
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
    url: BASE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${BASE_URL}/tours?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="en">
      <head>
        {/* Material Symbols Outlined — required for icon ligatures used on PDP
            (schedule, check, flash_on, directions_boat, person_celebrating, etc.) */}
        {shouldLoadMaterialSymbols ? (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link
              rel="stylesheet"
              href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
            />
          </>
        ) : null}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd) }}
        />
      </head>
      <body className={`${inter.variable} ${cormorant.variable}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
