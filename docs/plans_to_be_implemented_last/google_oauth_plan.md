# Google OAuth Entegrasyon Planı — sealand-next

> **Tarih:** 2025-07  
> **Durum:** Taslak — onay sonrası uygulamaya geçilecek  
> **Hedef:** Mevcut e-posta/şifre sisteminin yanına Google ile giriş seçeneği eklemek

---

## 0. Mimari Karar: Auth.js (NextAuth v5) vs Custom Google OAuth

### 0.1 Mevcut Sistem Analizi

| Bileşen | Mevcut Durum |
|---------|-------------|
| JWT Kütüphanesi | `jose` (HS256, 7 gün süre) |
| Şifre Hash | `bcryptjs` (12 round) |
| Cookie | `sealand_token` — HttpOnly, Secure, SameSite=Lax |
| CSRF | Double-submit cookie (`x-csrf-token` header + cookie) |
| Rate Limiting | 20 req/dk, in-memory Map (`src/proxy.ts`) |
| Brute Force | 5 hatalı giriş → 15 dk kilitlenme (`login/route.ts`) |
| HCaptcha | Kayıt formunda aktif |
| Rol Sistemi | 9 rol (CUSTOMER → SUPER_ADMIN), capability-based |
| Middleware | `src/proxy.ts` → `export function proxy()` + `export const config` |
| Client Auth | `AuthContext.tsx` → `/api/auth/me` ile oturum kontrolü |
| `password` alanı | `String?` (nullable) ✅ — OAuth kullanıcıları için hazır |
| `google-auth-library` | **Zaten yüklü** (`^10.6.2`) |

### 0.2 Auth.js (NextAuth v5) Yaklaşımı — ❌ Önerilmiyor

**Neden uygun değil:**

1. **Middleware çakışması:** Auth.js kendi `middleware.ts` dosyasını bekler. Proje `src/proxy.ts` kullanıyor; rate limiting, CSRF validasyonu ve JWT doğrulama burada yapılıyor. İki middleware sistemi bir arada çalışmaz ya da karmaşık bir birleştirme gerekir.

2. **Çift oturum sistemi:** Auth.js kendi cookie'sini yönetir (`next-auth.session-token`). Mevcut sistem `sealand_token` kullanıyor. İki ayrı oturum mekanizması güvenlik açığı ve tutarsızlık yaratır.

3. **CSRF koruması kaybolur:** Auth.js'in kendi CSRF mekanizması var, ancak mevcut double-submit cookie sistemiyle uyumsuz. Geçiş sırasında güvenlik açığı riski yüksek.

4. **Rol/yetki sistemi:** Auth.js callback'leri üzerinden 9 ayrı rol ve capability-based yetkilendirmeyi yeniden implemente etmek gerekir. `requireAuth()`, `requireAdmin()`, `requireAdminCapability()` guard'larının tamamı değişmeli.

5. **Brute force koruması:** Auth.js credentials provider'da built-in brute force koruması yok. Mevcut IP-bazlı lockout mekanizması yeniden yazılmalı.

6. **Risk seviyesi:** Tüm auth altyapısının değişmesi demek — `auth.ts`, `proxy.ts`, `AuthContext.tsx`, tüm API route'ları, login/register sayfaları, admin panel erişim kontrolleri. Tahmini 30+ dosya değişikliği, yüksek regresyon riski.

### 0.3 Custom Google OAuth Yaklaşımı — ✅ Önerilen

**Neden uygun:**

1. **Minimum invazif:** Mevcut auth sistemi **olduğu gibi kalır** — JWT, CSRF, rate limiting, brute force, rol sistemi hiçbirine dokunulmaz.

2. **`google-auth-library` zaten yüklü:** Ek paket kurmaya gerek yok.

3. **Şifre alanı hazır:** `password String?` — nullable olduğu için şifresiz (OAuth) kullanıcılar sorunsuz oluşturulabilir.

4. **Aynı token akışı:** Google doğrulamasından sonra mevcut `createToken()` → `setSessionCookie()` akışı kullanılır. Tüm guard'lar ve middleware'ler otomatik olarak çalışmaya devam eder.

5. **Tahmini değişiklik:** ~8 dosya (2 yeni API route, 1 Prisma migration, 1 şema güncellemesi, 2-3 frontend bileşeni, 1 env dosyası).

6. **Geri alınabilirlik:** Sorun çıkarsa Google OAuth route'ları silinip eski sistema dokunulmadan geri dönülebilir.

### 0.4 Karar

> **Custom Google OAuth** yaklaşımı uygulanacak. `google-auth-library` ile Google kimlik doğrulaması yapılıp, mevcut JWT oturum sistemi kullanılacak. Auth.js entegre edilmeyecek.

---

## 1. Google Cloud Console Ayarları

> 🔧 **MANUEL** — Bu adımlar Google Cloud Console'da elle yapılmalıdır.

### Adım 1.1: Google Cloud Projesi Oluşturma/Seçme

1. [Google Cloud Console](https://console.cloud.google.com/) → "Select a project" → "NEW PROJECT"
2. Proje adı: `sealand-web` (veya mevcut projeniz)
3. Organization: isteğe bağlı

### Adım 1.2: OAuth Consent Screen

1. Sol menü → **APIs & Services** → **OAuth consent screen**
2. **User Type:** `External` seçin (tüm Google hesaplarına açık)
3. Formu doldurun:
   - **App name:** `SeaLand` (kullanıcının Google izin ekranında göreceği ad)
   - **User support email:** `destek@sealand.com` (veya gerçek destek e-postası)
   - **App logo:** SeaLand logosu yükleyin (512x512 px, isteğe bağlı)
   - **App domain:** `https://sealandtours.com` (production domain)
   - **Authorized domains:** `sealandtours.com` (ve varsa staging domain)
   - **Developer contact email:** geliştirici e-postası
4. **Scopes:** "ADD OR REMOVE SCOPES" →
   - `openid` (zorunlu)
   - `email` (zorunlu)
   - `profile` (ad ve profil resmi için)
   - **Hassas scope kullanmayın** — sadece bu 3'ü yeterli
5. **Test users:** Geliştirme aşamasında kendi Google hesabınızı ekleyin
6. **PUBLISH APP** — Production'a geçmeden önce "In production" durumuna alın (Google inceleme süreci ~1-2 hafta, ama yukarıdaki 3 scope için genellikle otomatik onay)

### Adım 1.3: OAuth Credentials Oluşturma

1. Sol menü → **APIs & Services** → **Credentials**
2. **"+ CREATE CREDENTIALS"** → **"OAuth client ID"**
3. **Application type:** `Web application`
4. **Name:** `SeaLand Web Client`
5. **Authorized JavaScript origins:**
   ```
   http://localhost:3000          (development)
   https://sealandtours.com      (production)
   https://staging.sealandtours.com  (varsa staging)
   ```
6. **Authorized redirect URIs:**
   ```
   http://localhost:3000/api/auth/google/callback     (development)
   https://sealandtours.com/api/auth/google/callback   (production)
   https://staging.sealandtours.com/api/auth/google/callback  (varsa)
   ```
7. **"CREATE"** → `Client ID` ve `Client Secret` not edin

> ⚠️ **ÖNEMLİ:** Redirect URI'lar harf harf eşleşmeli. Sondaki `/` dahil. Yanlış URI → `redirect_uri_mismatch` hatası.

### Adım 1.4: Ortam Değişkenlerini Kaydetme

Elde edilen değerler:
```
GOOGLE_CLIENT_ID=xxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxx
GOOGLE_REDIRECT_URI=https://sealandtours.com/api/auth/google/callback
```

Bu değişkenler **Adım 6**'da `.env` dosyasına ve Coolify'a eklenecek.

---

## 2. Prisma Şema Güncellemesi

> 🤖 **AGENT YAPABİLİR**

### Adım 2.1: Account Modeli Ekleme

**Dosya:** `prisma/schema.prisma`

**Amaç:** Bir kullanıcının birden fazla giriş yöntemini (e-posta/şifre + Google + gelecekte Apple/Facebook) desteklemek için hesap bağlantı tablosu.

```prisma
model Account {
  id                String  @id @default(cuid())
  userId            String
  user              User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  provider          String  // "google", "credentials", vb.
  providerAccountId String  // Google'dan gelen sub (unique user ID)
  accessToken       String? // Google access token (opsiyonel, API çağrıları için)
  refreshToken      String? // Google refresh token (opsiyonel)
  tokenExpiresAt    DateTime?
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  @@unique([provider, providerAccountId])
  @@index([userId])
}
```

**User modeline ekleme:**
```prisma
model User {
  // ... mevcut alanlar ...
  accounts          Account[]    // ← YENİ
}
```

### Adım 2.2: Migration Oluşturma

```bash
npx prisma migrate dev --name add_oauth_account_model
```

Bu migration:
- `Account` tablosunu oluşturur
- `provider + providerAccountId` üzerinde unique constraint ekler
- `userId` üzerinde index ekler
- `User` tablosuna foreign key ilişkisi kurar

### Neden ayrı Account tablosu?

1. **Çoklu provider desteği:** Aynı kullanıcı hem e-posta/şifre hem Google ile giriş yapabilir
2. **Hesap bağlama:** Mevcut e-posta/şifre kullanıcısı Google hesabını bağlayabilir
3. **Genişletilebilirlik:** İleride Apple, Facebook vb. eklemek tabloya yeni satır eklemek kadar kolay
4. **Veri ayrımı:** OAuth token'ları User tablosunu kirletmez

---

## 3. Backend Entegrasyonu

> 🤖 **AGENT YAPABİLİR** (Adım 3.4 hariç)

### Adım 3.1: Google OAuth Yardımcı Modülü

**Yeni dosya:** `src/lib/google-oauth.ts`

**Sorumluluklar:**
- Google OAuth URL'si oluşturma (consent screen'e yönlendirme)
- Authorization code → token değişimi
- Google kullanıcı profili alma
- CSRF koruması için state parametresi oluşturma/doğrulama

**Fonksiyonlar:**

| Fonksiyon | Girdi | Çıktı | Açıklama |
|-----------|-------|-------|----------|
| `getGoogleAuthUrl()` | — | `{ url: string, state: string }` | Google consent screen URL'si + CSRF state token |
| `exchangeCodeForTokens(code)` | authorization code | `{ accessToken, idToken }` | Google'dan token alır |
| `getGoogleUserProfile(idToken)` | id_token | `{ email, name, picture, sub }` | Token'ı decode ederek kullanıcı bilgisi çıkarır |
| `generateOAuthState()` | — | `string` | Cryptographically random state string |
| `verifyOAuthState(state, cookie)` | state param + cookie | `boolean` | CSRF doğrulaması |

**Güvenlik detayları:**
- `state` parametresi: `crypto.randomUUID()` ile üretilir, HttpOnly cookie'de saklanır, callback'te doğrulanır → CSRF koruması
- `id_token` doğrulaması: `google-auth-library`'nin `OAuth2Client.verifyIdToken()` metodu kullanılır — Google'ın public key'leri ile imza doğrulanır
- `nonce` parametresi: id_token replay saldırılarını önlemek için opsiyonel olarak eklenebilir

### Adım 3.2: API Route — Google OAuth Başlatma

**Yeni dosya:** `src/app/api/auth/google/route.ts`

**Endpoint:** `GET /api/auth/google`

**Akış:**
```
1. Client "Google ile Giriş" butonuna tıklar
2. → GET /api/auth/google
3. ← Sunucu:
   a. Rastgele `state` token üretir
   b. `state`'i HttpOnly cookie'ye yazar (5 dk TTL)
   c. Google OAuth consent screen URL'si oluşturur
   d. 302 redirect → Google consent screen
4. Kullanıcı Google'da izin verir
5. Google → GET /api/auth/google/callback?code=xxx&state=yyy
```

**Google OAuth URL parametreleri:**
```
https://accounts.google.com/o/oauth2/v2/auth?
  client_id=GOOGLE_CLIENT_ID
  &redirect_uri=GOOGLE_REDIRECT_URI
  &response_type=code
  &scope=openid email profile
  &state=<random_state>
  &access_type=offline        // refresh_token almak için
  &prompt=consent              // her seferinde izin iste (ilk kez için)
```

### Adım 3.3: API Route — Google OAuth Callback

**Yeni dosya:** `src/app/api/auth/google/callback/route.ts`

**Endpoint:** `GET /api/auth/google/callback`

**Bu route'un kritik güvenlik sorumlulukları:**

```
AKIŞ:
┌─────────────────────────────────────────────────┐
│ 1. State doğrulama (CSRF)                       │
│    cookie'deki state === URL'deki state?         │
│    → Hayır: 403 döndür                          │
├─────────────────────────────────────────────────┤
│ 2. Authorization code → token değişimi          │
│    Google ile sunucu-sunucu iletişim             │
│    → id_token + access_token alınır             │
├─────────────────────────────────────────────────┤
│ 3. id_token doğrulama                           │
│    Google public key ile imza kontrolü           │
│    → email, name, picture, sub çıkarılır        │
├─────────────────────────────────────────────────┤
│ 4. Kullanıcı eşleştirme/oluşturma              │
│    a. Account tablosunda google:sub var mı?     │
│       → Varsa: mevcut user'ı getir              │
│    b. User tablosunda email var mı?              │
│       → Varsa: Account bağla (hesap birleştirme)│
│    c. Hiçbiri yoksa: yeni User + Account oluştur│
├─────────────────────────────────────────────────┤
│ 5. JWT token oluşturma                          │
│    createToken({ id, email, role })              │
│    → Mevcut auth sistemiyle aynı JWT            │
├─────────────────────────────────────────────────┤
│ 6. Cookie atama + redirect                      │
│    setSessionCookie(token)                       │
│    → state cookie'sini temizle                   │
│    → 302 redirect → /                            │
└─────────────────────────────────────────────────┘
```

**Hesap birleştirme senaryoları:**

| Senaryo | Aksiyon |
|---------|---------|
| Google sub → Account tablosunda **bulundu** | Mevcut user ile giriş yap |
| Google sub → Account'ta **yok**, ama email → User'da **var** | Account tablosuna Google bağlantısı ekle, mevcut user ile giriş |
| Google sub → Account'ta **yok**, email → User'da **yok** | Yeni User oluştur (role: CUSTOMER, password: null, emailVerified: now()) + Account oluştur |

**Güvenlik kontrolleri:**
- `state` doğrulamaası başarısız → hemen `403` döndür (CSRF saldırısı)
- Google `error` parametresi dönerse → hata sayfasına redirect
- `email_verified: false` ise Google'dan → hesap oluşturmayı reddet
- Rate limiting mevcut sistemden otomatik gelir (proxy.ts, `/api/auth/*` path'leri)

### Adım 3.4: CSP Header Güncellemesi

> 🔧 **AGENT YAPABİLİR**

**Dosya:** `next.config.ts`

Content Security Policy güncellenmeli:

```
connect-src: + https://oauth2.googleapis.com https://www.googleapis.com
img-src:     zaten var ✅ (https://*.googleusercontent.com — profil fotoğrafları)
form-action: + https://accounts.google.com (ihtiyaç halinde)
```

`img-src`'de `https://*.googleusercontent.com` zaten mevcut — Google profil fotoğrafları için ek değişiklik gerekmez.

### Adım 3.5: CSRF Exemption

**Dosya:** `src/lib/csrf.ts`

Google callback route'u CSRF doğrulamasından **muaf tutulmalı** çünkü:
- Bu endpoint'e Google'ın sunucusu redirect yapar (GET isteği)
- Tarayıcı Google'dan geldiği için bizim CSRF cookie/header'ını gönderemez
- Kendi state-based CSRF koruması kullanır

```typescript
// csrf.ts → CSRF_EXCLUDE_PATHS dizisine eklenmeli:
'/api/auth/google/callback'
```

> **Not:** Bu endpoint zaten GET isteği olacak. Mevcut CSRF sistemi sadece `CSRF_PROTECTED_METHODS` (POST, PUT, DELETE, PATCH) için çalışıyor, dolayısıyla GET ise otomatik olarak muaf. Yine de açık olarak listeye eklemek best practice.

### Adım 3.6: Hesap Bağlama API Route'u (Profil Sayfası İçin)

**Yeni dosya:** `src/app/api/auth/google/link/route.ts`

**Endpoint:** `POST /api/auth/google/link`

**Amaç:** Mevcut e-posta/şifre kullanıcısının profil sayfasından Google hesabını bağlaması.

**Akış:**
1. Kullanıcı profil sayfasında "Google Hesabımı Bağla" butonuna tıklar
2. Google OAuth flow'u başlar (aynı consent screen)
3. Callback'te `requireAuth()` ile mevcut oturumu doğrula
4. Account tablosuna Google bilgilerini ekle

**Endpoint:** `DELETE /api/auth/google/link`

**Amaç:** Google hesabı bağlantısını kaldırma.

**Kural:** Kullanıcının bir `password` değeri **varsa** bağlantı kaldırılabilir. Yoksa (salt Google kullanıcısı) → "Önce şifre belirleyin" uyarısı.

---

## 4. Frontend Entegrasyonu

> 🤖 **AGENT YAPABİLİR**

### Adım 4.1: Google ile Giriş Butonu Bileşeni

**Yeni dosya:** `src/components/auth/GoogleSignInButton.tsx`

**Özellikler:**
- Google'ın marka kılavuzuna uygun tasarım (beyaz arka plan, Google "G" logosu, "Google ile devam et" metni)
- Loading state (tıklandığında spinner)
- Disabled state (form gönderilirken)
- onClick → `window.location.href = '/api/auth/google'` (API route'a yönlendir)

**Not:** `@react-oauth/google` veya Google'ın JavaScript SDK'sı KULLANILMAYACAK. Tüm OAuth akışı sunucu tarafında yönetilecek (daha güvenli). Frontend sadece bir link/buton sağlar.

### Adım 4.2: Login Sayfası Güncellemesi

**Dosya:** `src/app/login/page.tsx`

**Değişiklikler:**
1. Bir ayırıcı eklenir: `──── veya ────`
2. `<GoogleSignInButton />` bileşeni formun altına veya üstüne eklenir
3. Tasarım:
   ```
   ┌──────────────────────────────────┐
   │       SeaLand'e Giriş Yap       │
   │                                  │
   │  [   Google ile devam et    ]    │
   │                                  │
   │  ──────── veya ────────         │
   │                                  │
   │  E-posta: [____________]         │
   │  Şifre:   [____________]         │
   │                                  │
   │  [      Giriş Yap       ]       │
   └──────────────────────────────────┘
   ```

### Adım 4.3: AuthModal Güncellemesi

**Dosya:** `src/components/auth/AuthModal.tsx`

**Değişiklikler:**
- Login sekmesine `<GoogleSignInButton />` eklenir
- Register sekmesine de aynı buton eklenir (Google ile kayıt = Google ile giriş, aynı endpoint)
- Ayırıcı: `──── veya ────`

### Adım 4.4: Profil Sayfası — Bağlı Hesaplar

**Dosya:** Profil sayfasındaki ilgili bileşen (muhtemelen `src/app/profile/` altında)

**Yeni bölüm:** "Bağlı Hesaplar"
```
┌──────────────────────────────────────────────┐
│  Bağlı Hesaplar                              │
│                                              │
│  📧 E-posta/Şifre    ✅ Aktif                │
│  🔍 Google           [Hesabı Bağla]          │
│                                              │
│  ── veya bağlıysa: ──                       │
│  🔍 Google (eren@gmail.com)  [Bağlantıyı Kal│
│                                              │
└──────────────────────────────────────────────┘
```

### Adım 4.5: AuthContext Güncellemesi

**Dosya:** `src/context/AuthContext.tsx`

**Değişiklikler:** Minimal.
- Google OAuth akışı sunucu tarafı redirect ile çalıştığı için `AuthContext`'e yeni fonksiyon eklemeye **gerek yok**
- Kullanıcı Google ile giriş yaptığında callback route `sealand_token` cookie'sini atar ve ana sayfaya redirect eder
- `AuthContext`'in `useEffect`'i mount'ta `/api/auth/me` çağırır → otomatik olarak kullanıcıyı algılar
- **Opsiyonel:** OAuth callback sonrası URL'de `?auth=google` parametresi olursa, toast bildirim gösterilebilir ("Google ile giriş yapıldı")

### Adım 4.6: Hata Sayfası / Toast Bildirimleri

**Google OAuth hata senaryoları için UX:**

| Hata | Kullanıcıya Gösterilecek Mesaj | Redirect |
|------|-------------------------------|----------|
| `access_denied` (kullanıcı izni reddetti) | "Google ile giriş iptal edildi" | `/login?error=cancelled` |
| `state` doğrulama başarısız | "Güvenlik doğrulaması başarısız, tekrar deneyin" | `/login?error=csrf` |
| Google token geçersiz | "Google ile doğrulama başarısız" | `/login?error=google_failed` |
| E-posta doğrulanmamış (Google tarafında) | "Google hesabınızın e-postası doğrulanmamış" | `/login?error=email_unverified` |
| Sunucu hatası | "Bir hata oluştu, tekrar deneyin" | `/login?error=server` |

Login sayfası `searchParams.error` kontrolü yaparak uygun toast/alert gösterir.

---

## 5. Ortam Değişkenleri

### Adım 5.1: .env Dosyası Güncellemesi

> 🔧 **AGENT YAPABİLİR** (yapıyı ekler) + **MANUEL** (değerleri doldurur)

**Dosya:** `.env` (veya `.env.local`)

```env
# ── Google OAuth ──────────────────────────────────────
GOOGLE_CLIENT_ID=          # Google Cloud Console'dan alınan Client ID
GOOGLE_CLIENT_SECRET=      # Google Cloud Console'dan alınan Client Secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback  # Development
```

### Adım 5.2: Coolify / Production Ortam Değişkenleri

> 🔧 **MANUEL** — Coolify dashboard'unda ayarlanmalı

```
GOOGLE_CLIENT_ID=xxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxx
GOOGLE_REDIRECT_URI=https://sealandtours.com/api/auth/google/callback
```

### Adım 5.3: Docker Compose (Development)

> 🤖 **AGENT YAPABİLİR**

`docker-compose.yml`'e environment bölümüne eklenecek:
```yaml
- GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID}
- GOOGLE_CLIENT_SECRET=${GOOGLE_CLIENT_SECRET}
- GOOGLE_REDIRECT_URI=${GOOGLE_REDIRECT_URI}
```

---

## 6. Güvenlik Kontrol Listesi

### 6.1 OAuth Akışı Güvenliği

| Kontrol | Durum | Açıklama |
|---------|-------|----------|
| State parametresi (CSRF) | ⬜ | `crypto.randomUUID()` ile üretilir, HttpOnly cookie'de saklanır, callback'te doğrulanır |
| Authorization code akışı | ⬜ | Implicit flow DEĞİL, sunucu tarafı code exchange kullanılır |
| id_token imza doğrulaması | ⬜ | `google-auth-library` → `verifyIdToken()` ile Google public key kontrolü |
| Client secret sunucu tarafında | ⬜ | `GOOGLE_CLIENT_SECRET` asla client'a gönderilmez |
| Redirect URI sabit | ⬜ | Kullanıcı girdisi ile redirect URI manipüle edilemez |
| Google email_verified kontrolü | ⬜ | Doğrulanmamış Google e-postaları reddedilir |
| Token'lar loglanmaz | ⬜ | access_token, id_token, client_secret log'a yazılmaz |

### 6.2 Hesap Birleştirme Güvenliği

| Kontrol | Durum | Açıklama |
|---------|-------|----------|
| E-posta eşleşmesi | ⬜ | Google'dan dönen e-posta ile DB'deki e-posta eşleştirilir |
| Otomatik birleştirme | ⬜ | Sadece Google e-postası `email_verified: true` ise birleştirme yapılır |
| Çift hesap önleme | ⬜ | `Account(provider, providerAccountId)` unique constraint |
| Hesap bağlantısı kaldırma | ⬜ | Şifresi olmayan kullanıcı Google bağlantısını kaldıramaz |

### 6.3 Mevcut Güvenlik Özelliklerinin Korunması

| Özellik | Etki | Aksiyon |
|---------|------|---------|
| Rate limiting | Google callback'e de uygulanır | `proxy.ts` → `/api/auth/google/callback` zaten `/api/auth/*` pattern'ine dahil, ek rate limit eklenebilir |
| CSRF double-submit | Google callback'te kullanılamaz (ama state ile korunur) | OAuth state parametresi CSRF yerine geçer |
| Brute force koruması | Google OAuth'ta brute force yok | Gerek yok — Google kendi rate limiting'ini uygular |
| HCaptcha | Google OAuth için gerekli değil | Google kendi bot korumasını uygular |
| JWT token formatı | Aynı kalır | `createToken()` fonksiyonu değişmeden kullanılır |
| Admin rol kontrolü | Aynı kalır | Yeni Google kullanıcıları `CUSTOMER` rolüyle oluşturulur |

---

## 7. Test Planı

### 7.1 Manuel Test Senaryoları

| # | Senaryo | Beklenen Sonuç |
|---|---------|----------------|
| 1 | Yeni kullanıcı — Google ile ilk giriş | Yeni User + Account oluşur, /profile'a redirect |
| 2 | Mevcut e-posta/şifre kullanıcısı — Google ile giriş (aynı e-posta) | Account bağlanır, mevcut user ile giriş |
| 3 | Google ile giriş yapmış kullanıcı — tekrar Google ile giriş | Mevcut Account bulunur, giriş yapılır |
| 4 | Kullanıcı Google izin ekranını reddeder | `/login?error=cancelled` redirect |
| 5 | State parametresi geçersiz (CSRF saldırısı) | 403 hatası, giriş reddedilir |
| 6 | Google OAuth sonrası admin paneline erişim | CUSTOMER rolüyle → admin erişimi reddedilir |
| 7 | Profil sayfasından Google hesabı bağlama | Account tablosuna kayıt eklenir |
| 8 | Profil sayfasından Google bağlantısını kaldırma (şifreli kullanıcı) | Account silinir |
| 9 | Profil sayfasından Google bağlantısını kaldırma (şifresiz kullanıcı) | "Önce şifre belirleyin" uyarısı |
| 10 | Google ile giriş sonrası logout | Cookie temizlenir, oturum sonlanır |
| 11 | Expired/invalid Google OAuth state cookie | Hata sayfasına redirect |

### 7.2 E2E Test (Playwright)

> 🤖 **AGENT YAPABİLİR** (mock ile)

Google OAuth akışı Playwright'ta doğrudan test edilemez (harici Google sayfası). Çözüm:
- `/api/auth/google/callback` route'u **test modunda** mock Google token kabul eder
- Veya test ortamı için ayrı bir test helper oluşturulur
- Auth guard testleri mevcut JWT sistemiyle aynı kalır

---

## 8. Dosya Değişiklik Haritası

### Yeni Dosyalar

| Dosya | Tür | Yapan |
|-------|-----|-------|
| `src/lib/google-oauth.ts` | Google OAuth yardımcı fonksiyonları | 🤖 Agent |
| `src/app/api/auth/google/route.ts` | OAuth başlatma endpoint'i | 🤖 Agent |
| `src/app/api/auth/google/callback/route.ts` | OAuth callback endpoint'i | 🤖 Agent |
| `src/app/api/auth/google/link/route.ts` | Hesap bağlama/kaldırma endpoint'i | 🤖 Agent |
| `src/components/auth/GoogleSignInButton.tsx` | Google giriş butonu bileşeni | 🤖 Agent |
| `prisma/migrations/XXXXXX_add_oauth_account/migration.sql` | Account tablosu migration'ı | 🤖 Agent |

### Değişecek Dosyalar

| Dosya | Değişiklik | Yapan |
|-------|-----------|-------|
| `prisma/schema.prisma` | Account modeli + User'a `accounts` ilişkisi ekleme | 🤖 Agent |
| `src/app/login/page.tsx` | Google butonu + ayırıcı + hata mesajları | 🤖 Agent |
| `src/components/auth/AuthModal.tsx` | Google butonu + ayırıcı | 🤖 Agent |
| `next.config.ts` | CSP → `connect-src` güncelleme | 🤖 Agent |
| `src/lib/csrf.ts` | Callback path'i exclude listesine ekleme (gerekirse) | 🤖 Agent |
| `.env` / `.env.example` | Google OAuth env değişkenleri ekleme | 🔧 Manuel (değerler) / 🤖 Agent (yapı) |
| `docker-compose.yml` | Environment değişkenleri ekleme | 🤖 Agent |

### Değişmeyecek Dosyalar (Korunacak)

| Dosya | Neden Dokunulmayacak |
|-------|---------------------|
| `src/lib/auth.ts` | `createToken()`, `setSessionCookie()`, `getCurrentUser()` olduğu gibi kullanılacak |
| `src/proxy.ts` | Rate limiting ve CSRF sistemi değişmeden çalışacak |
| `src/context/AuthContext.tsx` | `/api/auth/me` akışı aynı kalacak, token cookie'den okunacak |
| `src/app/api/auth/login/route.ts` | E-posta/şifre girişi aynı kalacak |
| `src/app/api/auth/register/route.ts` | HCaptcha'lı kayıt aynı kalacak |
| `src/app/api/auth/me/route.ts` | JWT doğrulama aynı kalacak |

---

## 9. Uygulama Sırası (Execution Order)

| Sıra | Adım | Yapan | Bağımlılıklar | Tahmini Etki |
|------|------|-------|---------------|-------------|
| **1** | Google Cloud Console ayarları (Bölüm 1) | 🔧 Manuel | Yok | Client ID & Secret elde edilir |
| **2** | `.env` dosyasına ortam değişkenleri ekleme (5.1) | 🔧 Manuel | Adım 1'den değerler | — |
| **3** | Prisma şema güncellemesi — Account modeli (2.1) | 🤖 Agent | Yok | `schema.prisma` |
| **4** | Prisma migration oluşturma (2.2) | 🤖 Agent | Adım 3 | Migration dosyası |
| **5** | Google OAuth yardımcı modülü (3.1) | 🤖 Agent | Adım 2 (env vars) | `src/lib/google-oauth.ts` |
| **6** | OAuth başlatma route'u (3.2) | 🤖 Agent | Adım 5 | `api/auth/google/route.ts` |
| **7** | OAuth callback route'u (3.3) | 🤖 Agent | Adım 4, 5, 6 | `api/auth/google/callback/route.ts` |
| **8** | CSP header güncelleme (3.4) | 🤖 Agent | Yok | `next.config.ts` |
| **9** | CSRF exclude güncelleme (3.5) — gerekirse | 🤖 Agent | Yok | `src/lib/csrf.ts` |
| **10** | GoogleSignInButton bileşeni (4.1) | 🤖 Agent | Yok | Yeni bileşen |
| **11** | Login sayfası güncelleme (4.2) | 🤖 Agent | Adım 10 | `login/page.tsx` |
| **12** | AuthModal güncelleme (4.3) | 🤖 Agent | Adım 10 | `AuthModal.tsx` |
| **13** | Hata mesajları / toast (4.6) | 🤖 Agent | Adım 11, 12 | Login sayfası |
| **14** | Hesap bağlama API route'u (3.6) | 🤖 Agent | Adım 4, 5 | `api/auth/google/link/route.ts` |
| **15** | Profil sayfası — bağlı hesaplar UI (4.4) | 🤖 Agent | Adım 14 | Profil bileşeni |
| **16** | Docker/Coolify env değişkenleri (5.2, 5.3) | 🔧 Manuel | Adım 1'den değerler | `docker-compose.yml` |
| **17** | Manuel test (7.1) | 🔧 Manuel | Tüm adımlar | — |
| **18** | E2E test yazma (7.2) — opsiyonel | 🤖 Agent | Adım 17 sonrası | Test dosyaları |

---

## 10. Özet

| Metrik | Değer |
|--------|-------|
| Yeni dosya | 6 |
| Değişen dosya | 7 |
| Dokunulmayan kritik dosya | 6 |
| Yeni npm paketi | 0 (`google-auth-library` zaten yüklü) |
| Prisma migration | 1 (Account tablosu) |
| Manuel adım | 4 (Google Cloud Console, env vars, Coolify, test) |
| Agent yapabilir adım | 14 |
| Risk seviyesi | **Düşük** — mevcut auth sistemi dokunulmaz |
| Geri alınabilirlik | **Yüksek** — OAuth dosyaları silinirse eski sisteme dönüş anında |

---

> **Sonraki adım:** Bu planı onaylayın. Onay sonrası Adım 1 (Google Cloud Console) sizin tarafınızdan tamamlandığında, Adım 3'ten itibaren kodlamaya başlayabilirim.
