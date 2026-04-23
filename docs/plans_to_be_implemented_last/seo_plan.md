# SEO & GEO Geliştirme Yol Haritası — SeaLand Trip

> **Son Güncelleme:** 4 Nisan 2026
> **Proje:** sealand-next (Next.js 16.1.6 · React 19 · Tailwind CSS v4 · Prisma 7.5 · PostgreSQL 17)
> **Geçici Domain:** `https://sitesealandtrip.duckdns.org/` → **Hedef Domain:** `https://sealandtrip.com`
> **Altyapı:** Docker (3-stage) · Coolify · Traefik (reverse proxy/SSL) · VPS Frankfurt · **CDN yok** (gelecekte Cloudflare planlanıyor)
> **Amaç:** Google organik sıralama + Gemini / ChatGPT / Perplexity gibi üretken yapay zeka motorlarında güvenilir kaynak referansı (GEO)

---

## İÇİNDEKİLER

1. [Mevcut Durum Analizi](#1--mevcut-durum-analizi)
2. [Teknik SEO ve Mimari Gereksinimler](#2--teknik-seo-ve-mimari-gereksinimler)
3. [Semantik Web ve Yapılandırılmış Veri (Schema.org)](#3--semantik-web-ve-yapılandırılmış-veri-schemaorg)
4. [On-Page SEO Standardizasyonu](#4--on-page-seo-standardizasyonu)
5. [GEO (Generative Engine Optimization) Stratejileri](#5--geo-generative-engine-optimization-stratejileri)
6. [Geliştirme Öncelikleri (Sprint Checklist)](#6--geliştirme-öncelikleri-sprint-checklist)
7. [Alınan Kararlar & Notlar](#7--alınan-kararlar--notlar)

---

## 1 — Mevcut Durum Analizi

### 1.1 — Şirket Bilgileri

| Bilgi | Değer |
|-------|-------|
| Şirket Adı | Sea & Land Tourism (SeaLand Trip) |
| TURSAB Lisans No | **9362** |
| Kuruluş Yılı | **1989** |
| Telefon | **+90 543 926 63 70** |
| Adres | Hobyar, Ankara Caddesi, Cağaloğlu Ykş. NO: 19/A, 34112 İstanbul — Turkey |
| Google Maps | https://maps.app.goo.gl/YouNxna1RJ3mAyQ4A |
| Diller | Türkçe, İngilizce, Rusça, İspanyolca, Fransızca |
| Para Birimleri | EUR, USD, TRY, GBP |
| Varsayılan Dil | İngilizce (`en`) |

### 1.2 — Mevcut Pozitif Uygulamalar

| Alan | Durum | Dosya |
|------|-------|-------|
| Root layout metadata (OG, Twitter, title, description) | ✅ Mevcut | `src/app/layout.tsx` |
| TravelAgency + WebSite JSON-LD (root) | ✅ Mevcut | `src/app/layout.tsx` |
| Tur detay: `generateMetadata` + canonical + TouristAttraction JSON-LD | ✅ Mevcut | `src/app/tours/[id]/page.tsx` |
| Tur detay: hem ID hem slug ile erişim çalışıyor (dual lookup) | ✅ Mevcut | `src/app/tours/[id]/page.tsx` |
| Blog detay: `generateMetadata` + BlogPosting JSON-LD | ✅ Mevcut | `src/app/blog/[slug]/page.tsx` |
| Dinamik sitemap (turlar, blog, kategoriler, lokasyonlar) | ✅ Mevcut | `src/app/sitemap.ts` |
| robots.ts (admin/checkout/profile disallow) | ✅ Mevcut | `src/app/robots.ts` |
| next/image AVIF + WebP desteği | ✅ Mevcut | `next.config.ts` |
| Font display: swap (FCP koruması) | ✅ Mevcut | `src/app/layout.tsx` |
| HTTPS yönlendirmesi + HSTS preload | ✅ Mevcut | `next.config.ts` |
| Blog modelde SEO alanları (metaDescription, focusKeyphrase, seoScore, readability, isCornerstone) | ✅ Mevcut | `prisma/schema.prisma` |
| Tour modelde slug (unique, indexed) | ✅ Mevcut | `prisma/schema.prisma` |
| Sentry client/server/edge monitoring | ✅ Mevcut | `sentry.*.config.ts` |
| Standalone Docker output | ✅ Mevcut | `next.config.ts` |
| ISR ana sayfa (revalidate: 300) | ✅ Mevcut | `src/app/page.tsx` |

### 1.3 — Tespit Edilen Kritik Eksikler

| Eksik | Etki | Öncelik |
|-------|------|---------|
| Tur listeleme sayfasında (`/tours`) metadata export yok | Google SERP'te zayıf snippet | **Kritik** |
| Blog listeleme sayfasında (`/blog`) metadata yok, client-side fetch | Botlar blog içeriği görmüyor | **Kritik** |
| About, Contact, FAQs sayfaları `'use client'` — SSR yok | İndexleme sorunu | **Kritik** |
| FAQ sayfasında FAQPage JSON-LD yok | Rich snippet kaybı + GEO kaybı | **Kritik** |
| `/tours/[id]` → ID ile erişimde slug'a 301 redirect yok | Duplicate content riski | **Kritik** |
| Google Search Console kurulu değil, sitemap submit edilmemiş | İndexleme takibi yok | **Kritik** |
| Hreflang etiketleri yok (5 dil mevcut ama client-side switch) | Uluslararası SEO sıfır | Yüksek |
| robots.ts'de `/api/`, `/login`, `/register` disallow eksik | Crawl budget israfı | Yüksek |
| Breadcrumb UI component mevcut ama sayfalarda kullanılmıyor | Yapısal anlam eksik | Yüksek |
| Hero görsellerde `priority` attribute yok | LCP gecikmesi | Yüksek |
| CDN kullanılmıyor — görseller origin'den servis ediliyor | TTFB / LCP yavaşlığı | Yüksek |
| Domain ~15+ dosyada hardcoded (`sealandtrip.com`) — `NEXT_PUBLIC_BASE_URL` env var kullanılmıyor | Domain geçişinde toplu değişiklik gerekir | Yüksek |
| `email.ts`'de eski sslip.io domain'i fallback olarak kalmış | E-postalarda yanlış link riski | Orta |
| GalleryImage modelinde title/caption/description alanları yok | Görsel SEO zayıf | Orta |
| Activities sayfası "Coming Soon" placeholder — işlevsel değil | Boş sayfa indexlenme riski | Düşük |

---

## 2 — Teknik SEO ve Mimari Gereksinimler

### 2.1 — Domain Yönetimi

**Mevcut durum:** Geçici domain `https://sitesealandtrip.duckdns.org/` kullanılıyor. Hedef production domain `https://sealandtrip.com` olacak.

```
KRİTİK SORUNLAR:

1. Domain ~15+ dosyada hardcoded: layout.tsx, sitemap.ts, robots.ts, 
   tour/blog page.tsx dosyaları doğrudan "https://sealandtrip.com" yazılmış.
   → Tüm referanslar process.env.NEXT_PUBLIC_BASE_URL üzerinden çekilmeli.

2. email.ts fallback domain'i eski sslip.io adresi — güncellenmeli.

3. Domain geçişinde yapılacaklar:
   a) DNS kayıtları (A/CNAME → VPS IP)
   b) Coolify'da domain tanımı güncelleme
   c) Traefik Let's Encrypt SSL sertifikası otomatik alacak
   d) Eski domain'den (duckdns) yeni domain'e 301 redirect
   e) Google Search Console'da yeni domain doğrulama
   f) sitemap.xml URL'lerinin yeni domain'e güncellenmesi (env var ile otomatik)
```

### 2.2 — SSR / SSG / ISR Rendering Stratejisi

**Kural:** Arama motorlarına ve LLM crawler'larına açık her sayfa, ilk HTTP yanıtında tam HTML içeriğini döndürmelidir. `'use client'` direktifi olan sayfalar yalnızca bot JavaScript çalıştırırsa indexlenir — bu garanti değildir.

#### Sayfa Bazlı Rendering Matrisi

| Rota | Mevcut | Hedef Strateji | Neden |
|------|--------|----------------|-------|
| `/` (Ana Sayfa) | SSR (`revalidate: 300`) | ✅ Doğru — ISR 5dk yeterli | Turlar sık değişir, full SSG uygun değil |
| `/tours` | SSR (`force-dynamic`) | **ISR `revalidate: 600`** olarak değiştir | force-dynamic her istekte DB çağırır, gereksiz yük |
| `/tours/[slug]` | SSR (generateMetadata) | SSR + `generateStaticParams` ile popüler turları **SSG prerender** yap | Popüler turlar anında yüklenmeli |
| `/blog` | ❌ Client-side fetch | **SSR (Server Component)** — data server'da çekilmeli | İçerik bot'a görünmüyor |
| `/blog/[slug]` | SSR (generateMetadata) | SSR + `generateStaticParams` ile yayınlanmış postları **SSG prerender** yap | Blog içeriği nadiren değişir |
| `/about` | ❌ Client Component | **Statik SSG** — build-time render | İçerik statik, DB bağımlılığı yok |
| `/contact` | ❌ Client Component | **Hibrit:** Statik shell (SSG) + form client component | Form dışı kısım statik |
| `/faqs` | ❌ Client Component | **Statik SSG** + accordion client component | FAQ verileri statik (hardcoded) — **karar: statik kalacak** |
| `/activities` | ❌ Client Component ("Coming Soon") | **Statik SSG** — placeholder içerik, DB bağımlılığı yok | Veri DB'den geliyor ama sayfa şu an Coming Soon |

#### Mühendislik Uygulama Kuralları

```
Kural 1: Hiçbir public sayfa dosyasının başında 'use client' olmamalı.
         Client interactivity Server Component'in child'ı olarak ayrılmalı.

Kural 2: generateStaticParams() kullanılan sayfalarda fallback: 'blocking' 
         davranışını sağlamak için dynamicParams = true bırakılmalı.

Kural 3: API'den veri çeken tüm public page.tsx dosyaları import { prisma } 
         ile doğrudan veritabanına gitmeli — kendi API route'unu çağırmamalı.
         (Next.js Server Component zaten sunucuda çalışır, ek HTTP hop gereksiz.)

Kural 4: ISR sayfalarında revalidate değeri iş mantığına göre belirlenmeli:
         - Turlar: 600s (10dk) — fiyat/slot değişebilir
         - Blog: 3600s (1 saat) — nadiren güncellenir
         - Statik sayfalar: false (build-time, yalnızca deploy'da güncellenir)
```

#### `generateStaticParams` Implementasyonu

```typescript
// src/app/tours/[slug]/page.tsx (rename sonrası)
export async function generateStaticParams() {
  const tours = await prisma.tour.findMany({
    where: { status: 'ACTIVE' },
    select: { slug: true },
    orderBy: { rating: 'desc' },
    take: 50,
  });
  return tours.filter(t => t.slug).map((t) => ({ slug: t.slug! }));
}

// src/app/blog/[slug]/page.tsx
export async function generateStaticParams() {
  const posts = await prisma.post.findMany({
    where: { status: 'published' },
    select: { slug: true },
  });
  return posts.map((p) => ({ slug: p.slug }));
}
```

### 2.3 — `/tours/[id]` → `/tours/[slug]` URL Geçişi

> **Karar:** Geçiş yapılacak. Mevcut yapıda hem ID hem slug çalışıyor (`findFirst({ where: { OR: [{ id }, { slug: id }] } }}`)) ama ID → slug 301 redirect yok, bu duplicate content riski oluşturuyor.

#### Geçiş Planı

```
Adım 1: Tüm Tour kayıtlarının slug alanının dolu olduğunu doğrula.
         Boş slug'lar için otomatik slug üret (generateSEOSlug utility ile).

Adım 2: Route klasörünü rename et:
         src/app/tours/[id]/ → src/app/tours/[slug]/

Adım 3: page.tsx içinde slug bazlı lookup:
         prisma.tour.findUnique({ where: { slug: params.slug } })

Adım 4: Eski ID URL'leri için middleware'de 301 redirect:
         /tours/cm5x3k2j1... → /tours/bosphorus-sunset-cruise
         (CUID pattern tespiti: /^c[a-z0-9]{24,}$/)

Adım 5: Sitemap.ts'i slug bazlı URL'lere güncelle.

Adım 6: Admin panel ve internal link'leri slug bazlı güncelle.
```

```typescript
// src/middleware.ts (veya mevcut proxy.ts'e ekle)
// Eski ID URL'lerinden slug'a 301 redirect
import { NextResponse } from 'next/server';

const CUID_PATTERN = /^c[a-z0-9]{24,}$/;

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  
  // /tours/[cuid] → /tours/[slug] redirect
  const tourIdMatch = path.match(/^\/tours\/(c[a-z0-9]{24,})$/);
  if (tourIdMatch) {
    // DB lookup ile slug bul, slug varsa redirect
    // NOT: Middleware'de doğrudan Prisma kullanılamaz — 
    // internal API veya edge-compatible DB client gerekir
    const res = await fetch(`${request.nextUrl.origin}/api/tours/${tourIdMatch[1]}/slug`);
    if (res.ok) {
      const { slug } = await res.json();
      if (slug) {
        return NextResponse.redirect(
          new URL(`/tours/${slug}`, request.url),
          301
        );
      }
    }
  }
}
```

### 2.3.1 — `/st_tour/[slug]` → `/tours/[slug]` SEO Koruma Planı

> **Karar:** Eski WordPress tur URL yapısı `/st_tour/[slug]`, yeni Next.js tur URL yapısı `/tours/[slug]` olacak. Eski ve yeni slug değerleri birebir aynı kabul edilir; bu yüzden tek dinamik permanent redirect kuralı yeterlidir.

#### Olası SEO Riskleri

- Geçişten sonra Google yeniden tarama ve indexleme yaparken geçici index/sıralama dalgalanması görülebilir.
- Eski `/st_tour/...` URL'leri Search Console'da bir süre `Page with redirect` veya `Not indexed` olarak kalabilir; redirect doğruysa bu normaldir.
- Herhangi bir eski slug yeni tarafta birebir karşılık bulmazsa 301 hedefi `/tours/[slug]` üzerinde 404'e düşer ve link equity aktarımı zayıflar.
- Redirect zinciri oluşursa crawl verimliliği ve canonical sinyal aktarımı zayıflar.
- Sitemap, internal link, canonical veya JSON-LD içinde hâlâ `/st_tour/...` kullanılırsa Google'a karışık sinyal gider.

#### Koruma Adımları

- `next.config.ts` içinde literal `301` kullanılacak:

```typescript
{ source: '/st_tour/:slug', destination: '/tours/:slug', statusCode: 301 }
```

- `/tours/[slug]` sayfalarında canonical ve JSON-LD `url` alanları yalnızca `/tours/[slug]` üretmeli.
- Ana sitemap sadece `/tours/[slug]` URL'lerini içermeli; `/st_tour/[slug]` URL'leri ana sitemap'e eklenmemeli.
- Site içi tur linkleri her zaman `/tours/[slug]` kullanmalı; `/st_tour` iç link olarak kullanılmamalı.
- `/st_tour` yolları robots.txt ile engellenmemeli; Googlebot eski URL'yi tarayıp 301 redirecti görebilmeli.
- `/st_tour` redirectleri en az 1 yıl korunmalı; backlink veya organik trafik alan eski URL'ler varsa mümkünse kalıcı tutulmalı.

#### Audit Planı

- Eski WordPress/Yoast `st_tours-sitemap.xml` üzerinden tüm `/st_tour/[slug]` listesi çıkarılacak.
- Her slug için akış doğrulanacak:

```text
/st_tour/[slug]  → 301 →  /tours/[slug]  → 200
```

- Audit çıktısında 404, 500, redirect chain, redirect loop veya slug uyuşmazlığı olan URL'ler ayrı raporlanacak.
- Sitemap içinde `/st_tour` bulunmadığı ve tüm `/tours/[slug]` URL'lerinin 200 döndüğü doğrulanacak.
- Örnek tur detay sayfalarında canonical ve JSON-LD `url` değerlerinin `/tours/[slug]` olduğu kontrol edilecek.

#### İzleme Planı

- Google Search Console erişimi netleştirilecek; erişim yoksa önce property kurulumu yapılacak.
- Yeni sitemap Search Console'a gönderilecek.
- İlk 2 hafta `Page indexing`, `Redirect error`, 404 raporları ve server loglarındaki `/st_tour` istekleri izlenecek.
- İlk 1-3 ay eski `/st_tour` URL'lerinin index dışına çıkışı, yeni `/tours` URL'lerinin index/trafik trendi ve organik landing page performansı takip edilecek.
- Müdahale kriterleri:
  - Eski URL 404/500 dönüyorsa redirect mapping düzeltilir.
  - Yeni URL yanlış canonical, `noindex` veya 500 dönüyorsa tur detay SEO sinyalleri düzeltilir.
  - Google yeni URL yerine eski ya da alakasız canonical seçiyorsa internal link, sitemap, canonical ve backlink sinyalleri tekrar kontrol edilir.

### 2.4 — Core Web Vitals Hedefleri

| Metrik | Hedef | Mevcut Risk | Aksiyon |
|--------|-------|-------------|---------|
| **LCP** (Largest Contentful Paint) | < 2.5s | Hero görsellere `priority` yok, CDN yok, CDN'den Material Symbols font yükleme | `priority` attr, font self-host, preconnect, gelecekte CDN |
| **INP** (Interaction to Next Paint) | < 200ms | GSAP + ağır client bundle | Dynamic import, code splitting |
| **CLS** (Cumulative Layout Shift) | < 0.1 | Görsellerde eksik width/height, font swap | Image dimension props, font-display hinting |

#### LCP Optimizasyon Checklist

```tsx
// ✅ DOĞRU: Her sayfanın "above the fold" hero görseli
<Image
  src={hero.url}
  alt={hero.alt}
  width={1920}
  height={1080}
  priority                          // <link rel="preload"> enjekte eder
  sizes="100vw"                     // Responsive srcset üretimi için kritik
  placeholder="blur"                // CLS sıfırlama (blurDataURL gerekir)
  blurDataURL={hero.blurDataURL}    // Build-time veya DB'de sakla
/>

// ❌ YANLIŞ: priority yok, sizes yok
<Image src={hero.url} alt="" width={1920} height={1080} />
```

#### CLS Önleme Kuralları

```
Kural: Her <Image> component'inde width + height ZORUNLU.
       fill kullanılacaksa parent div'de aspect-ratio veya fixed height olmalı.

Kural: Google CDN'den yüklenen Material Symbols fontu render-blocking potansiyeli.
       → Her iki icon set (Material Symbols + Lucide React) korunacak.
       → Material Symbols CDN link'ine preconnect ekle:
         <link rel="preconnect" href="https://fonts.googleapis.com" />
         <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />

Kural: Skeleton/placeholder kullanımı: Veri yüklenirken layout kayması yaşanmaması 
       için her async veri bloğunun aynı boyutta skeleton'ı olmalı.
```

### 2.5 — robots.ts Konfigürasyonu

```typescript
// src/app/robots.ts
import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/profile/',
          '/checkout/',
          '/api/',
          '/login',
          '/register',
          '/forgot-password',
          '/reset-password',
          '/checkout/success',
          '/checkout/failure',
          '/_next/',
          '/404',
        ],
      },
      // AI crawler'lara açık izin (GEO stratejisi — Karar: tam erişim verilecek)
      { userAgent: 'Google-Extended', allow: '/' },
      { userAgent: 'OAI-SearchBot', allow: '/' },
      { userAgent: 'PerplexityBot', allow: '/' },
      { userAgent: 'ClaudeBot', allow: '/' },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
```

> **GEO Kararı:** AI crawler'lara tam erişim verilecek. Amaç: "İstanbul'da nereye gidilir?", "En iyi Boğaz turu hangisi?" gibi sorgularda LLM'lerin SeaLand Trip'i kaynak olarak göstermesi. Bu bilinçli bir tercih.

### 2.6 — sitemap.xml Geliştirmeleri

**Mevcut sitemap.ts zaten kapsamlı.** Eklenecekler:

```typescript
// src/app/sitemap.ts — URL'ler slug bazlı olacak (/tours/[id] → /tours/[slug] sonrası)
// baseUrl'yi env var'dan al:
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';

// Tur URL'leri slug bazlı:
tours.map(t => ({
  url: `${baseUrl}/tours/${t.slug}`, // ID değil slug
  lastModified: t.updatedAt,
  changeFrequency: 'weekly' as const,
  priority: 0.8,
})),

// Sitemap Index (tur sayısı 5000'i aşarsa)
// Şu an gerekli değil — 50k URL sınırına yaklaşıldığında bölünmeli
```

### 2.7 — HTTP Header SEO Konfigürasyonu

```typescript
// next.config.ts → headers() içine eklenecekler
{
  source: '/:path*',
  headers: [
    // Mevcut security header'lar korunur, ek olarak:
    {
      key: 'X-Robots-Tag',
      value: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    },
  ],
},
// Admin route'larına noindex
{
  source: '/admin/:path*',
  headers: [
    { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  ],
},
```

### 2.8 — `trailingSlash` Konfigürasyonu

**Mevcut durum:** `next.config.ts`'de `trailingSlash` tanımlı değil → Next.js varsayılanı `false`.

```typescript
// next.config.ts'e ekle — açık tanımlama
const nextConfig = {
  trailingSlash: false,
  // ... mevcut config
};
```

> Açıkça `false` tanımlamak, tüm URL'lerin trailing slash olmadan serve edileceğini garanti eder. `/tours/` → `/tours` olarak 308 redirect yapılır. Canonical URL'lerde de slash olmayacak.

---

## 3 — Semantik Web ve Yapılandırılmış Veri (Schema.org)

### 3.1 — JSON-LD Mimari Kuralı

**Kural:** Her JSON-LD bloğu, ilgili `page.tsx` Server Component'inin return değerine `<script type="application/ld+json">` olarak enjekte edilmelidir. Client component içine KONULMAZ. JSON-LD global bir layout'a değil, her sayfaya ait verilerle sayfa bazlı render edilmelidir.

```tsx
// ✅ DOĞRU: Server Component içinde
export default async function TourDetailPage({ params }: Props) {
  const tour = await getTour(params.slug);
  const jsonLd = buildTourJsonLd(tour);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TourDetailClient tour={tour} />
    </>
  );
}

// ❌ YANLIŞ: Client component içinde useEffect ile enjekte
```

### 3.2 — Sayfa Bazlı JSON-LD Şemaları

#### A) Root Layout — `TravelAgency` + `WebSite` (✅ Mevcut — Güncelleme Gerekli)

```typescript
// src/lib/schema/organization.ts
export function buildOrganizationSchema() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    '@id': `${baseUrl}/#organization`,
    name: 'SeaLand Trip',
    legalName: 'Sea & Land Tourism',
    url: baseUrl,
    logo: {
      '@type': 'ImageObject',
      url: `${baseUrl}/logolar/sealandlogo.png`,
      width: 300,
      height: 100,
    },
    image: `${baseUrl}/images/og-home.jpg`,
    description: 'TURSAB licensed travel agency offering premium Bosphorus cruises, yacht charters, and luxury Istanbul tour experiences since 1989.',
    telephone: '+90 543 926 63 70',
    email: 'info@sealandtrip.com',
    foundingDate: '1989',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Hobyar, Ankara Caddesi, Cağaloğlu Ykş. NO: 19/A',
      addressLocality: 'Istanbul',
      addressRegion: 'Istanbul',
      postalCode: '34112',
      addressCountry: 'TR',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 41.0082,
      longitude: 28.9784,
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
      opens: '09:00',
      closes: '21:00',
    },
    sameAs: [
      'https://www.instagram.com/sealandtrip',
      'https://www.tiktok.com/@sealandtrip',
    ],
    priceRange: '€€',
    currenciesAccepted: 'EUR, USD, TRY, GBP',
    paymentAccepted: 'Credit Card, Debit Card',
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: 'TURSAB License',
      identifier: '9362',
      recognizedBy: {
        '@type': 'Organization',
        name: 'TURSAB - Association of Turkish Travel Agencies',
        url: 'https://www.tursab.org.tr',
      },
    },
    knowsAbout: [
      'Bosphorus cruise tours',
      'Istanbul yacht charter',
      'Turkish night show',
      'Private boat tours Istanbul',
      'Luxury travel experiences Turkey',
    ],
  };
}

export function buildWebSiteSchema() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${baseUrl}/#website`,
    name: 'SeaLand Trip',
    url: baseUrl,
    publisher: { '@id': `${baseUrl}/#organization` },
    inLanguage: ['en', 'tr', 'ru', 'es', 'fr'],
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/tours?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}
```

#### B) Tur Detay Sayfası — `TouristAttraction` + `Product` + `AggregateRating` + `Review` + `BreadcrumbList`

```typescript
// src/lib/schema/tour.ts
import type { Tour, Review } from '@prisma/client';

interface TourWithRelations extends Tour {
  reviews: Review[];
  category: { name: string } | null;
  location: { name: string } | null;
}

export function buildTourSchema(tour: TourWithRelations) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  const tourUrl = `${baseUrl}/tours/${tour.slug || tour.id}`;

  const avgRating = tour.reviews.length > 0
    ? tour.reviews.reduce((sum, r) => sum + r.rating, 0) / tour.reviews.length
    : null;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TouristAttraction',
        '@id': `${tourUrl}#attraction`,
        name: tour.title,
        description: tour.description,
        image: tour.mainImage,
        url: tourUrl,
        touristType: tour.category?.name || 'Leisure',
        isAccessibleForFree: false,
        publicAccess: true,
        address: {
          '@type': 'PostalAddress',
          addressLocality: tour.location?.name || 'Istanbul',
          addressCountry: 'TR',
        },
      },
      {
        '@type': 'Product',
        name: tour.title,
        description: tour.description,
        image: tour.mainImage,
        url: tourUrl,
        brand: { '@type': 'Brand', name: 'SeaLand Trip' },
        offers: {
          '@type': 'Offer',
          price: tour.price?.toString() || '0',
          priceCurrency: tour.currency || 'EUR',
          availability: 'https://schema.org/InStock',
          url: tourUrl,
          seller: { '@id': `${baseUrl}/#organization` },
          validFrom: new Date().toISOString().split('T')[0],
        },
        ...(avgRating && {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: avgRating.toFixed(1),
            reviewCount: tour.reviews.length,
            bestRating: 5,
            worstRating: 1,
          },
        }),
        ...(tour.reviews.length > 0 && {
          review: tour.reviews.slice(0, 5).map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.authorName || 'Guest' },
            reviewRating: {
              '@type': 'Rating',
              ratingValue: r.rating,
              bestRating: 5,
            },
            reviewBody: r.comment || '',
            datePublished: r.createdAt?.toISOString().split('T')[0],
          })),
        }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Tours', item: `${baseUrl}/tours` },
          ...(tour.category ? [{
            '@type': 'ListItem',
            position: 3,
            name: tour.category.name,
            item: `${baseUrl}/tours?category=${encodeURIComponent(tour.category.name)}`,
          }] : []),
          {
            '@type': 'ListItem',
            position: tour.category ? 4 : 3,
            name: tour.title,
          },
        ],
      },
    ],
  };
}
```

#### C) Tur Listeleme Sayfası — `ItemList`

```typescript
// src/lib/schema/tourList.ts
export function buildTourListSchema(tours: { title: string; slug: string; id: string }[]) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Istanbul Tours & Experiences',
    description: 'Browse all available tours and experiences in Istanbul by SeaLand Trip.',
    numberOfItems: tours.length,
    itemListElement: tours.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.title,
      url: `${baseUrl}/tours/${t.slug || t.id}`,
    })),
  };
}
```

#### D) Blog Detay Sayfası — `BlogPosting` (✅ Mevcut — Zenginleştirilecek)

```typescript
// src/lib/schema/blogPost.ts
export function buildBlogPostSchema(post: {
  title: string;
  slug: string;
  metaDescription: string | null;
  content: string;
  image: string | null;
  publishedAt: Date | null;
  updatedAt: Date | null;
  categories?: { name: string }[];
}) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription || post.title,
    image: post.image,
    url: `${baseUrl}/blog/${post.slug}`,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt?.toISOString(),
    author: {
      '@type': 'Organization',
      name: 'SeaLand Trip',
      url: baseUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: 'SeaLand Trip',
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/logolar/sealandlogo.png`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${baseUrl}/blog/${post.slug}`,
    },
    inLanguage: 'en',
    keywords: post.categories?.map(c => c.name).join(', '),
    articleSection: post.categories?.[0]?.name || 'Travel',
    wordCount: post.content?.split(/\s+/).length || 0,
  };
}
```

> **Karar:** Blog yazar bilgisi her zaman "SeaLand Trip" (Organization) olarak gösterilecek, bireysel yazar adı kullanılmayacak.

#### E) FAQ Sayfası — `FAQPage` (YENİ — Kritik)

```typescript
// src/lib/schema/faq.ts
interface FAQItem {
  question: string;
  answer: string;
}

export function buildFAQSchema(items: FAQItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
```

> **Karar:** FAQ verileri statik kalacak (admin panelden yönetim gerekmez). Hardcoded `FAQ_DATA` array'i kullanılmaya devam edecek.

#### F) Hakkımızda — `AboutPage`

```typescript
// src/lib/schema/about.ts
export function buildAboutPageSchema() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About SeaLand Trip',
    description: "Learn about SeaLand Trip, Istanbul's premier TURSAB-licensed travel agency (License #9362) for luxury Bosphorus cruises and yacht charters since 1989.",
    mainEntity: { '@id': `${baseUrl}/#organization` },
    url: `${baseUrl}/about`,
  };
}
```

#### G) İletişim Sayfası — `ContactPage` + `LocalBusiness`

```typescript
// src/lib/schema/contact.ts
export function buildContactPageSchema() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact SeaLand Trip',
    url: `${baseUrl}/contact`,
    mainEntity: {
      '@type': 'LocalBusiness',
      '@id': `${baseUrl}/#organization`,
      name: 'SeaLand Trip',
      telephone: '+90 543 926 63 70',
      email: 'info@sealandtrip.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Hobyar, Ankara Caddesi, Cağaloğlu Ykş. NO: 19/A',
        addressLocality: 'Istanbul',
        postalCode: '34112',
        addressCountry: 'TR',
      },
      hasMap: 'https://maps.app.goo.gl/YouNxna1RJ3mAyQ4A',
    },
  };
}
```

### 3.3 — Semantik HTML Etiket Kullanım Kuralları

```
Component yazarken uyulacak semantik HTML kuralları:

1. <article>  → Bağımsız içerik blokları: blog post, tur kartı, review kartı
2. <section>  → Tematik gruplamalar: "Popüler Turlar", "Müşteri Yorumları"
               Her <section>'da bir <h2>-<h6> başlığı ZORUNLU
3. <nav>      → Navigasyon blokları: header, footer, breadcrumb, pagination
4. <aside>    → Yan içerik: sidebar filtreler, related tours, newsletter CTA
5. <main>     → Sayfa ana içeriği: her sayfada bir tane, layout.tsx'te
6. <header>   → Sayfa/bölüm başlığı (site header + section header'lar)
7. <footer>   → Site footer + article footer (yazar, tarih bilgileri)
8. <figure>   → Resimler + caption: her <Image> bir <figure> içinde olmalı
               <figcaption> ile görsel açıklaması eklenmeli
9. <time>     → Tüm tarihler: <time dateTime="2026-04-04">April 4, 2026</time>
10. <address> → Contact sayfasındaki fiziksel/dijital iletişim bilgileri
11. <mark>    → Arama sonuçlarında eşleşen terimler (tours search)
12. <dl>      → Tur detayları (süre, fiyat, kapasite gibi key-value çiftleri):
               <dt>Duration</dt><dd>3 hours</dd>
```

#### Turlarda `<dl>` Kullanım Örneği

```tsx
<dl className="grid grid-cols-2 gap-4">
  <div>
    <dt className="text-sm text-muted-foreground">Duration</dt>
    <dd className="font-semibold">3 hours</dd>
  </div>
  <div>
    <dt className="text-sm text-muted-foreground">Price</dt>
    <dd className="font-semibold">€50 per person</dd>
  </div>
  <div>
    <dt className="text-sm text-muted-foreground">Max Group Size</dt>
    <dd className="font-semibold">12 people</dd>
  </div>
  <div>
    <dt className="text-sm text-muted-foreground">Languages</dt>
    <dd className="font-semibold">English, Turkish</dd>
  </div>
</dl>
```

---

## 4 — On-Page SEO Standardizasyonu

### 4.1 — Meta Etiket Yönetim Sistemi

#### Utility: Merkezi Metadata Builder

```typescript
// src/lib/seo/metadata.ts
import type { Metadata } from 'next';

const SITE_NAME = 'SeaLand Trip';
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
const DEFAULT_OG_IMAGE = `${BASE_URL}/images/og-home.jpg`;

interface SEOConfig {
  title: string;               // Sayfa başlığı (SITE_NAME otomatik eklenir)
  description: string;         // 150-160 karakter
  path: string;                // "/tours", "/blog/my-post"
  ogImage?: string;            // Custom OG image URL
  ogType?: 'website' | 'article';
  publishedTime?: string;      // Article için ISO date
  modifiedTime?: string;
  noindex?: boolean;           // Admin/private sayfalar için
  keywords?: string[];
}

export function buildMetadata(config: SEOConfig): Metadata {
  const fullTitle = `${config.title} | ${SITE_NAME}`;
  const canonicalUrl = `${BASE_URL}${config.path}`;

  return {
    title: fullTitle,
    description: config.description,
    ...(config.keywords && { keywords: config.keywords.join(', ') }),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: fullTitle,
      description: config.description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type: config.ogType || 'website',
      images: [{ url: config.ogImage || DEFAULT_OG_IMAGE, width: 1200, height: 630 }],
      locale: 'en_US',
      ...(config.publishedTime && { publishedTime: config.publishedTime }),
      ...(config.modifiedTime && { modifiedTime: config.modifiedTime }),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: config.description,
      images: [config.ogImage || DEFAULT_OG_IMAGE],
    },
    ...(config.noindex && {
      robots: { index: false, follow: false },
    }),
  };
}
```

#### Kullanım Örneği

```typescript
// src/app/tours/page.tsx
import { buildMetadata } from '@/lib/seo/metadata';

export const metadata = buildMetadata({
  title: 'All Tours — Istanbul Bosphorus Cruises & Yacht Charters',
  description: 'Explore Istanbul with premium Bosphorus cruise tours, sunset yacht experiences, and Turkish night shows. Book online with secure payment.',
  path: '/tours',
  keywords: ['Istanbul tours', 'Bosphorus cruise', 'yacht charter Istanbul', 'Turkish night show'],
});
```

### 4.2 — H1-H6 Başlık Hiyerarşisi Kuralları

```
HER SAYFA İÇİN ZORUNLU KURALLAR:

1. Her sayfada TAM BİR <h1> olmalı — ne fazla ne eksik.
   → layout.tsx'teki site adı <h1> DEĞİLDİR, o <span> veya <p> olmalı.
   → <h1>, sayfa içeriğinin ana başlığıdır.

2. <h1> içinde birincil anahtar kelime (primary keyword) bulunmalı.
   → /tours sayfası: <h1>Istanbul Tours & Bosphorus Cruise Experiences</h1>
   → /tours/[slug]: <h1>{tour.title}</h1>
   → /blog/[slug]: <h1>{post.title}</h1>

3. Başlıklar sıralı atlanmamalı:
   ✅ h1 → h2 → h3 → h2 → h3
   ❌ h1 → h3 (h2 atlandı)
   ❌ h1 → h4 (h2 ve h3 atlandı)

4. Görsel amaçlı büyük/küçük text için başlık etiketi KULLANILMAZ.
   → Büyük görünen text: <p className="text-3xl font-bold"> (stil ile boyutla)
   → Başlık etiketi: yalnızca gerçek içerik hiyerarşisi için
```

#### Sayfa Bazlı H1 Haritası

| Sayfa | H1 İçeriği | Anahtar Kelime Stratejisi |
|-------|-----------|--------------------------|
| `/` (Ana Sayfa) | `Premium Istanbul Tours & Bosphorus Cruise Experiences` | Brand + primary keyword |
| `/tours` | `Explore All Istanbul Tours` | Genel tur arama niyeti |
| `/tours/[slug]` | `{tour.title}` (dinamik) | Spesifik tur adı (long-tail) |
| `/blog` | `SeaLand Trip Travel Blog` | Blog + brand |
| `/blog/[slug]` | `{post.title}` (dinamik) | Makalenin hedef keyphrase'i |
| `/about` | `About SeaLand Trip — Istanbul Tour Operator Since 1989` | Brand + otorite |
| `/contact` | `Contact SeaLand Trip` | Brand + contact intent |
| `/faqs` | `Frequently Asked Questions` | FAQ intent |
| `/activities` | `Istanbul Activities & Experiences` | Activity discovery intent |

### 4.3 — SEO Uyumlu URL Yapılandırması

#### Slug Kuralları (Tur & Blog)

```typescript
// src/lib/seo/slugify.ts
export function generateSEOSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g')
    .replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}
```

#### URL Standartları

```
✅ DOĞRU URL Yapıları:
/tours/bosphorus-sunset-cruise          → Slug bazlı, açıklayıcı
/blog/best-istanbul-tours-2026          → Yıl + keyword
/tours?category=yacht-tours             → Filtreleme query param, canonical /tours

❌ YANLIŞ URL Yapıları:
/tours/cm5x3k2j100028yl606v93cds       → CUID (anlamsız) — slug ZORUNLU
/tours/123                              → Numeric ID — slug kullan
/tours/bosphorus_sunset_cruise          → Underscore — tire kullan
/tours/BOSPHORUS-SUNSET-CRUISE          → Uppercase — lowercase yap
```

### 4.4 — Her Sayfa İçin Metadata Tanım Tablosu

| Sayfa | title | description (max 160 char) | canonical |
|-------|-------|---------------------------|-----------|
| `/` | `SeaLand Trip — Premium Istanbul Tours & Bosphorus Cruises` | `Book luxury Bosphorus cruises, sunset yacht tours, and Turkish night shows in Istanbul. TURSAB licensed (#9362), secure online booking since 1989.` | `https://sealandtrip.com` |
| `/tours` | `All Tours — Istanbul Bosphorus Cruises & Yacht Charters \| SeaLand Trip` | `Explore Istanbul with premium Bosphorus cruise tours, sunset yacht experiences, and Turkish night shows. Book online with secure payment.` | `https://sealandtrip.com/tours` |
| `/tours/[slug]` | `{tour.title} \| SeaLand Trip` | İlk 155 karakter `tour.description` | `https://sealandtrip.com/tours/{slug}` |
| `/blog` | `Travel Blog — Istanbul Travel Guide & Tips \| SeaLand Trip` | `Istanbul travel guide, Bosphorus cruise tips, and SeaLand Trip experience stories. Plan your perfect Istanbul trip.` | `https://sealandtrip.com/blog` |
| `/blog/[slug]` | `{post.title} \| SeaLand Trip Blog` | `post.metaDescription` | `https://sealandtrip.com/blog/{slug}` |
| `/about` | `About Us — Istanbul Tour Operator Since 1989 \| SeaLand Trip` | `SeaLand Trip: TURSAB-licensed travel agency (#9362) offering premium Bosphorus cruises, yacht charters, and Istanbul experiences since 1989.` | `https://sealandtrip.com/about` |
| `/contact` | `Contact Us \| SeaLand Trip` | `Get in touch with SeaLand Trip for tour bookings, group inquiries, and custom Istanbul experiences. Call +90 543 926 63 70.` | `https://sealandtrip.com/contact` |
| `/faqs` | `Frequently Asked Questions \| SeaLand Trip` | `Find answers about booking, cancellation, payment methods, tour details, group discounts, and more at SeaLand Trip.` | `https://sealandtrip.com/faqs` |
| `/activities` | `Istanbul Activities & Experiences \| SeaLand Trip` | `Discover unique Istanbul activities: Bosphorus dinner cruises, private yacht charters, Turkish bath experiences, and cultural tours.` | `https://sealandtrip.com/activities` |

---

## 5 — GEO (Generative Engine Optimization) Stratejileri

> **GEO Nedir?** Gemini, ChatGPT, Perplexity gibi LLM-tabanlı arama motorlarının içeriğinizi kaynak olarak kullandığı ve yanıtlarında referans gösterdiği optimizasyon stratejileridir. Geleneksel SEO'dan farklı olarak, GEO'da hedef "sıralama" değil "atıf (citation)" almaktır.

> **Hedef Senaryo:** Bir kullanıcı ChatGPT'ye "İstanbul'da nereye gidilir?" veya Gemini'ye "best Bosphorus cruise recommendation" diye sorduğunda, LLM yanıtında SeaLand Trip referans gösterilmeli.

### 5.1 — LLM'lerin İçerik Tüketim Prensipleri

```
LLM'ler geleneksel web crawler'lardan farklı şekilde içerik tüketir:

1. BAĞLAMSAL ANLAM: Anahtar kelime yoğunluğu yerine, cümle düzeyinde 
   anlamsal netlik arar. "Bu tur 3 saat sürer" > "3 saatlik tur deneyimi"

2. OTORİTE SİNYALLERİ: Lisans numaraları, sertifikalar, "TURSAB #9362" 
   gibi doğrulanabilir belgeler LLM güvenilirlik skorunu artırır.

3. YAPILANDIRILMIŞ VERİ: JSON-LD, FAQ schema, definition list (<dl>) 
   yapıları LLM'lerin bilgiyi çıkarmasını kolaylaştırır.

4. DOĞRUDAN CEVAPLAR: LLM'ler "en iyi Boğaz turu hangisi?" gibi sorulara 
   yanıt ararken, ilk paragrafta net bir cevap veren sayfaları tercih eder.

5. TAZE İÇERİK: dateModified, lastReviewed gibi tarih bilgileri 
   LLM'lerin güncellik değerlendirmesinde kullanılır.
```

### 5.2 — FAQ Bileşeni: LLM Dostu Tasarım

#### FAQ Component Mimarisi

```tsx
// src/components/seo/FAQSection.tsx
import { buildFAQSchema } from '@/lib/schema/faq';

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQSectionProps {
  items: FAQItem[];
  heading?: string;
  headingLevel?: 2 | 3;
}

export function FAQSection({ 
  items, 
  heading = 'Frequently Asked Questions', 
  headingLevel = 2 
}: FAQSectionProps) {
  const HeadingTag = `h${headingLevel}` as keyof JSX.IntrinsicElements;
  const jsonLd = buildFAQSchema(items);

  return (
    <section aria-labelledby="faq-heading" itemScope itemType="https://schema.org/FAQPage">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeadingTag id="faq-heading">{heading}</HeadingTag>

      {items.map((item, index) => (
        <details
          key={index}
          itemScope
          itemProp="mainEntity"
          itemType="https://schema.org/Question"
          open={index < 3}
        >
          <summary itemProp="name">{item.question}</summary>
          <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
            <div itemProp="text">
              <p>{item.answer}</p>
            </div>
          </div>
        </details>
      ))}
    </section>
  );
}
```

> **Kritik Not:** `open={index < 3}` — HTML `<details>` elementi varsayılan kapalıdır. Bazı LLM crawler'ları kapalı `<details>` içeriğini okuyamaz. İlk 3 FAQ'yu açık bırakmak hem kullanıcı deneyimi hem LLM erişilebilirliği açısından en iyi pratiktir.

#### Sayfa Bazlı FAQ Stratejisi

| Sayfa | FAQ Kaynağı | Örnek Sorular |
|-------|-------------|---------------|
| `/faqs` (Ana FAQ) | Genel site soruları (statik, hardcoded) | Ödeme yöntemleri, iptal politikası, güvenlik |
| `/tours/[slug]` | Tura özel sorular | "Bu tur ne kadar sürer?", "Çocuklar katılabilir mi?" |
| `/blog/[slug]` | Makale sonunda mini FAQ | Makale konusuyla ilgili 2-3 soru |
| `/about` | Şirket hakkında sorular | "TURSAB lisanslı mı?", "1989'dan beri mi hizmet veriyor?" |
| `/contact` | İletişim soruları | "Çalışma saatleri neler?", "Acil durumda nasıl ulaşabilirim?" |

### 5.3 — Doğrudan Cevap Tasarımları (Answer Box Pattern)

#### Tur Detay Sayfası — Özet Bloğu

```tsx
// Tur detay sayfasının en üstünde, hero image'dan hemen sonra
<section aria-label="Tour Summary">
  <p className="text-lg leading-relaxed">
    The <strong>{tour.title}</strong> is a {tour.duration}-hour {tour.category?.name?.toLowerCase()} 
    experience departing from {tour.departurePoint || 'Istanbul'}, offered by SeaLand Trip, 
    a TURSAB-licensed travel agency (License #9362) operating since 1989. 
    Prices start from <strong>€{tour.price}</strong> per person.
  </p>

  <dl className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
    <div><dt>Duration</dt><dd>{tour.duration} hours</dd></div>
    <div><dt>Price</dt><dd>From €{tour.price}/person</dd></div>
    <div><dt>Group Size</dt><dd>Max {tour.maxGroupSize} people</dd></div>
    <div><dt>Rating</dt><dd>{tour.rating}/5 ({tour.reviewCount} reviews)</dd></div>
  </dl>
</section>
```

#### Blog Yazıları — TL;DR Pattern

```tsx
// Her blog yazısının başına, içeriğin 2-3 cümlelik özeti
<aside className="bg-muted p-4 rounded-lg mb-8" role="note" aria-label="Article Summary">
  <p className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Key Takeaway</p>
  <p className="mt-1">
    {post.metaDescription || post.excerpt}
  </p>
</aside>
```

### 5.4 — Bağlamsal Dil ve Otorite Sinyalleri

```
GEO İÇİN İÇERİK YAZIM KURALLARI:

1. OTORİTE CÜMLELERİ: Her sayfada en az bir doğrulanabilir otorite referansı:
   → "SeaLand Trip, TURSAB (Association of Turkish Travel Agencies) 
      lisanslı bir tur operatörüdür (Lisans No: #9362), 1989'dan beri
      İstanbul'da hizmet vermektedir."
   → "Bu tur, İstanbul Boğazı'nın 30 km'lik rotasını kapsayan 
      Denizcilik Odası onaylı teknelerle gerçekleştirilir."

2. SPESİFİK VERİ: Yuvarlak sayılar yerine spesifik veriler:
   ❌ "Yüzlerce mutlu müşteri"
   ✅ "2024'ten bu yana 3,247 misafiri ağırladık"
   ❌ "Uzun süredir faaliyet gösteriyoruz"  
   ✅ "1989'dan bu yana İstanbul'da tur hizmeti veriyoruz"

3. KARŞILAŞTIRMALI İFADELER:
   → "Unlike standard group tours, our sunset cruise is limited to 
      12 guests for a more intimate experience."

4. KAYNAK REFERANSLARI: Blog yazılarında güvenilir dış kaynaklara link:
   → Istanbul resmi turizm sitesi
   → TURSAB resmi sitesi (tursab.org.tr)
   → TripAdvisor/Google profil linkleri
   
5. GÜNCELLENME TARİHİ: Her sayfada görünür "Last updated" bilgisi:
   → <time dateTime="2026-04-04">Last updated: April 4, 2026</time>
```

### 5.5 — llms.txt Dosyası

```typescript
// src/app/llms.txt/route.ts
import { NextResponse } from 'next/server';

export async function GET() {
  const content = `# SeaLand Trip

> SeaLand Trip is a TURSAB-licensed (License #9362) travel agency based in Istanbul, Turkey,
> offering premium Bosphorus cruises, yacht charters, Turkish night shows,
> and exclusive Istanbul tour experiences since 1989.

## About
- Official website: https://sealandtrip.com
- TURSAB License: #9362
- Founded: 1989
- Location: Hobyar, Ankara Caddesi, Cağaloğlu Ykş. NO: 19/A, 34112 Istanbul, Turkey
- Phone: +90 543 926 63 70
- Languages: English, Turkish, Russian, Spanish, French
- Currencies: EUR, USD, TRY, GBP

## Core Services
- Bosphorus Cruise Tours (sunset, dinner, private)
- Yacht & Boat Charters
- Turkish Night Shows
- Cultural Istanbul Tours
- Group & Corporate Packages

## Key Pages
- Tours: https://sealandtrip.com/tours
- Blog: https://sealandtrip.com/blog
- About: https://sealandtrip.com/about
- Contact: https://sealandtrip.com/contact
- FAQs: https://sealandtrip.com/faqs

## Structured Data
All pages include Schema.org JSON-LD structured data.
Tour pages include Product + TouristAttraction + AggregateRating schemas.
Blog posts include BlogPosting schema with datePublished and dateModified.
FAQ page includes FAQPage schema.

## Content Policies
Content is original and regularly updated.
`;

  return new NextResponse(content, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
```

### 5.6 — Tur Detay Sayfaları İçin GEO Optimizasyonu

```
Tur detay sayfaları GEO açısından en değerli sayfalar. Bir kullanıcı 
"best Bosphorus dinner cruise in Istanbul" diye sorduğunda, LLM'nin 
sayfanızı kaynak göstermesi için:

1. H1'de tur adı + lokasyon: "Bosphorus Dinner Cruise — Istanbul Evening Tour"

2. İlk paragrafta her şeyi özetle (5W1H):
   "The Bosphorus Dinner Cruise is a [WHAT] 3-hour evening cruise [WHEN] 
    departing daily at 7:30 PM from [WHERE] Kabataş pier in Istanbul. 
    The cruise includes [INCLUDES] a full Turkish dinner, live music, 
    and belly dance show. [HOW MUCH] Prices start at €65 per person. 
    [WHO] Operated by SeaLand Trip (TURSAB #9362), serving since 1989."

3. "What's Included" ve "What's NOT Included" bölümleri ayrı <section> ile:
   → LLM'ler bu bilgiyi karşılaştırma yaparken kullanır

4. "Tour Highlights" — kısa maddeler:
   → "Pass under the iconic July 15 Martyrs Bridge"
   → "See the Dolmabahçe Palace illuminated at night"
   → LLM'ler bu maddeleri yanıtlarında bullet point olarak alıntılar

5. Tura özel FAQ (en az 3 soru):
   → "Is dinner included in the Bosphorus cruise price?"
   → "Can children join the evening cruise?"  
   → "What happens if the cruise is cancelled due to weather?"
```

---

## 6 — Geliştirme Öncelikleri (Sprint Checklist)

### SPRINT A — Temel Altyapı (Öncelikli Başlanacaklar)

> Bu sprint'teki her madde tüm diğer SEO/GEO çalışmalarının temelini oluşturur.

- [ ] **A.1** Domain referanslarını merkezileştir — tüm hardcoded `sealandtrip.com` referanslarını `process.env.NEXT_PUBLIC_BASE_URL` ile değiştir (~15+ dosya). `email.ts`'deki eski sslip.io fallback'i güncelle.
- [ ] **A.2** `src/lib/seo/metadata.ts` — Merkezi metadata builder utility oluştur (Bkz. 4.1)
- [ ] **A.3** `src/lib/schema/` klasörü oluştur — JSON-LD builder fonksiyonlarını modüler dosyalara ayır:
  - `organization.ts` (TravelAgency + WebSite)
  - `tour.ts` (Product + TouristAttraction + AggregateRating + BreadcrumbList)
  - `tourList.ts` (ItemList)
  - `blogPost.ts` (BlogPosting)
  - `faq.ts` (FAQPage)
  - `about.ts` (AboutPage)
  - `contact.ts` (ContactPage)
- [ ] **A.4** Blog listeleme sayfasını (`/blog`) SSR'a dönüştür — `'use client'` kaldır, server-side data fetch, metadata ekle
- [ ] **A.5** Tur listeleme sayfasına (`/tours`) metadata + `ItemList` JSON-LD ekle
- [ ] **A.6** About, Contact, FAQs sayfalarını SSR/SSG'ye dönüştür — her birine metadata ekle
- [ ] **A.7** FAQ sayfasına `FAQPage` JSON-LD + `FAQSection` component ekle (GEO kritik)
- [ ] **A.8** robots.ts güncelle — `/api/`, `/login`, `/register`, auth sayfalarını disallow + AI bot izinleri ekle
- [ ] **A.9** `llms.txt` route oluştur (GEO)
- [ ] **A.10** Tüm public sayfalara canonical URL ekle (metadata utility üzerinden)
- [ ] **A.11** `next.config.ts`'e `trailingSlash: false` açık tanımla
- [ ] **A.12** Activities sayfasına noindex ekle (Coming Soon — içerik hazır olana kadar)

### SPRINT B — Zengin Snippet & Yapısal Veri

> Sprint A tamamlandıktan sonra başlanacak. Google ve LLM arama sonuçlarındaki görünürlüğü artıran zengin snippet altyapısı.

- [ ] **B.1** Breadcrumb UI'ı tüm public sayfalara ekle + `BreadcrumbList` JSON-LD
- [ ] **B.2** Tur detay sayfası JSON-LD'sini zenginleştir: `Product` + `Offer` + `Review` schema ekle (Bkz. 3.2.B)
- [ ] **B.3** Blog detay `BlogPosting` schema'sına `wordCount`, `dateModified`, `articleSection` ekle
- [ ] **B.4** Tur detay sayfalarına inline FAQ (`FAQSection` component) ekle — her tur için 3-5 soru
- [ ] **B.5** Contact sayfasına `LocalBusiness` JSON-LD ekle (gerçek adres + Google Maps link)
- [ ] **B.6** About sayfasına `AboutPage` + `Organization` JSON-LD ekle (TURSAB #9362, kuruluş 1989)
- [ ] **B.7** Semantik HTML refactoring: `<article>`, `<section>`, `<dl>`, `<figure>`, `<time>` standartlaştır

### SPRINT C — Performans & Core Web Vitals

> Sprint A ve B ile paralel veya sonrasında uygulanabilir.

- [ ] **C.1** Hero görsellere `priority` + responsive `sizes` attributeleri ekle
- [ ] **C.2** Tüm `<Image>` component'lerine `width` + `height` veya `fill` + parent `aspect-ratio` ekle (CLS)
- [ ] **C.3** Material Symbols CDN font'una `preconnect` hint ekle (font korunacak, Lucide ile birlikte kullanılacak)
- [ ] **C.4** Admin sayfalarını `next/dynamic` ile lazy-load yap (public bundle'dan çıkar)
- [ ] **C.5** GSAP + Leaflet component'lerini `dynamic(() => import(...), { ssr: false })` yap
- [ ] **C.6** Blog/tur görselleri alt text — boş alt text'leri fallback chain ile doldur + admin'de zorunlu kıl
- [ ] **C.7** `generateStaticParams` ile popüler turlar ve yayınlanmış blog postlarını SSG prerender yap

### SPRINT D — Görsel SEO (Admin Panel Güncellemesi)

> GalleryImage modelinin zenginleştirilmesi — görsel aramalarda sıralama artışı.

- [ ] **D.1** Prisma schema'ya GalleryImage alanları ekle: `title`, `caption`, `description`, `keywords` + migration
- [ ] **D.2** Admin Gallery edit modal'ına yeni SEO alanlarını ekle
- [ ] **D.3** API endpoint'i güncelle (PUT `/api/gallery/[id]`)
- [ ] **D.4** Frontend görselleri `<figure>` + `<figcaption>` pattern'ine dönüştür
- [ ] **D.5** Mevcut boş alt text'leri tespit eden script yaz ve düzelt

### SPRINT E — URL Geçişi & İleri Seviye

> Mimari değişiklik gerektiren işler.

- [ ] **E.1** `/tours/[id]` → `/tours/[slug]` URL geçişi (Bkz. 2.3 — 6 adımlı plan)
  - [ ] Tüm Tour kayıtlarında slug doluluğu doğrula + boş slug'ları otomatik üret
  - [ ] Route klasörünü rename et
  - [ ] Middleware'de eski ID URL'leri için 301 redirect
  - [ ] Sitemap slug bazlı güncelle
- [ ] **E.1a** `/st_tour/[slug]` → `/tours/[slug]` redirect audit ve izleme (Bkz. 2.3.1)
  - [ ] Eski `st_tours-sitemap.xml` slug listesini çıkar
  - [ ] Her slug için `/st_tour/[slug]` → `/tours/[slug]` → 200 akışını doğrula
  - [ ] Sitemap, canonical ve JSON-LD içinde `/st_tour` bulunmadığını kontrol et
  - [ ] GSC ve server loglarında ilk 2 hafta redirect/404 durumunu izle
- [ ] **E.2** Google Search Console kurulumu + sitemap submit + site doğrulama
- [ ] **E.3** Hreflang etiketleri (mevcut client-side i18n yapısı korunarak kısmi çözüm)
- [ ] **E.4** Sentry Web Vitals dashboard — CLS/LCP/INP metrikleri izleme
- [ ] **E.5** Bundle analyzer çalıştır: `ANALYZE=true npm run build`
- [ ] **E.6** Gelecekte: CDN (Cloudflare free tier) kurulumu — görseller ve statik varlıklar için
- [ ] **E.7** Gelecekte: i18n URL routing (`/[lang]/tours`) — middleware + layout refactoring

---

## 7 — Alınan Kararlar & Notlar

> Bu bölümdeki tüm sorular cevaplanmış ve plana entegre edilmiştir.

### Çözümlenen Kararlar

| # | Konu | Karar | Etkisi |
|---|------|-------|--------|
| 1 | **Domain** | Geçici: `sitesealandtrip.duckdns.org`, hedef: `sealandtrip.com`. CDN yok, gelecekte Cloudflare planlanıyor. | Tüm hardcoded domain'ler env var'a taşınacak (Sprint A.1) |
| 2 | **TURSAB & Kuruluş** | Lisans No: **9362**, Kuruluş: **1989** | JSON-LD, about, llms.txt ve otorite sinyallerine yazıldı |
| 3 | **İletişim** | Tel: **+90 543 926 63 70**, Adres: Hobyar, Ankara Cad., Cağaloğlu Ykş. 19/A, 34112 İstanbul. Maps: `goo.gl/YouNxna1RJ3mAyQ4A` | Tüm schema'lara ve metadata'lara işlendi |
| 4 | **URL Yapısı** | `/tours/[id]` → `/tours/[slug]` geçişi **yapılacak**. Eski ID URL'ler 301 redirect edilecek. | Sprint E.1'de planlandı (6 adımlı geçiş) |
| 4a | **Eski WordPress Tur URL'leri** | `/st_tour/[slug]` → `/tours/[slug]` 301 redirect kullanılacak. Slug'lar birebir aynı kabul edilecek. | Sprint E.1a'da redirect audit, GSC izleme ve sitemap/canonical kontrolleri planlandı |
| 5 | **i18n** | 5 dil: en/tr/ru/es/fr (Almanca yok). Varsayılan: **en**. Client-side switch (localStorage). URL routing yok. | hreflang kısmi çözüm Sprint E.3, tam i18n URL Sprint E.7 (gelecek) |
| 6 | **Activities** | Veri DB'den geliyor ama sayfa Coming Soon placeholder. **SSG + noindex** (hazır olana kadar). | Sprint A.12'de noindex eklenecek |
| 7 | **FAQ Yönetimi** | Statik kalacak (admin panel yönetimi gerekmez) | Hardcoded `FAQ_DATA` array korunacak |
| 8 | **Blog Yazarı** | Her zaman **"SeaLand Trip"** (Organization) olarak gösterilecek | BlogPosting schema'da author: Organization |
| 9 | **Material Symbols** | **Kaldırılmayacak** — her iki icon set birlikte kullanılacak | Sprint C.3'te preconnect ekleme |
| 10 | **AI Crawler Politikası** | **Tam erişim** — tüm AI bot'lara izin verilecek. Amaç: LLM arama sonuçlarında kaynak gösterilmek. | robots.ts AI bot izinleri (Sprint A.8), llms.txt (Sprint A.9) |
| 11 | **OG Image** | Dinamik OG image API route **istenmiyor** | Plandan çıkarıldı |
| 12 | **Google Search Console** | **Kurulu değil** — sitemap submit edilmemiş | Sprint E.2'de kurulacak |

### Teknik Notlar (Proje Analizinden)

```
1. Domain hardcoding: ~15+ dosyada "sealandtrip.com" doğrudan yazılmış
   (layout.tsx, sitemap.ts, robots.ts, tour/blog pages). 
   email.ts'de eski sslip.io fallback kalmış.

2. i18n yapısı: Tamamen client-side (I18nContext + localStorage).
   src/lib/i18n.ts'de translate() fonksiyonu ve 
   src/locales/{en,tr,ru,es,fr}.json dosyaları.
   middleware.ts YOK — server-side locale routing yok.

3. Tur lookup: prisma.tour.findFirst({ where: { OR: [{ id }, { slug: id }] } })
   Hem ID hem slug çalışıyor ama ID→slug 301 redirect yok = duplicate content.

4. Activities page: src/app/activities/page.tsx — "Coming Soon" placeholder,
   DB fetch yok, sadece /tours'a yönlendirme linki.

5. Altyapı: Docker → Coolify → Traefik (SSL/reverse proxy) → Next.js container.
   CDN katmanı yok — tüm görseller origin VPS'ten (Frankfurt) servis ediliyor.
```

---

> **Bu doküman yaşayan bir yol haritasıdır.** Sprint'ler tamamlandıkça ilgili maddeler ✅ olarak işaretlenecektir.
