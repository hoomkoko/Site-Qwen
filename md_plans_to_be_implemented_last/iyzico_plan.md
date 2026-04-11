# IYZICO ÖDEME SİSTEMİ — PRODUCTION ENTEGRASYON PLANI

> **Son Güncelleme:** 29 Mart 2026
> **Kaynak Dosyalar:** `iy1.md`, `iy2.md`, `iy3.md`, `SPRINT_PHASE2.md`
> **TECHNICAL_PLAN.md Görevi:** Phase 5 — Görev 5.11

---

## MEVCUT DURUM

### Phase 2'de Tamamlananlar ✅

| İş | Dosya | Durum |
|---|---|---|
| CSP headers — Iyzico domainleri eklendi | `next.config.ts` | ✅ Tamamlandı |
| IPv4 sanitizasyonu (`sanitizeIpForIyzico`) | `src/app/api/payments/initialize/route.ts` | ✅ Tamamlandı |
| HMAC callback imzalama (bookingIds güvenliği) | `src/app/api/payments/callback/route.ts` | ✅ Tamamlandı |
| Promo kod sunucu doğrulaması | `src/app/api/payments/initialize/route.ts` | ✅ Tamamlandı |
| Guest checkout (kayıtsız ödeme akışı) | `src/app/api/bookings/route.ts`, checkout page | ✅ Tamamlandı |
| Callback hata yönetimi iyileştirmesi | `src/app/api/payments/callback/route.ts` | ✅ Tamamlandı |

### Hâlâ Yapılması Gerekenler ❌

| İş | Öncelik | Açıklama |
|---|---|---|
| `CALLBACK_SECRET` Coolify'a eklenmeli | 🔴 ACİL | Mevcut HMAC kodu env var'ı okuyamıyor |
| `paidPrice` doğrulaması callback'e ekle | 🔴 Yüksek | Fiyat tutarsızlığı kontrolü eksik |
| `identityNumber` dinamik form alanı | 🟡 Orta | Türk vatandaşları için TC kimlik no girişi |
| Domain satın alım + DNS yönlendirmesi | 🔴 Önkoşul | `sealandtrip.com` — HTTPS olmadan prod çalışmaz |
| SSL sertifikası (Let's Encrypt) | 🔴 Önkoşul | Coolify/Traefik üzerinden otomatik |
| Iyzico merchant başvurusu | 🔴 Önkoşul | 5–10 iş günü sürer, belgeler hazır olmalı |
| Production ENV vars Coolify'a girilmeli | — | Sandbox → production key swap |
| Production gerçek kart testi | — | Go-live öncesi €1 test ödemesi |
| İptal politikası (her tur için tanımlanmalı) | 🟡 Orta | Iyzico iade işlemleri için referans gerekli |

---

## ÖN KOŞULLAR — UYGULAMA SIRASI

Bu adımlar sırayla tamamlanmadan production'a geçilemez:

```
1.  CALLBACK_SECRET → Coolify env'e ekle  (ACİL, bugün)
2.  paidPrice doğrulaması → callback/route.ts'e ekle
3.  identityNumber dinamik → initialize/route.ts güncelle
4.  sealandtrip.com domain satın al
5.  DNS A kaydı → 187.124.170.232
6.  Coolify FQDN + SSL aktif et
7.  NEXT_PUBLIC_BASE_URL=https://sealandtrip.com
8.  Deploy + Sandbox testleri başarılı
9.  Iyzico merchant başvurusu yap (belgeler + TURSAB)
10. Başvuru onayı bekle (5–10 iş günü)
11. Merchant Panel: callback URL'leri + IP whitelist + 3D Secure
12. Production key'leri Coolify'a gir
13. Force Rebuild & Deploy
14. Gerçek kart ile €1 test
15. Monitoring — ilk 1 hafta günlük takip
```

---

## BÖLÜM 1 — KOD DEĞİŞİKLİKLERİ

### 1.1 `paidPrice` Doğrulaması — `src/app/api/payments/callback/route.ts`

HMAC imza kontrolünden **sonra**, booking status güncellemesinden **önce** şu bloğu ekle:

```typescript
// Fiyat tutarsızlığı kontrolü
const returnedPrice = parseFloat(
  (result.paidPrice ?? result.price ?? "0") as string
);
const expectedAgg = await prisma.booking.aggregate({
  where: { id: { in: bookingIds } },
  _sum: { totalPrice: true },
});
const expectedTotal = Number(expectedAgg._sum.totalPrice ?? 0);

if (Math.abs(returnedPrice - expectedTotal) > 0.01) {
  await log("error", "CALLBACK_PRICE_MISMATCH", {
    details: { returnedPrice, expectedTotal, bookingIds, token },
  });
  return NextResponse.redirect(
    new URL("/checkout/failure?reason=price_mismatch", baseUrl)
  );
}
```

### 1.2 `identityNumber` Dinamik — `src/app/api/payments/initialize/route.ts`

`buyer` objesinde sabit `"11111111111"` yerine:

```typescript
buyer: {
  // ...diğer alanlar...
  identityNumber: String(body.identityNumber ?? "11111111111")
    .replace(/\D/g, "")
    .substring(0, 11)
    .padStart(11, "0"),
},
```

> `body.identityNumber` checkout frontend'den opsiyonel gönderilecek. Gönderilmezse
> `"11111111111"` default'u kullanılır (yabancı turistler + Iyzico sandbox için geçerli).

**Frontend (Kişi B görevi) — `src/app/checkout/page.tsx`:**

```tsx
{isTurkishCitizen && (
  <input
    type="text"
    name="identityNumber"
    placeholder="TC Kimlik No (11 hane)"
    maxLength={11}
    pattern="[0-9]{11}"
  />
)}
```

### 1.3 `CALLBACK_SECRET` Env Var — **ACİL** 🔴

Bu değişken olmadan mevcut HMAC imzalama kodu **çalışmaz**!

**Adımlar:**

1. Güvenli random değer üret:
   ```bash
   openssl rand -hex 32
   ```
2. Coolify Dashboard → SeaLand Site → **Environment Variables**
3. Yeni değişken ekle:
   ```
   CALLBACK_SECRET=<üretilen-değer>
   ```
4. **Force Rebuild & Deploy** yap.

---

## BÖLÜM 2 — DOMAIN & SSL KURULUMU 🔴 KRİTİK

Iyzico callback URL'si **HTTPS** zorunludur. `http://` ya da sadece IP adresi kabul edilmez.

### 2.1 Domain Satın Alma

`sealandtrip.com` Hostinger panelinden satın alınacak. Zaten alındıysa bu adımı atla.

### 2.2 DNS Yönlendirmesi

Domain sağlayıcısının DNS yönetiminde:

| Tip | Host | Değer | TTL |
|-----|------|-------|-----|
| A | `@` | `187.124.170.232` | 300 |
| A | `www` | `187.124.170.232` | 300 |

TTL 300 ile propagasyon ~5 dakika, maksimum 48 saattir.

### 2.3 Coolify Domain Tanımlama

1. Coolify Dashboard → SeaLand Site → **Settings**
2. **Domains / FQDN** alanına:
   ```
   https://sealandtrip.com,https://www.sealandtrip.com
   ```
3. **SSL/TLS** → Let's Encrypt → **Aktif** (Coolify otomatik sertifika alır, Traefik ile)
4. Kaydet → Deploy

### 2.4 `NEXT_PUBLIC_BASE_URL` Güncelleme

DNS + SSL aktif olduktan sonra Coolify env'de güncelle:

```
NEXT_PUBLIC_BASE_URL=https://sealandtrip.com
```

> **Mevcut değer:** `https://sitesealandtrip.duckdns.org/` — bu silinecek/değiştirilecek.

---

## BÖLÜM 3 — ORTAM DEĞİŞKENLERİ (Coolify)

### 3.1 Sandbox Aşaması

Coolify Dashboard → SeaLand Site → **Environment Variables**:

| Değişken | Değer | Açıklama |
|----------|-------|----------|
| `IYZICO_API_KEY` | `sandbox-xxxxxxxxx` | Iyzico Sandbox API Key |
| `IYZICO_SECRET_KEY` | `sandbox-xxxxxxxxx` | Iyzico Sandbox Secret Key |
| `IYZICO_BASE_URL` | `https://sandbox-api.iyzipay.com` | Sandbox API URL |
| `NEXT_PUBLIC_BASE_URL` | `https://sealandtrip.com` | Callback URL (HTTPS zorunlu) |
| `CALLBACK_SECRET` | `<openssl rand -hex 32>` | HMAC imzalama — ACİL |

**Sandbox key almak için:**
1. https://sandbox-merchant.iyzipay.com → Ücretsiz kayıt
2. **Ayarlar → API Anahtarları** → `API Key` ve `Secret Key` kopyala

### 3.2 Production Aşaması (Merchant Onayı Sonrası)

| Değişken | Sandbox Değeri | Production Değeri |
|----------|---------------|-------------------|
| `IYZICO_API_KEY` | `sandbox-xxx` | Merchant Panel'den al |
| `IYZICO_SECRET_KEY` | `sandbox-xxx` | Merchant Panel'den al |
| `IYZICO_BASE_URL` | `https://sandbox-api.iyzipay.com` | `https://api.iyzipay.com` |

> **Tek fark:** `sandbox-api.iyzipay.com` → `api.iyzipay.com`

---

## BÖLÜM 4 — IYZICO MERCHANT BAŞVURU SÜRECİ

### 4.1 Gerekli Belgeler

| Belge | Format |
|-------|--------|
| Ticaret unvanı | — |
| Vergi numarası ve dairesi | — |
| Ticaret sicil numarası | — |
| MERSİS numarası | — |
| Yetkili kişi TC kimlik numarası | — |
| İmza sirküleri (noter onaylı) | PDF tarama |
| Şirket IBAN | — |
| **TURSAB A grubu işletme belgesi** | **PDF tarama — zorunlu** |

### 4.2 Website Kontrol Listesi (Manuel İnceleme)

Iyzico başvuru sırasında sitenizi manuel inceler:

| Gereksinim | Durum |
|-----------|-------|
| İletişim sayfası (`/contact`) | ✅ Mevcut |
| Politika sayfaları (`/policies`) | ✅ Mevcut |
| Kullanım koşulları (`/terms`) | ✅ Mevcut |
| Hakkımızda (`/about`) | ✅ Mevcut |
| SSL sertifikası (HTTPS) | ❌ Henüz yapılmadı |
| TURSAB logo + lisans numarası | ❌ Her sayfada görünmeli |
| Para iade politikası | ⚠️ İptal politikası her tur için tanımlanmalı |

### 4.3 Başvuru Süreci

1. https://merchant.iyzipay.com adresine git
2. **"Hemen Başvur"** → Şirket bilgilerini gir
3. Belgeleri yükle
4. **İnceleme süresi: 5–10 iş günü**
5. Onay sonrası Merchant Panel'den production API key al

### 4.4 Merchant Panel Konfigürasyonu (Onay Sonrası)

1. **Callback URL kaydet:**
   - Başarı: `https://sealandtrip.com/checkout/success`
   - Hata: `https://sealandtrip.com/checkout/failure`
   - Webhook: `https://sealandtrip.com/api/payments/callback`
2. **IP Whitelist:** `187.124.170.232` (VPS IP'si)
   - Doğrulama: `curl ifconfig.me` komutu ile gerçek IP'yi kontrol et
3. **3D Secure:** Production'da zorunlu olarak aktif et

---

## BÖLÜM 5 — SANDBOX TEST PLANI

Domain + SSL aktif ve `CALLBACK_SECRET` kurulduktan sonra yapılacak testler:

### Test 1: Başarılı Ödeme

```
URL:    https://sealandtrip.com
Kart:   5890 0400 0000 0016 | SKT: 12/2030 | CVV: 000 | Ad: John Doe
Akış:   Tur seç → Sepete ekle → Checkout → Ödeme

Beklenen:
  ✓ /checkout/success sayfasına yönlendirilme
  ✓ Booking.status = PAID
  ✓ Booking.paymentStatus = PAID
  ✓ Booking.iyzicoPaymentId dolu
  ✓ Onay e-postası gönderildi (Resend)
  ✓ Loyalty points eklendi
  ✓ CartReservation temizlendi
```

### Test 2: Başarısız Ödeme

```
Kart:   5526 0800 0000 0006 (bakiye yetersiz)

Beklenen:
  ✓ /checkout/failure sayfasına yönlendirilme
  ✓ Booking.status = FAILED
  ✓ Kapasite serbest bırakıldı
```

### Test 3: 3D Secure

```
Kart:   4603 4500 0000 0000

Beklenen:
  ✓ 3D Secure sayfasına yönlendirilme
  ✓ Onay sonrası başarılı ödeme akışı
```

### Test 4: Promo Kod

```
Geçerli promo kod ile ödeme yap

Beklenen:
  ✓ İndirim sunucu tarafında hesaplanıyor
  ✓ Callback'te paidPrice doğrulama geçiyor
```

### Test 5: Fiyat Tutarsızlığı Kontrolü

```
(DB'ye manuel müdahale ile yapılabilir — booking.totalPrice'ı değiştir)

Beklenen:
  ✓ paidPrice ≠ expectedTotal ise /checkout/failure?reason=price_mismatch
  ✓ AuditLog'da CALLBACK_PRICE_MISMATCH kaydı var
```

---

## BÖLÜM 6 — PRODUCTION GO-LIVE ADIMLARI

Tüm sandbox testleri geçtikten sonra sırayla:

| # | Adım | Açıklama |
|---|------|----------|
| 1 | Merchant Panel → API Keys | Production key'leri al |
| 2 | Coolify → `IYZICO_API_KEY` güncelle | Production key gir |
| 3 | Coolify → `IYZICO_SECRET_KEY` güncelle | Production secret gir |
| 4 | Coolify → `IYZICO_BASE_URL` güncelle | `https://api.iyzipay.com` |
| 5 | Force Rebuild & Deploy | Coolify dashboard'dan |
| 6 | Gerçek kart ile küçük tutar test ödemesi yap | ~€1, iade edilebilir |
| 7 | DB'de PAID mi? | pgAdmin veya Admin Panel'den doğrula |
| 8 | Refund işlemini test et | Admin Panel → Booking → İptal |
| 9 | Monitoring başlat | İlk 1 hafta günlük kontrol |

---

## BÖLÜM 7 — GO-LIVE CHECKLIST

Production'a geçmeden önce tüm kutucuklar dolu olmalı:

### Kod & Güvenlik
- [ ] `CALLBACK_SECRET` Coolify'da mevcut ve deploy edildi
- [ ] `paidPrice` doğrulaması callback route'a eklendi
- [ ] HMAC imzalama çalışıyor (callback test ile doğrulandı)
- [ ] CSP headers Iyzico domainlerini kapsıyor
- [ ] IPv4 sanitizasyonu aktif
- [ ] Promo kod sunucu tarafında doğrulanıyor

### Altyapı
- [ ] `sealandtrip.com` DNS A kaydı yönlendirildi (→ 187.124.170.232)
- [ ] SSL sertifikası aktif ve geçerli
- [ ] `NEXT_PUBLIC_BASE_URL=https://sealandtrip.com`
- [ ] HTTP → HTTPS yönlendirmesi çalışıyor

### Iyzico Merchant
- [ ] Merchant başvurusu tamamlandı
- [ ] Başvuru onaylandı
- [ ] Callback URL'leri Merchant Panel'e girildi
- [ ] IP whitelist (`187.124.170.232`) eklendi
- [ ] 3D Secure aktif
- [ ] Production API key'leri Coolify'a girildi

### Test
- [ ] Sandbox başarılı ödeme testi geçti
- [ ] Sandbox başarısız ödeme testi geçti
- [ ] Sandbox 3D Secure testi geçti
- [ ] Promo kod testi geçti
- [ ] paidPrice mismatch testi geçti
- [ ] Production gerçek kart testi geçti
- [ ] Refund test edildi

### İçerik & Uyumluluk
- [ ] TURSAB logosu + lisans numarası siteye eklendi
- [ ] Her tur için iptal politikası tanımlandı
- [ ] `/policies` ve `/terms` sayfaları güncel
- [ ] `/contact` sayfası şirket bilgileri doğru

---

## BÖLÜM 8 — ROLLBACK PLANI

Herhangi bir sorun olursa tek bir env değişikliği ile geri dönülür:

```
# Coolify'da sadece bu değişkeni değiştir:
IYZICO_BASE_URL=https://sandbox-api.iyzipay.com
```

Force Rebuild sonrası sistem sandbox'a döner, hiçbir gerçek ödeme tahsil edilmez.

**Kritik rollback senaryoları:**

| Senaryo | Aksiyon |
|---------|---------|
| Callback URL ulaşılamıyor | `NEXT_PUBLIC_BASE_URL`'yi geçici URL'ye çevir, SSL sorununu çöz |
| paidPrice mismatch alarmı çok fazla | `IYZICO_BASE_URL` sandbox'a al, log'u incele |
| 3D Secure loop / takılma | Iyzico destek ile iletişim + sandbox'a dön |
| IP whitelist hatası | `curl ifconfig.me` ile gerçek VPS IP'sini doğrula, Merchant Panel'de güncelle |
| Merchant onay iptal edilirse | Tüm Coolify env'leri sandbox değerlerine geri al |

---

## BÖLÜM 9 — BİLİNEN RİSKLER

| Risk | Olasılık | Etki | Önlem |
|------|----------|------|-------|
| TURSAB belgesi eksik → başvuru reddedilir | Orta | Yüksek | Başvurudan önce TURSAB belgesini hazırla |
| 3D Secure akış farkı (prod ≠ sandbox) | Düşük | Yüksek | İlk production testini küçük tutarla yap |
| IP whitelist sorunu (Coolify/Docker NAT) | Düşük | Yüksek | `curl ifconfig.me` ile VPS dış IP'yi doğrula |
| EUR/USD çoklu para birimi desteği yok | Mevcut kısıt | Orta | Ayrı görev: multi-currency ödeme |
| Domain propagasyon gecikmesi | Düşük | Düşük | DNS değişikliğinden sonra 48 saat bekle |
| Merchant onay süreci uzarsa (>10 iş günü) | Orta | Orta | Tüm testleri sandbox'ta tamamla, bekle |
| `paidPrice` Iyzico format değişikliği | Çok Düşük | Orta | `result.paidPrice ?? result.price` fallback zaten mevcut |

---

## HAFTALIK UYGULAMA PLANI

### Hafta 1 — Kod + Altyapı
```
[Gün 1]  CALLBACK_SECRET → Coolify'a ekle (ACİL, bugün yap)
[Gün 1]  paidPrice doğrulaması → callback/route.ts
[Gün 2]  identityNumber dinamik → initialize/route.ts
[Gün 2]  sealandtrip.com domain satın al
[Gün 3]  DNS A kaydı → 187.124.170.232
[Gün 3]  Coolify FQDN + SSL aktif
[Gün 4]  NEXT_PUBLIC_BASE_URL güncelle + Deploy
[Gün 5]  Sandbox testleri (Testler 1–5 çalıştır)
```

### Hafta 2 — Merchant Başvurusu
```
[Gün 1]  Belgeleri topla (imza sirküleri, TURSAB, IBAN)
[Gün 2]  TURSAB logosunu ve lisans no'sunu siteye ekle
[Gün 3]  merchant.iyzipay.com → Başvuru yap
[Gün 3]  İptal politikasını her tur için tanımla
```

### Hafta 3–4 — Bekleme + Hazırlık
```
[ ]  Merchant onayı bekle (5–10 iş günü)
[ ]  Sandbox testlerini tümüyle tamamla
[ ]  Admin Panel'den iptal/iade flow'unu test et
[ ]  go-live checklist'i gözden geçir
```

### Onay Sonrası — Production Go-Live
```
[ ]  Merchant Panel → Callback URL'leri gir
[ ]  Merchant Panel → IP whitelist (187.124.170.232)
[ ]  Merchant Panel → 3D Secure aktif et
[ ]  Production API key'lerini Coolify'a gir
[ ]  Force Rebuild & Deploy
[ ]  Gerçek kart ile €1 test → DB'de PAID mı?
[ ]  Refund test et
[ ]  Monitoring aktif — ilk 1 hafta günlük takip
```

---

*Bu belge `iy1.md`, `iy2.md`, `iy3.md` ve `SPRINT_PHASE2.md` analiz edilerek hazırlanmıştır.*
*Phase 2'de tamamlanan görevler için bkz. `SPRINT_PHASE2.md → Oturum Notları — 29 Mart 2026`*


"
### ⚡ GÖREV 2.13 — Iyzico Production Entegrasyonu

**En kritik ve en riskli görev. Adım adım yap.**

Bu görev 7 alt problemi çözer:

#### Problem 1 — Callback Güvenliği (bookingIds imzalama)

**Mevcut sorun:**
```
callbackUrl = "/api/payments/callback?bookingIds=abc,def"
```
Saldırgan bu URL'i tahmin edip farklı bookingId'ler göndererek sahte ödemeleri onaylayabilir.

**Çözüm — HMAC-SHA256 imzalama:**

`src/lib/security.ts`'e eklenir:
```typescript
import crypto from 'crypto';

const CALLBACK_SECRET = process.env.CALLBACK_SECRET!;

export function signCallbackPayload(bookingIds: string[]): string {
  if (!CALLBACK_SECRET) throw new Error('CALLBACK_SECRET env var missing');
  const payload = bookingIds.slice().sort().join(',');
  return crypto
    .createHmac('sha256', CALLBACK_SECRET)
    .update(payload)
    .digest('hex');
}

export function verifyCallbackSignature(bookingIds: string[], sig: string): boolean {
  if (!CALLBACK_SECRET) return false;
  const expected = signCallbackPayload(bookingIds);
  // Timing-safe karşılaştırma (timing attack engelleme)
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(sig, 'hex')
    );
  } catch {
    return false;
  }
}
```

`src/app/api/payments/initialize/route.ts`'de:
```typescript
import { signCallbackPayload } from '@/lib/security';

const sig = signCallbackPayload(bookingIds);
callbackUrl: `${baseUrl}/api/payments/callback?bookingIds=${bookingIds.join(",")}&sig=${sig}`,
```

`src/app/api/payments/callback/route.ts`'de:
```typescript
import { verifyCallbackSignature } from '@/lib/security';

const sig = req.nextUrl.searchParams.get("sig") || "";
if (!verifyCallbackSignature(bookingIds, sig)) {
  log("warn", "CALLBACK_SIG_INVALID", { details: { bookingIds, sig } });
  return NextResponse.redirect(new URL("/checkout/failure?reason=invalid_sig", req.url));
}
```

**Yeni env var eklenecek:** `CALLBACK_SECRET=<32 karakter rasgele string>`

Rasgele secret üretmek için:
```bash
openssl rand -hex 32
```

#### Problem 2 — IPv6 Sanitizasyonu

**Mevcut sorun:**
```typescript
ip: ip === "unknown" ? "127.0.0.1" : ip,
// Eğer ip "::1" veya "::ffff:192.168.1.1" ise Iyzico reddeder
```

**Çözüm — `src/lib/api-utils.ts`'e helper eklenir:**
```typescript
/** Iyzico sadece IPv4 kabul eder — IPv6'yı dönüştür veya fallback yap */
export function sanitizeIpForIyzico(ip: string): string {
  if (!ip || ip === "unknown") return "127.0.0.1";

  // IPv6 loopback
  if (ip === "::1") return "127.0.0.1";

  // IPv4-mapped IPv6 (::ffff:192.168.1.1 → 192.168.1.1)
  const ipv4Mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (ipv4Mapped) return ipv4Mapped[1];

  // Geçerli IPv4 ise doğrudan kullan
  const ipv4Regex = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;
  if (ipv4Regex.test(ip)) return ip;

  // Bilinmeyen format → fallback
  return "127.0.0.1";
}
```

`src/app/api/payments/initialize/route.ts`'de:
```typescript
import { sanitizeIpForIyzico } from '@/lib/api-utils';

const rawIp = getClientIp(req);
const ip = sanitizeIpForIyzico(rawIp);
// ...
buyer: {
  // ...
  ip, // ← artık her zaman geçerli IPv4
}
```

#### Problem 3 — Sunucu Taraflı Promo Kodu Doğrulaması

**Mevcut sorun:** Promo kodu frontend'de uygulanıyor, fiyat düşürülmüş total ödemeye gidiyor — backend doğrulaması yok.

**Çözüm:** `POST /api/payments/initialize` gövdesine `promoCode?: string` eklenir:

```typescript
// Promo kodu varsa backend'de doğrula
let discount = 0;
let promoRecord = null;

if (promoCode) {
  promoRecord = await prisma.promoCode.findUnique({
    where: { code: promoCode.toUpperCase() },
  });

  if (!promoRecord || !promoRecord.isActive) {
    return errorResponse("Geçersiz promo kodu", 400);
  }
  if (promoRecord.validFrom && new Date() < promoRecord.validFrom) {
    return errorResponse("Promo kodu henüz aktif değil", 400);
  }
  if (promoRecord.validUntil && new Date() > promoRecord.validUntil) {
    return errorResponse("Promo kodu süresi dolmuş", 400);
  }
  if (promoRecord.maxUses && promoRecord.usedCount >= promoRecord.maxUses) {
    return errorResponse("Promo kodu kullanım limitine ulaşmış", 400);
  }

  // İndirim hesapla
  if (promoRecord.discountType === "PERCENT") {
    discount = totalPrice * (promoRecord.discountValue / 100);
  } else {
    discount = promoRecord.discountValue;
  }
}

const finalPrice = Math.max(0, totalPrice - discount);
```

#### Problem 4 — Callback'te Fiyat Doğrulaması

**Mevcut sorun:** Callback geldiğinde Iyzico'nun döndürdüğü `paidPrice` kontrol edilmiyor.

**Çözüm:**
```typescript
// result içinde dönen ödenen tutarı kontrol et
const returnedPrice = parseFloat(result.paidPrice as string || "0");
const expectedPrice  = /* booking'lerden hesaplanan toplam */;

if (Math.abs(returnedPrice - expectedPrice) > 0.01) {
  log("error", "CALLBACK_PRICE_MISMATCH", {
    details: { returnedPrice, expectedPrice, bookingIds }
  });
  // Booking'leri FAILED yap, iade akışını başlat
  for (const bookingId of bookingIds) {
    await prisma.booking.update({ where: { id: bookingId }, data: { status: "FAILED" } });
  }
  return NextResponse.redirect(new URL("/checkout/failure?reason=price_mismatch", req.url));
}
```

#### Problem 5 — CSP Headers (Iyzico iframe)

`next.config.ts`'e eklenecek CSP direktifi:

```typescript
// Mevcut Content-Security-Policy header'ına eklenir:
"script-src 'self' 'unsafe-inline' https://sandbox-api.iyzipay.com https://api.iyzipay.com https://cdn.iyzipay.com",
"frame-src 'self' https://sandbox-api.iyzipay.com https://api.iyzipay.com",
"connect-src 'self' https://sandbox-api.iyzipay.com https://api.iyzipay.com",
```

#### Problem 6 — Sandbox → Production Geçişi (ENV değişikliği)

`IYZICO_BASE_URL` ortam değişkeni değiştirilir:
- **Sandbox:** `https://sandbox-api.iyzipay.com`
- **Production:** `https://api.iyzipay.com`

Bu değişiklik Coolify dashboard'undan yapılır — kod değişikliği gerektirmez (iyzipay.ts zaten env var kullanıyor ✅).

**Ek env var'lar:**
```
IYZICO_API_KEY=<production api key>
IYZICO_SECRET_KEY=<production secret key>
IYZICO_BASE_URL=https://api.iyzipay.com
CALLBACK_SECRET=<openssl rand -hex 32 ile üretilen>
```

#### Problem 7 — Iyzico Production Hesabı Açılması

Bu adım **tamamen manuel** (bkz. Manuel Adımlar bölümü). Iyzico Merchant Center'dan production API key'leri alınması gerekiyor.

**Değişen dosyalar (2.13 toplamı):**
| Dosya | Değişiklik |
|-------|-----------|
| `src/lib/security.ts` | `signCallbackPayload()` + `verifyCallbackSignature()` eklenir |
| `src/lib/api-utils.ts` | `sanitizeIpForIyzico()` eklenir |
| `src/app/api/payments/initialize/route.ts` | HMAC imzalama + IPv4 sanitize + promo server doğrulama |
| `src/app/api/payments/callback/route.ts` | Signature doğrulama + fiyat kontrolü |
| `next.config.ts` | CSP header (Iyzico domain'leri eklenir) |
"