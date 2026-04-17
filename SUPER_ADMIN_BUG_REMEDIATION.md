# Super-Admin Production Bug Remediation Plan

> **Tarih:** 2025-01  
> **Kapsam:** `apps/super-admin`, `apps/storefront`, `packages/validation`  
> **Ortam:** Production — `sitesealandtrip-admin.duckdns.org` + `sitesealandtrip.duckdns.org`

---

## Tespit Edilen Hatalar

| # | Hata | Sayfa(lar) | Önem |
|---|------|-----------|------|
| 1 | React Error #418 — Hydration Mismatch | `/dashboard` (tüm protected sayfalar) | 🔴 Kritik |
| 2 | CORS — Cross-Origin görsel yüklenememe | `/media`, `/tours/[slug]` | 🔴 Kritik |
| 3 | "Price must be a positive number" — Tur oluşturulamıyor | `/tours/new` (tur oluşturma) | 🟡 Yüksek |

---

## Hata 1: React Error #418 — Hydration Mismatch

### Kök Neden

`apps/super-admin/src/components/shell/super-admin-shell.tsx` dosyasında `sidebarCollapsed` state'i `useState` initializer'ı içinde `localStorage` okuyor:

```tsx
// ❌ HATALI — Server'da false, client'ta "true" olabilir → hydration mismatch
const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
});
```

Server-side render sırasında `typeof window === 'undefined'` → `false` döner. Client tarafında localStorage'da `"true"` varsa → `true` döner. Bu fark React'ın HTML'i client tree ile eşleştirememesine (hydration mismatch) neden olur ve **React Error #418** üretir.

### Çözüm

`useState` initializer'ını sabit `false` değerine çek, localStorage okumayı `useEffect`'e taşı:

```tsx
// ✅ DOĞRU — Server ve client ilk render'da aynı değer
const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

useEffect(() => {
  try {
    const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    if (saved === 'true') setSidebarCollapsed(true);
  } catch {}
}, []);
```

### Değişen Dosya

- `apps/super-admin/src/components/shell/super-admin-shell.tsx`

### Doğrulama

1. Production build al: `cd apps/super-admin && pnpm build`
2. Dashboard sayfasını aç → Console'da React Error #418 **olmamalı**
3. Sidebar'ı collapse et → Sayfayı yenile → Sidebar collapsed kalmalı (localStorage çalışıyor)

---

## Hata 2: CORS — Cross-Origin Görsel Yüklenememe

### Kök Neden

İki ayrı sorun bir arada:

**A) Super-admin `next.config.ts`** — `Cross-Origin-Resource-Policy: same-origin` header'ı tüm response'lara ekleniyor. Bu, super-admin'in farklı origin'den (storefront) gelen görselleri yüklemesini engelliyor.

**B) Storefront `next.config.ts`** — `/uploads/*` ve `/api/serve-upload/*` route'larında CORS header'ı yok. Global security header'ları `Cross-Origin-Resource-Policy: same-origin` olarak ayarlı, bu da upload edilen görsellerin cross-origin yüklenmesini engelliyor.

### Çözüm

**A) Super-admin** (`apps/super-admin/next.config.ts`):
```ts
// ❌ same-origin → cross-origin görseller bloklanır
{ key: 'Cross-Origin-Resource-Policy', value: 'same-origin' }

// ✅ cross-origin → görseller yüklenebilir
{ key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' }
```

**B) Storefront** (`apps/storefront/next.config.ts`):
```ts
// Yeni env variable
const adminOrigin = process.env.SUPER_ADMIN_ORIGIN ?? '';

// API routes — admin origin'e de izin ver
{
  source: '/api/:path*',
  headers: [
    { key: 'Access-Control-Allow-Origin', value: adminOrigin || origin || 'same-origin' },
    { key: 'Access-Control-Allow-Credentials', value: 'true' },
    ...
  ],
},
// Upload'lar — tüm origin'lerden görsel yüklenebilsin
{
  source: '/uploads/:path*',
  headers: [
    { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
    { key: 'Access-Control-Allow-Origin', value: '*' },
  ],
},
```

### Değişen Dosyalar

- `apps/super-admin/next.config.ts`
- `apps/storefront/next.config.ts`

### Gerekli Env Variable

Storefront'un `.env` veya deployment config'ine eklenecek:

```env
SUPER_ADMIN_ORIGIN=https://sitesealandtrip-admin.duckdns.org
```

### Doğrulama

1. Her iki uygulamayı rebuild et
2. Super-admin `/media` sayfasını aç → Görseller **görünmeli**
3. `/tours/[slug]` sayfasında tur görselleri **yüklenmeli**
4. Browser DevTools → Network tab → Görsellerde CORS hatası **olmamalı**

---

## Hata 3: "Price must be a positive number" — Tur Oluşturma Hatası

### Kök Neden

Validasyon uyumsuzluğu (validation mismatch) — üç katmanda farklı kurallar:

| Katman | Dosya | Kural | Sorun |
|--------|-------|-------|-------|
| Super-admin form | `tour-studio-editor-form.tsx` | `min="0"` (HTML) | 0 değerine izin veriyor |
| Shared validation | `packages/validation/src/index.ts` | `z.coerce.number().min(0)` | 0 değerine izin veriyor |
| Storefront API | `apps/storefront/src/lib/validations.ts` | `z.number().positive()` | 0'ı **reddediyor** + string coerce etmiyor |

Sorunlar:
1. `z.number()` (storefront) string "150" → hata verir; `z.coerce.number()` (shared) string "150" → 150 yapar
2. `.positive()` (storefront) 0'ı reddeder; `.min(0)` (shared) 0'a izin verir
3. `buildTourPayload()` fonksiyonunda `price: formData.get('price')` → FormData'dan string olarak alınıyor, `parseOptionalNumber()` kullanılmıyor

### Çözüm

**A) Storefront validations.ts** — `z.coerce.number()` kullan (string→number dönüşümü):
```ts
// ❌ String gelince hata verir
price: z.number().positive('Price must be a positive number')

// ✅ String'i number'a coerce eder, sonra positive kontrol
price: z.coerce.number().positive('Price must be a positive number')
```

**B) Shared validation** — `.min(0)` yerine `.positive()` kullan (0'ı reddet):
```ts
// ❌ 0 TL tur fiyatı mantıksız
price: z.coerce.number().min(0)

// ✅ Fiyat > 0 olmalı
price: z.coerce.number().positive('Price must be a positive number')
```

### Değişen Dosyalar

- `apps/storefront/src/lib/validations.ts`
- `packages/validation/src/index.ts`

### Doğrulama

1. Super-admin'den yeni tur oluştur (fiyat: 150 TL) → **Başarılı olmalı**
2. Fiyat 0 ile dene → **"Price must be a positive number" hatası alınmalı** (beklenen davranış)
3. Fiyat boş bırakılırsa → Coerce `NaN` üretir → Positive check fail → **Hata mesajı gösterilmeli**

---

## Ek Tespit: 404 Fallback Görseller

### Sorun

Tour card'larda `mainImage` boş olduğunda fallback olarak `/images/1.jpg`, `/images/2.jpg` gibi sabit path'ler kullanılıyor. Bu dosyalar sunucuda mevcut değil → 404 hatası.

### Önerilen Çözüm

Gerçek bir placeholder görsel ekleyin veya fallback path'leri kaldırıp CSS placeholder kullanın. Bu düşük öncelikli bir iyileştirmedir.

---

## Deployment Checklist

- [x] `apps/super-admin/src/components/shell/super-admin-shell.tsx` — Hydration fix uygulandı
- [x] `apps/super-admin/next.config.ts` — CORP: `cross-origin` olarak güncellendi
- [x] `apps/storefront/next.config.ts` — Upload CORS header'ları eklendi, `SUPER_ADMIN_ORIGIN` desteği eklendi
- [x] `apps/storefront/src/lib/validations.ts` — `z.coerce.number().positive()` olarak güncellendi
- [x] `packages/validation/src/index.ts` — `price` alanı `.positive()` olarak güncellendi
- [x] Storefront `.env` dosyasına `SUPER_ADMIN_ORIGIN` eklendi
- [x] 404 fallback görseller düzeltildi — `/images/placeholder.jpg` oluşturuldu, tüm referanslar standardize edildi
- [x] Her iki uygulama rebuild edildi (`next build`)
- [ ] `/dashboard` sayfasında React #418 hatası yok (production'da doğrulanacak)
- [ ] `/media` sayfasında görseller yükleniyor (production'da doğrulanacak)
- [ ] `/tours/new` sayfasında tur oluşturma çalışıyor (production'da doğrulanacak)
- [ ] Mevcut turların düzenlenmesi çalışıyor (production'da doğrulanacak)

---

## Dosya Değişiklik Özeti

| Dosya | Değişiklik |
|-------|-----------|
| `apps/super-admin/src/components/shell/super-admin-shell.tsx` | localStorage okumayı `useEffect`'e taşı |
| `apps/super-admin/next.config.ts` | `Cross-Origin-Resource-Policy: cross-origin` |
| `apps/storefront/next.config.ts` | `SUPER_ADMIN_ORIGIN` + `/uploads/*` CORS header'ları |
| `apps/storefront/src/lib/validations.ts` | `z.coerce.number().positive()` |
| `packages/validation/src/index.ts` | `price: z.coerce.number().positive()` |
| `apps/storefront/src/app/tours/components/TourCard.tsx` | Fallback → `/images/placeholder.jpg` |
| `apps/storefront/src/components/cart/CartSidebar.tsx` | Fallback → `/images/placeholder.jpg` |
| `apps/storefront/src/components/layout/MegaMenu.tsx` | Fallback → `/images/placeholder.jpg` |
| `apps/storefront/src/app/home/components/DestinationCard.tsx` | Fallback → `/images/placeholder.jpg` |
| `apps/storefront/src/app/home/components/ExperienceCard.tsx` | Fallback → `/images/placeholder.jpg` |
| `apps/storefront/src/styles/pages/about.css` | Background → `/images/placeholder.jpg` |
| `apps/storefront/public/images/placeholder.jpg` | Yeni dosya — placeholder görsel |
