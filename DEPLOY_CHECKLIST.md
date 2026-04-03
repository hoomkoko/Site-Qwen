# SeaLand Trip — Deploy Checklist

> Her deploy öncesi bu listeyi kontrol edin.  
> Son güncelleme: 3 Nisan 2026

---

## 1. Environment Variables

### Zorunlu

- [ ] `DATABASE_URL` — PostgreSQL bağlantı string'i (internal hostname)
- [ ] `JWT_SECRET` — Min 32 karakter, `openssl rand -base64 48`
- [ ] `NODE_ENV` — `production`
- [ ] `NEXT_PUBLIC_BASE_URL` — Site URL'i (ör: `https://sealandtrip.com`)
- [ ] `CRON_SECRET` — Cron endpoint auth token, `openssl rand -hex 32`
- [ ] `CALLBACK_SECRET` — Iyzipay HMAC imza anahtarı, min 32 karakter

### Ödeme

- [ ] `IYZICO_API_KEY` — Iyzipay API key
- [ ] `IYZICO_SECRET_KEY` — Iyzipay secret key
- [ ] `IYZICO_BASE_URL` — Sandbox: `https://sandbox-api.iyzipay.com` / Prod: `https://api.iyzipay.com`

### E-posta

- [ ] `RESEND_API_KEY` — Resend API key
- [ ] `FROM_EMAIL` — Gönderici (varsayılan: `Sealand Trip <noreply@sealandtrip.com>`)
- [ ] `ADMIN_EMAIL` — Admin bildirim adresi

### Captcha

- [ ] `NEXT_PUBLIC_HCAPTCHA_SITEKEY` — Client-side site key
- [ ] `HCAPTCHA_SECRET_KEY` — Server-side doğrulama key

### Error Tracking (Sentry)

- [ ] `SENTRY_DSN` — Server-side DSN
- [ ] `NEXT_PUBLIC_SENTRY_DSN` — Client-side DSN
- [ ] `SENTRY_ORG` — Organizasyon slug (build-time, source map upload)
- [ ] `SENTRY_PROJECT` — Proje slug (build-time, source map upload)

### Coolify Ayarları

- [ ] Tüm env var'larda **"Available at Buildtime"** toggle **AÇIK**
- [ ] Port: **3000**
- [ ] Build Pack: **Dockerfile**

---

## 2. Volume Mount (Kalıcı Depolama)

Coolify → Applications → SeaLand Site → **Storages**:

- [ ] `/app/public/uploads` — Kullanıcı yüklemeleri
- [ ] `/app/public/fotolar` — Tur fotoğrafları
- [ ] `/app/public/logolar` — Logo dosyaları

---

## 3. Migration

- [ ] `npx prisma migrate status` — bekleyen migration olup olmadığını kontrol et
- [ ] `entrypoint.sh` otomatik `prisma migrate deploy` çalıştırır, deploy logunda kontrol et
- [ ] Migration hatası varsa: bkz. [RUNBOOK.md — Migration Geri Alma](RUNBOOK.md#6-migration-geri-alma-rollback)

---

## 4. Cron Jobs

`entrypoint.sh` tarafından 30 dakika arka plan döngüsü ile çalıştırılır:

- [ ] `/api/cron/cleanup` — Süresi dolmuş booking/reservation temizliği
- [ ] `/api/cron/emails` — Zamanlanmış e-posta gönderimi + terk edilen sepet hatırlatması
- [ ] `CRON_SECRET` doğru set edilmiş olmalı (yoksa 401 ile reddedilir)

---

## 5. Deploy Sonrası Smoke Tests

### Temel kontroller:

- [ ] `GET /api/health` → `{"status":"ok","database":"connected"}`
- [ ] Ana sayfa yükleniyor (/)
- [ ] Bir tur detay sayfası yükleniyor (/tours/[slug])
- [ ] Admin paneli erişilebilir (/admin)

### İşlevsel kontroller:

- [ ] Sepete tur ekleme çalışıyor
- [ ] Promo kod doğrulama çalışıyor
- [ ] hCaptcha form doğrulaması aktif
- [ ] Coolify Logs'ta hata yok

### Sentry kontrolleri:

- [ ] Sentry dashboard'da proje görünüyor
- [ ] Source map'ler yüklenmiş (build logunda kontrol)
- [ ] Test hatası gönder: browser console'dan `throw new Error("Sentry test")`

---

## 6. Domain & SSL

- [ ] DNS A record → VPS IP adresi
- [ ] Coolify → Domains'e domain eklendi
- [ ] Traefik SSL sertifikası otomatik alındı (birkaç dakika sürebilir)
- [ ] `NEXT_PUBLIC_BASE_URL` HTTPS ile güncel
- [ ] HTTP → HTTPS yönlendirmesi çalışıyor

---

## 7. Yedekleme

- [ ] Backup dizini mevcut: `/var/backups/sealand-postgres/`
- [ ] `bash scripts/backup-db.sh` çalışıyor
- [ ] Yedek dosyası oluşuyor ve boyutu makul

---

## 8. İlk Kurulum Ek Adımlar

> Yalnızca ilk deploy'da gerekli:

- [ ] `npx prisma db seed` — Admin kullanıcısı oluştur
- [ ] Admin panelinden giriş yap ve şifreyi değiştir
- [ ] Iyzipay dashboard'da callback URL'i ayarla: `https://DOMAIN/api/payments/callback`
