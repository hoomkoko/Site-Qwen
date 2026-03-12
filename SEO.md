# SeaLand Trip — SEO Stratejisi & Uygulama Rehberi

> Bu doküman, Next.js 16 App Router mimarisinde uygulanan ve uygulanması önerilen SEO yapılandırmalarını kapsar.

---

## 1. Mevcut SEO Altyapısı (Uygulananlar)

### 1.1 Metadata API (Next.js App Router)

Next.js `Metadata` API kullanılarak her sayfa için meta bilgileri statik olarak tanımlanmıştır:

```typescript
// src/app/layout.tsx
export const metadata: Metadata = {
  title: 'SeaLand Trip | Luxury Yacht Tours & Bosphorus Cruises in Istanbul',
  description: 'Experience premium Bosphorus cruises, private yacht tours...',
  keywords: ['Istanbul tours', 'Bosphorus cruise', 'yacht tour Istanbul', ...],
  openGraph: { ... },
  twitter: { card: 'summary_large_image', ... },
};
```

**Her sayfa kendi `metadata` export'una sahip olabilir** — bu sayede sayfa bazlı title ve description tanımlanabilir.

### 1.2 Open Graph & Twitter Cards

- **Open Graph**: `og:title`, `og:description`, `og:url`, `og:site_name`, `og:type`, `og:locale`
- **Twitter Cards**: `twitter:card`, `twitter:title`, `twitter:description`
- Sosyal medya paylaşımlarında zengin önizleme sağlar

### 1.3 Semantic HTML

- `<header>`, `<main>`, `<footer>`, `<nav>`, `<section>`, `<article>` kullanılmıştır
- Heading hiyerarşisi (`h1` → `h2` → `h3`) her sayfada korunmuştur
- `<img>` tagları `alt` attribute ile donatılmıştır

### 1.4 Google Fonts (next/font)

- `next/font/google` ile self-hosted fontlar — harici font dosyası isteği yok
- Layout shift (CLS) sıfır — fontlar CSS değişkenleri ile pre-load edilir:
  - `--font-body` (Outfit)
  - `--font-heading` (Playfair Display)
  - `--font-admin` (Inter)

### 1.5 Image Optimization

- AVIF formatı kullanılmıştır (WebP'den ~%20 daha küçük dosya boyutu)
- Statik görseller `public/` dizininde serve edilir
- Öneri: `next/image` ile otomatik lazy loading, responsive srcset ve format dönüşümü eklenmelidir

---

## 2. Uygulanması Gereken SEO İyileştirmeleri

### 2.1 Sayfa Bazlı Metadata

Her sayfa kendi `metadata` veya `generateMetadata` fonksiyonuna sahip olmalıdır:

```typescript
// src/app/tours/page.tsx
export const metadata: Metadata = {
  title: 'Istanbul Tours | Bosphorus Cruises & Yacht Charters — SeaLand Trip',
  description: 'Browse our curated collection of luxury yacht tours, Bosphorus dinner cruises, and private Istanbul excursions.',
  alternates: {
    canonical: 'https://sealandtrip.com/tours',
  },
};
```

**Dinamik sayfalar** için `generateMetadata`:

```typescript
// src/app/tours/[id]/page.tsx
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tour = await getTourById(params.id);
  return {
    title: `${tour.name} | SeaLand Trip`,
    description: tour.shortDescription,
    openGraph: {
      images: [{ url: tour.coverImage, width: 1200, height: 630 }],
    },
  };
}
```

### 2.2 Sitemap.xml (Otomatik Oluşturma)

Next.js App Router built-in sitemap desteği:

```typescript
// src/app/sitemap.ts
import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://sealandtrip.com';
  
  // Statik sayfalar
  const staticPages = [
    '', '/about', '/tours', '/blog', '/faqs', '/policies', '/checkout',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1.0 : 0.8,
  }));

  // Dinamik tur sayfaları
  const tours = State.getTours();
  const tourPages = tours.map((tour) => ({
    url: `${baseUrl}/tours/${tour.id}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  // Blog sayfaları
  const posts = State.getPosts().filter((p) => p.status === 'published');
  const blogPages = posts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  return [...staticPages, ...tourPages, ...blogPages];
}
```

### 2.3 Robots.txt

```typescript
// src/app/robots.ts
import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/profile/', '/checkout/', '/api/'],
      },
    ],
    sitemap: 'https://sealandtrip.com/sitemap.xml',
  };
}
```

### 2.4 JSON-LD Structured Data (Schema.org)

Arama motorlarının içeriği anlaması için yapılandırılmış veri:

#### Organization Schema (layout.tsx)
```typescript
<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{
    __html: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'TravelAgency',
      name: 'SeaLand Trip',
      url: 'https://sealandtrip.com',
      logo: 'https://sealandtrip.com/images/logo.png',
      description: 'Luxury yacht tours and Bosphorus cruises in Istanbul',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Istanbul',
        addressCountry: 'TR',
      },
      sameAs: [
        'https://instagram.com/sealandtrip',
        'https://facebook.com/sealandtrip',
      ],
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.8',
        reviewCount: '1200',
      },
    }),
  }}
/>
```

#### Tour Product Schema (tours/[id])
```typescript
{
  "@context": "https://schema.org",
  "@type": "TouristTrip",
  "name": "Bosphorus Sunset Yacht Cruise",
  "description": "...",
  "image": "...",
  "offers": {
    "@type": "Offer",
    "price": "89",
    "priceCurrency": "EUR",
    "availability": "https://schema.org/InStock"
  },
  "touristType": "Luxury",
  "provider": {
    "@type": "TravelAgency",
    "name": "SeaLand Trip"
  }
}
```

#### Blog Article Schema (blog/[slug])
```typescript
{
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  "headline": "...",
  "author": { "@type": "Person", "name": "..." },
  "datePublished": "...",
  "image": "...",
  "publisher": {
    "@type": "Organization",
    "name": "SeaLand Trip"
  }
}
```

#### FAQ Schema (faqs)
```typescript
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "How do I book a tour?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "..."
      }
    }
  ]
}
```

### 2.5 Canonical URL'ler

Her sayfada canonical URL tanımlayarak duplicate content önleme:

```typescript
export const metadata: Metadata = {
  alternates: {
    canonical: 'https://sealandtrip.com/tours',
    languages: {
      'en': 'https://sealandtrip.com/en/tours',
      'tr': 'https://sealandtrip.com/tr/tours',
    },
  },
};
```

### 2.6 Hreflang (Çok Dilli SEO)

5 dil desteklendiği için hreflang tagları kritik:

```html
<link rel="alternate" hreflang="en" href="https://sealandtrip.com/en/tours" />
<link rel="alternate" hreflang="tr" href="https://sealandtrip.com/tr/tours" />
<link rel="alternate" hreflang="ru" href="https://sealandtrip.com/ru/tours" />
<link rel="alternate" hreflang="es" href="https://sealandtrip.com/es/tours" />
<link rel="alternate" hreflang="fr" href="https://sealandtrip.com/fr/tours" />
<link rel="alternate" hreflang="x-default" href="https://sealandtrip.com/tours" />
```

**Uygulama**: i18n routing için `[lang]` segment kullanımı veya middleware ile dil yönlendirmesi.

### 2.7 next/image Kullanımı

Tüm `<img>` tagları `next/image` ile değiştirilmelidir:

```tsx
import Image from 'next/image';

<Image
  src="/images/bosphorus-cruise.avif"
  alt="Bosphorus sunset yacht cruise in Istanbul"
  width={800}
  height={450}
  priority={isAboveFold}
  placeholder="blur"
  blurDataURL="..."
/>
```

Avantajları:
- Otomatik lazy loading (below-the-fold görsellerda)
- Responsive srcset oluşturma
- WebP/AVIF format dönüşümü
- Boyut optimizasyonu
- CLS (Cumulative Layout Shift) önleme

---

## 3. Teknik SEO Kontrol Listesi

### 3.1 Core Web Vitals

| Metrik | Hedef | Strateji |
|--------|-------|----------|
| **LCP** (Largest Contentful Paint) | < 2.5s | Hero görseli `priority` ile yükleme, font preload, kritik CSS inline |
| **FID/INP** (Interaction to Next Paint) | < 200ms | Ağır JS operasyonları `useTransition` veya web worker'a taşıma |
| **CLS** (Cumulative Layout Shift) | < 0.1 | `next/font` (✅), görsellerde boyut tanımlama, layout skeleton |

### 3.2 Performans Optimizasyonları

- **Code Splitting**: Next.js otomatik sayfa bazlı code splitting yapar (✅)
- **Dynamic Imports**: Admin paneli, editör vb. ağır componentler `next/dynamic` ile lazy load:
  ```tsx
  const AdminDashboard = dynamic(() => import('./AdminDashboard'), {
    loading: () => <Skeleton />,
    ssr: false,
  });
  ```
- **Font Display**: `next/font` ile `display: swap` otomatik (✅)
- **Prefetch**: Next.js `<Link>` viewport'a girince otomatik prefetch yapar (✅)

### 3.3 Crawlability

| Öğe | Durum | Aksiyon |
|-----|-------|---------|
| robots.txt | ❌ | `src/app/robots.ts` oluştur |
| sitemap.xml | ❌ | `src/app/sitemap.ts` oluştur |
| Canonical URLs | ❌ | Her sayfaya `alternates.canonical` ekle |
| Breadcrumbs | ❌ | Tur detay ve blog sayfalarına breadcrumb ekle |
| Internal Links | ✅ | Footer ve mega menü ile güçlü internal linking |

### 3.4 Mobile SEO

- Responsive design (✅) — CSS media queries ve flexbox/grid kullanılıyor
- `viewport` meta tag Next.js tarafından otomatik eklenir (✅)
- Touch-friendly butonlar ve navigation (✅)

---

## 4. İçerik SEO Stratejisi

### 4.1 Blog SEO (Mevcut Altyapı)

Post editörde mevcut SEO araçları:
- **Focus Keyphrase**: Hedef anahtar kelime belirleme
- **SEO Analizi**: 
  - Keyphrase title'da mı?
  - Keyphrase slug'da mı?
  - Keyphrase meta description'da mı?
  - Keyphrase içerikte mi?
  - Title uzunluğu (50-60 karakter)
  - Meta description uzunluğu (120-160 karakter)
- **Readability Analizi**:
  - Ortalama cümle uzunluğu (< 20 kelime)
  - Toplam kelime sayısı (> 300 kelime)
  - Alt başlık dağılımı

### 4.2 Hedef Anahtar Kelimeler

| Sayfa | Primary Keyword | Secondary Keywords |
|-------|----------------|-------------------|
| Ana Sayfa | Istanbul yacht tours | luxury boat tour, Bosphorus cruise |
| Turlar | Istanbul Bosphorus cruise | dinner cruise, private yacht charter |
| Hakkımızda | TURSAB travel agency Istanbul | SeaLand Trip, licensed tour operator |
| Blog | Istanbul travel guide | things to do, hidden gems |
| Tur Detay | [tur adı] + Istanbul | review, price, booking |

### 4.3 URL Yapısı

Next.js App Router temiz URL yapısı sağlar:

```
/                          → Ana Sayfa
/tours                     → Tur Listesi
/tours/bosphorus-sunset    → Tur Detay (slug-based ise ideal)
/blog                      → Blog Listesi
/blog/hidden-gems-istanbul → Blog Yazısı
/about                     → Hakkımızda
/faqs                      → SSS
```

**Öneri**: Tur URL'leri ID yerine slug kullanmalıdır: `/tours/bosphorus-sunset-cruise` > `/tours/1`

---

## 5. Lokal SEO (Istanbul Odaklı)

### 5.1 Google Business Profile
- İşletme profili oluşturulmalı
- NAP (Name, Address, Phone) tutarlılığı sağlanmalı
- Müşteri yorumları teşvik edilmeli

### 5.2 Local Schema Markup
```json
{
  "@context": "https://schema.org",
  "@type": "TravelAgency",
  "name": "SeaLand Trip",
  "priceRange": "€€-€€€",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "...",
    "addressLocality": "Istanbul",
    "postalCode": "34000",
    "addressCountry": "TR"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 41.0082,
    "longitude": 28.9784
  },
  "openingHoursSpecification": {
    "@type": "OpeningHoursSpecification",
    "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
    "opens": "09:00",
    "closes": "20:00"
  }
}
```

### 5.3 Yerel Anahtar Kelime Stratejisi
- "Istanbul boat tour" (yüksek hacim, yüksek rekabet)
- "Bosphorus dinner cruise price" (düşük rekabet, yüksek dönüşüm)
- "private yacht charter Istanbul" (yüksek değerli)
- "best sunset cruise Istanbul" (bilgi amaçlı, blog için ideal)

---

## 6. Teknik Uygulama Öncelikleri

### Yüksek Öncelik
1. ✅ Meta title & description (her sayfa)
2. ✅ Open Graph & Twitter Cards
3. ❌ `sitemap.ts` oluşturma
4. ❌ `robots.ts` oluşturma
5. ❌ JSON-LD yapılandırılmış veri (Organization + TouristTrip + BlogPosting + FAQPage)

### Orta Öncelik
6. ❌ Canonical URL'ler
7. ❌ `next/image` migration
8. ❌ Breadcrumb navigation + schema
9. ❌ Blog yazıları için `generateMetadata`
10. ❌ Tur detay için `generateMetadata`

### Düşük Öncelik
11. ❌ Hreflang implementasyonu (i18n routing)
12. ❌ Service Worker / PWA
13. ❌ AMP sayfaları (opsiyonel)

---

## 7. SEO Monitoring

### Önerilen Araçlar
- **Google Search Console**: İndeksleme, arama performansı, Core Web Vitals
- **Google Analytics 4**: Trafik analizi, kullanıcı davranışı
- **Lighthouse**: Performans, erişilebilirlik, SEO skoru
- **Ahrefs / SEMrush**: Anahtar kelime takibi, backlink analizi

### KPI'lar
- Organic search trafik artışı
- Core Web Vitals geçme oranı
- İndekslenen sayfa sayısı
- Anahtar kelime sıralamaları (top 10)
- Click-through rate (CTR) artışı

---

*Bu doküman, SeaLand Trip Next.js sitesinin SEO altyapısını güçlendirmek için hazırlanmıştır. Uygulanması gereken maddeler öncelik sırasına göre listelenmiştir.*
