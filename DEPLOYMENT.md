# SeaLand Trip — Deployment Rehberi

> Son güncelleme: 3 Nisan 2026  
> Proje: Next.js 16.2.3 (Standalone) + PostgreSQL 17 + Docker  
> Platform: Hostinger VPS + Coolify

---

## İçindekiler

1. [Altyapı Mimarisi](#altyapı-mimarisi)
2. [Teknoloji Yığını](#teknoloji-yığını)
3. [Environment Variables](#environment-variables)
4. [İlk Kurulum](#ilk-kurulum)
5. [Deploy Süreci](#deploy-süreci)
6. [Cron Jobs](#cron-jobs)
7. [Monitoring & Health Check](#monitoring--health-check)
8. [Kalıcı Dosya Depolama](#kalıcı-dosya-depolama)
9. [Veritabanı Yönetimi](#veritabanı-yönetimi)
10. [Güvenlik](#güvenlik)
11. [Sorun Giderme](#sorun-giderme)
12. [Domain Yapılandırması](#domain-yapılandırması)
13. [Bakım Scriptleri](#bakım-scriptleri)

---

## Altyapı Mimarisi

```
┌─────────────────────────────────────────────────────────┐
│                     Hostinger VPS                       │
│               Ubuntu 24.04 (Frankfurt)                  │
│                 2 vCPU / 8 GB RAM                       │
│                                                         │
│  ┌─────────────────────────────────────────────────┐    │
│  │                   Coolify                        │    │
│  │              (port 8000, dashboard)              │    │
│  │                                                  │    │
│  │  ┌──────────┐     ┌─────────────────────────┐   │    │
│  │  │ Traefik  │────▶│  Next.js Container       │   │    │
│  │  │ (Proxy)  │     │  node:22-alpine          │   │    │
│  │  │ SSL/TLS  │     │  Port 3000               │   │    │
│  │  └──────────┘     │                           │   │    │
│  │                    │  ┌─────────────────────┐  │   │    │
│  │                    │  │ entrypoint.sh        │  │   │    │
│  │                    │  │ ├─ prisma migrate    │  │   │    │
│  │                    │  │ ├─ cron loop (30dk)  │  │   │    │
│  │                    │  │ └─ node server.js    │  │   │    │
│  │                    │  └─────────────────────┘  │   │    │
│  │                    └──────────┬──────────────┘   │    │
│  │                               │                   │    │
│  │                    ┌──────────▼──────────────┐   │    │
│  │                    │  PostgreSQL 17           │   │    │
│  │                    │  (Coolify managed)       │   │    │
│  │                    │  Internal hostname       │   │    │
│  │                    └─────────────────────────┘   │    │
│  └─────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

| Bileşen | Teknoloji | Detay |
|---------|-----------|-------|
| **VPS** | Hostinger, Ubuntu 24.04 | 2 vCPU, 8 GB RAM, Frankfurt DC |
| **Orkestrasyon** | Coolify (port 8000) | Git-push ile otomatik deploy |
| **Reverse Proxy** | Traefik (Coolify yönetir) | SSL termination + routing |
| **Veritabanı** | PostgreSQL 17 (Alpine) | Coolify Docker, internal hostname |
| **Build** | Dockerfile (3 aşamalı) | deps → builder → runner |
| **Runtime** | node:22-alpine, standalone | `entrypoint.sh` → `node server.js` |
| **Error Tracking** | Sentry (@sentry/nextjs) | Client + Server + Edge |
| **Ödeme** | Iyzipay (iyzipay@2.0.65) | Checkout form + callback |
| **E-posta** | Resend (resend@6.9.4) | Transactional email |
| **Captcha** | hCaptcha | Form koruması |

---

## Teknoloji Yığını

| Kategori | Paket | Versiyon |
|----------|-------|----------|
| Framework | Next.js | 16.2.3 |
| React | react / react-dom | 19.2.3 |
| ORM | Prisma (client + adapter-pg) | 7.5.0 |
| DB Driver | pg | 8.20.0 |
| Error Tracking | @sentry/nextjs | 10.47.0 |
| Ödeme | iyzipay | 2.0.65 |
| E-posta | resend | 6.9.4 |
| Auth | jose (JWT) + bcryptjs | 6.2.1 / 3.0.3 |
| Validation | zod | 4.3.6 |
| Image | sharp | 0.34.5 |
| Captcha | @hcaptcha/react-hcaptcha | 2.0.2 |
| Maps | leaflet | 1.9.4 |
| Test | vitest + @vitest/coverage-v8 | 4.1.2 |

**Prisma Schema:** 36 model, 17 migration (son: `f1_1_expand_booking_status`)

---

## Environment Variables

### Zorunlu (Build + Runtime)

> **Coolify → Applications → "SeaLand Site" → Environment Variables**  
> Her değişken için **"Available at Buildtime"** toggle **AÇIK** olmalı.

| Değişken | Açıklama | Örnek |
|----------|----------|-------|
| `DATABASE_URL` | PostgreSQL bağlantı string'i (internal hostname!) | `postgresql://postgres:SIFRE@INTERNAL_HOST:5432/postgres` |
| `JWT_SECRET` | JWT imzalama anahtarı (min 32 karakter) | `openssl rand -base64 48` ile üret |
| `NODE_ENV` | Ortam | `production` |
| `NEXT_PUBLIC_BASE_URL` | Site URL'i (Traefik üzerinden) | `https://sealandtrip.com` |
| `CRON_SECRET` | Cron endpoint Bearer token | `openssl rand -hex 32` ile üret |
| `CALLBACK_SECRET` | Iyzipay callback HMAC imza anahtarı (min 32 karakter) | `openssl rand -hex 32` ile üret |

> **UYARI:** `DATABASE_URL` için **Coolify internal hostname** kullanılmalı —  
> dış IP adresi değil. Dış IP sadece kendi bilgisayarınızdan DB erişimi içindir.

### Ödeme (Iyzipay)

| Değişken | Açıklama |
|----------|----------|
| `IYZICO_API_KEY` | Iyzipay API anahtarı |
| `IYZICO_SECRET_KEY` | Iyzipay gizli anahtar |
| `IYZICO_BASE_URL` | API endpoint — sandbox: `https://sandbox-api.iyzipay.com`, prod: `https://api.iyzipay.com` |

### E-posta (Resend)

| Değişken | Açıklama | Varsayılan |
|----------|----------|------------|
| `RESEND_API_KEY` | Resend API anahtarı | — |
| `FROM_EMAIL` | Gönderici adresi | `Sealand Trip <noreply@sealandtrip.com>` |
| `ADMIN_EMAIL` | Admin bildirim e-postası | `info@sealandtrip.com` |

### Captcha (hCaptcha)

| Değişken | Açıklama |
|----------|----------|
| `NEXT_PUBLIC_HCAPTCHA_SITEKEY` | Client-side site key (public) |
| `HCAPTCHA_SECRET_KEY` | Server-side doğrulama anahtarı |

### Error Tracking (Sentry)

| Değişken | Açıklama | Aşama |
|----------|----------|-------|
| `SENTRY_DSN` | Server-side Sentry DSN | Runtime |
| `NEXT_PUBLIC_SENTRY_DSN` | Client-side Sentry DSN (public) | Runtime |
| `SENTRY_ORG` | Sentry organizasyon slug'ı | Build-time (source map upload) |
| `SENTRY_PROJECT` | Sentry proje slug'ı | Build-time (source map upload) |

> Sentry DSN eklenmezse hata izleme devre dışı kalır — uygulama çalışmaya devam eder.

### Docker Compose (Lokal Geliştirme)

| Değişken | Açıklama | Varsayılan |
|----------|----------|------------|
| `POSTGRES_USER` | PostgreSQL kullanıcı | `sealand` |
| `POSTGRES_PASSWORD` | PostgreSQL şifre | — (zorunlu) |
| `POSTGRES_DB` | Veritabanı adı | `sealand` |
| `APP_PORT` | Uygulama portu | `3000` |
| `NEXT_TELEMETRY_DISABLED` | Next.js telemetri | `1` (devre dışı) |

---

## İlk Kurulum

### 1. Coolify'da Uygulama Oluştur

1. **Coolify Dashboard** → New Resource → Application
2. Source: **GitHub** (Deploy Key ile bağlı)
3. Repo: `erencankur/sealand-next`, Branch: `main`
4. Build Pack: **Dockerfile**
5. Port: **3000**

### 2. Environment Variables Ekle

Yukarıdaki tablolardan tüm **zorunlu** değişkenleri ekle.  
Her değişken için **"Available at Buildtime"** toggle **AÇIK** olmalı.

### 3. Volume Mount Ayarla (ZORUNLU)

Coolify → Applications → SeaLand Site → **Storages** sekmesi:

| Container Path | Açıklama |
|----------------|----------|
| `/app/public/uploads` | Kullanıcı yüklemeleri |
| `/app/public/fotolar` | Tur fotoğrafları |
| `/app/public/logolar` | Logo dosyaları |

> Volume olmadan yüklenen dosyalar bir sonraki deploy'da **kaybolur**.

### 4. İlk Deploy'u Başlat

Coolify → Applications → SeaLand Site → **Deploy**

`entrypoint.sh` otomatik olarak şunları yapar:
1. Dizin izinlerini düzeltir (`su-exec`)
2. PostgreSQL'in hazır olmasını bekler (30 deneme × 2s = max 60s)
3. `prisma migrate deploy` çalıştırır (tüm migration'ları uygular)
4. Cron loop'u arka planda başlatır
5. `node server.js` ile uygulamayı ayağa kaldırır

### 5. Admin Kullanıcısı Oluştur — Yalnızca ilk kurulumda

Coolify → SeaLand Site → **Terminal** sekmesi:
```bash
npx prisma db seed
```

---

## Deploy Süreci

### Otomatik Deploy (CI/CD)

`main` branch'e push yapıldığında Coolify otomatik olarak:

1. **Build:** 3 aşamalı Dockerfile ile yeni Docker image oluşturur
2. **Migrate:** `entrypoint.sh` → `prisma migrate deploy` (yeni migration varsa uygular)
3. **Health Check:** `GET /api/health` — DB bağlantısı doğrulanana kadar bekler
4. **Switch:** Sıfır-downtime ile yeni container'ı aktif eder

### Manuel Deploy

Coolify → Applications → SeaLand Site → **Redeploy**

### Dockerfile Build Aşamaları

```
Stage 1 (deps)     → node_modules kurulumu (package-lock.json cache)
Stage 2 (builder)  → next build (standalone output)
Stage 3 (runner)   → node:22-alpine, minimal image
                      ├── .next/standalone/
                      ├── .next/static/
                      ├── public/
                      ├── prisma/ (schema + migrations)
                      ├── cron.js
                      └── entrypoint.sh
```

**Health Check (Docker):** `wget -qO- http://localhost:3000/api/health`  
Interval: 15s | Timeout: 5s | Start Period: 60s | Retries: 3

---

## Cron Jobs

Cron işleri `entrypoint.sh` tarafından arka plan döngüsü olarak çalıştırılır.  
`cron.js` her **30 dakikada** bir iki endpoint'i çağırır:

| Endpoint | Görev | Açıklama |
|----------|-------|----------|
| `POST /api/cron/cleanup` | Temizlik | Süresi dolmuş cart reservation'ları siler, PENDING booking'leri EXPIRED yapar |
| `POST /api/cron/emails` | E-posta | Zamanlanmış e-postaları gönderir, terk edilmiş sepet hatırlatması |

**Yetkilendirme:** Her istek `Authorization: Bearer $CRON_SECRET` header'ı taşır.

> `CRON_SECRET` tanımlanmazsa cron çağrıları 401 ile reddedilir.

---

## Monitoring & Health Check

### Health Check Endpoint

```
GET /api/health
```

**Başarılı yanıt (200):**
```json
{
  "status": "ok",
  "uptime": 3600,
  "database": "connected",
  "dbLatencyMs": 2,
  "timestamp": "2026-04-03T10:15:30.123Z"
}
```

**Hata yanıtı (503):**
```json
{
  "status": "degraded",
  "uptime": 3600,
  "database": "disconnected",
  "timestamp": "2026-04-03T10:15:30.123Z"
}
```

### Loglama

| Kanal | Konum |
|-------|-------|
| Uygulama logları | Coolify → SeaLand Site → **Logs** |
| Build logları | Coolify → SeaLand Site → **Deployments** → ilgili deploy |
| DB yönetimi | Coolify → Databases → SeaLandDB |
| Hata izleme | **Sentry Dashboard** (client + server + edge hataları) |
| Yapılandırılmış loglar | Container içi `/app/logs/` dizini (JSON format) |

### Sentry Yapılandırması

| Runtime | Dosya | DSN Env |
|---------|-------|---------|
| Browser (Client) | `sentry.client.config.ts` | `NEXT_PUBLIC_SENTRY_DSN` |
| API Routes (Server) | `sentry.server.config.ts` | `SENTRY_DSN` |
| Middleware (Edge) | `sentry.edge.config.ts` | `SENTRY_DSN` |

- **Traces Sample Rate:** %20 (her 5 istekten 1'i)
- **Session Replay:** Normalde kapalı, hata anında %100
- DSN tanımlanmazsa Sentry otomatik devre dışı

---

## Kalıcı Dosya Depolama

Yüklenen dosyalar container içinde `/app/public/...` dizinlerine kaydedilir.  
Container yeniden oluşturulduğunda bu dosyalar **kaybolur** — volume mount **zorunludur**.

### Coolify Volume Ayarı

Coolify → Applications → SeaLand Site → **Storages** sekmesi:

| Container Path | Host Path (Coolify otomatik) | Açıklama |
|----------------|------------------------------|----------|
| `/app/public/uploads` | Coolify managed volume | Kullanıcı yüklemeleri |
| `/app/public/fotolar` | Coolify managed volume | Tur fotoğrafları |
| `/app/public/logolar` | Coolify managed volume | Logo dosyaları |

Volume ekledikten sonra **Redeploy** yapılması gerekir.

> `docker-compose.yml`'da volume tanımları mevcuttur ancak Coolify Dockerfile build'inde docker-compose kullanılmaz.

### Upload Servisi

Yüklenen dosyalar `/uploads/:path*` URL'i üzerinden sunulur.  
`next.config.ts` rewrite kuralı: `/uploads/:path*` → `/api/serve-upload/:path*`

---

## Veritabanı Yönetimi

### Bağlantı Bilgileri

| Erişim Türü | Hostname | Port | Kullanım |
|-------------|----------|------|----------|
| **Container → DB** (production) | Coolify internal hostname | 5432 | `DATABASE_URL` için kullan |
| **Dış erişim** (debug) | VPS public IP | 5555 | Sadece kendi bilgisayardan |

### Migration'lar

Mevcut migration sayısı: **17**

```bash
# Migration durumunu kontrol et
npx prisma migrate status

# Bekleyen migration'ları uygula (production)
npx prisma migrate deploy

# Yeni migration oluştur (development)
npx prisma migrate dev --name aciklayici_isim
```

> `entrypoint.sh` her container başlatmada otomatik `prisma migrate deploy` çalıştırır.

### Yedekleme

```bash
# Manuel yedekleme
bash scripts/backup-db.sh
```

- `pg_dump` ile gzip sıkıştırmalı yedek alır
- 7 günlük rotasyon (eski yedekler otomatik silinir)
- Yedek dizini: `/var/backups/sealand-postgres/`

### Seed (İlk Veri)

```bash
npx prisma db seed    # seed.ts çalıştırır (admin user + örnek veri)
```

---

## Güvenlik

### Uygulanan Güvenlik Önlemleri

| Önlem | Durum | Detay |
|-------|-------|-------|
| **CSRF Koruması** | ✅ | Double-submit cookie pattern; ödeme callback ve cron endpoint'leri hariç |
| **Rate Limiting** | ✅ | IP bazlı, endpoint'e göre farklı limitler (login, register, API) |
| **XSS Koruması** | ✅ | HTML sanitizer + CSP header |
| **Güvenlik Header'ları** | ✅ | HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, COOP, CORP |
| **CSP (Content Security Policy)** | ✅ | Script/frame/connect kaynakları whitelist'li (hCaptcha, Iyzipay, Sentry) |
| **Parola Güvenliği** | ✅ | bcryptjs hash + min 8 karakter, büyük/küçük harf, rakam zorunlu |
| **Güvenli ID Üretimi** | ✅ | `crypto.getRandomValues()` (Math.random yerine) |
| **JWT Auth** | ✅ | jose kütüphanesi, HttpOnly cookie |
| **Fraud Detection** | ✅ | IP velocity, combined velocity, high-value guest kontrolü |
| **HMAC Callback** | ✅ | Iyzipay callback imza doğrulaması (`CALLBACK_SECRET`) |

### CSP Whitelisted Kaynaklar

```
script-src: 'self', hCaptcha, Iyzipay
frame-src:  hCaptcha, Iyzipay
connect-src: 'self', Sentry ingest, hCaptcha
img-src:    'self', data:, blob:
```

---

## Sorun Giderme

| Sorun | Kontrol / Çözüm |
|-------|------------------|
| **Build başarısız** | Coolify → Deployments → Deploy log; build-time env var'lar set mi? |
| **Site açılmıyor** | Coolify → Logs → runtime hataları; Traefik routing kontrol |
| **DB bağlantı hatası** | `DATABASE_URL` internal hostname kullanıyor mu? `SELECT 1` testi yap |
| **Migration hatası** | `npx prisma migrate status` ile kontrol; `prisma migrate deploy` tekrar dene |
| **Cron çalışmıyor** | `CRON_SECRET` set mi? Logs'ta cron çağrı loglarını kontrol et |
| **E-posta gönderilmiyor** | `RESEND_API_KEY` doğru mu? Sentry/logs'ta hata var mı? |
| **Ödeme hataları** | `IYZICO_API_KEY`, `IYZICO_SECRET_KEY` doğru mu? Sandbox vs prod kontrol |
| **Sentry veri gelmiyor** | `SENTRY_DSN` ve `NEXT_PUBLIC_SENTRY_DSN` set mi? DSN formatı doğru mu? |
| **Upload'lar kayboluyor** | Volume mount yapılmış mı? Redeploy sonrası volume aktif mi? |
| **Slot tutarsızlığı** | `npx tsx scripts/repair-slots.ts` — bookedSlots'u PAID booking'lerden yeniden hesaplar |
| **Health check 503** | DB bağlantısı kesilmiş olabilir; PostgreSQL container durumunu kontrol et |
| **Port 3000 erişilemiyor** | Normal — Traefik routing yapıyor, domain/sslip.io URL kullan |

---

## Domain Yapılandırması

### sealandtrip.com Aktif Etme

1. **DNS:** `A` record → VPS IP adresi
2. **Coolify:** SeaLand Site → Settings → Domains → `sealandtrip.com` ekle
3. **SSL:** Traefik otomatik Let's Encrypt sertifikası alır
4. **Env güncelle:** `NEXT_PUBLIC_BASE_URL` → `https://sealandtrip.com` → **Redeploy**
5. **HSTS:** `next.config.ts`'de zaten aktif (`max-age=63072000; includeSubDomains; preload`)

### HTTP → HTTPS Yönlendirme

`next.config.ts`'de `NEXT_PUBLIC_BASE_URL` `https://` ile başlıyorsa otomatik yönlendirme aktif.

---

## Bakım Scriptleri

| Script | Komut | Açıklama |
|--------|-------|----------|
| **DB Yedekleme** | `bash scripts/backup-db.sh` | pg_dump + gzip, 7 gün rotasyon |
| **Slot Onarımı** | `npx tsx scripts/repair-slots.ts` | bookedSlots'u PAID booking'lerden senkronize eder (idempotent) |
| **Görsel Tutarlılık** | `npx tsx scripts/reconcile-images.ts` | DB vs disk `/uploads/` karşılaştırması (read-only rapor) |
| **Option Migration** | `npx tsx scripts/migrate-options.ts` | Legacy tour.addons JSON → TourOption kayıtları (tek seferlik) |

---

## Hızlı Referans Komutları

```bash
# Deploy durumu
# Coolify Dashboard → Applications → SeaLand Site

# Migration durumu
npx prisma migrate status

# Migration uygula
npx prisma migrate deploy

# Seed çalıştır
npx prisma db seed

# Manuel yedek al
bash scripts/backup-db.sh

# Slot onarımı
npx tsx scripts/repair-slots.ts

# Görsel raporu
npx tsx scripts/reconcile-images.ts

# Test çalıştır (development)
npm test

# Test coverage (development)
npm run test:coverage

# Type check (development)
npm run typecheck

# Lint (development)
npm run lint
```
