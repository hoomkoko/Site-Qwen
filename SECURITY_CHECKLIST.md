# SeaLand Trip — Prodüksiyon Güvenlik Kontrol Listesi

Bu dosya canlıya çıkmadan önce kontrol edilmesi gereken tüm maddeleri içerir.

---

## 1. Ortam Değişkenleri

- [ ] `JWT_SECRET` — 256-bit random değer (`openssl rand -base64 32`)
- [ ] `DATABASE_URL` — Production PostgreSQL bağlantı dizgisi
- [ ] `RESEND_API_KEY` — Canlı Resend API anahtarı
- [ ] `IYZICO_API_KEY` / `IYZICO_SECRET_KEY` — Canlı Iyzico anahtarları
- [ ] `IYZICO_BASE_URL` — `https://api.iyzipay.com` (sandbox değil)
- [ ] `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` / `HCAPTCHA_SECRET_KEY` — hCaptcha anahtarları
- [ ] `NEXT_PUBLIC_BASE_URL` — `https://sealandtrip.com`
- [ ] `NODE_ENV` — `production`
- [ ] `ADMIN_EMAIL` / `FROM_EMAIL` — Doğru e-posta adresleri

## 2. Güvenlik Altyapısı

- [x] Security headers aktif (`next.config.ts` — CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy)
- [x] CSP hCaptcha izinleri ekli (`script-src`, `frame-src`, `connect-src`, `style-src`)
- [x] Rate limiting aktif (`middleware.ts` — auth + contact endpoints, 10 req/min)
- [x] JWT doğrulama middleware'de aktif (protected + admin paths)
- [x] `JWT_SECRET` production'da zorunlu (hem middleware.ts hem auth.ts'de guard var)
- [x] Parola hashleme `bcryptjs` ile yapılıyor
- [x] CORS: Next.js same-origin varsayılan

## 3. Veri Güvenliği

- [x] `.env*` dosyaları `.gitignore`'da
- [x] `/public/uploads/` `.gitignore`'da
- [x] `/logs/` `.gitignore`'da
- [x] `/src/generated/prisma` `.gitignore`'da
- [x] Hassas bilgiler (API key, secret) kaynak kodda yok — tümü env'den okunuyor
- [ ] Admin hesabı güçlü şifre ile oluşturuldu

## 4. Logging

- [x] Yapılandırılmış JSON log sistemi aktif (`logger.ts`)
- [x] Log rotasyonu: 10 MB / 5 dosya
- [x] Server-side `console.*` çağrıları `logger.ts`'e migrate edildi
- [x] Client-side `console.error` yalnızca catch bloklarında (kabul edilir)
- [x] Middleware rate limit logları yapılandırılmış JSON formatında

## 5. Veritabanı

- [ ] `npx prisma migrate deploy` ile migration'lar uygulandı
- [ ] Günlük otomatik yedekleme (`scripts/backup.sh` + cron)
- [ ] PostgreSQL güçlü şifre ile yapılandırıldı
- [ ] Veritabanına uzaktan erişim kapalı (yalnızca localhost)

## 6. Sunucu & SSL

- [ ] Nginx reverse proxy yapılandırıldı (`nginx/sealand.conf`)
- [ ] Certbot ile SSL sertifikası aktif
- [ ] HTTP → HTTPS yönlendirmesi aktif
- [ ] PM2 ile process management aktif
- [ ] Firewall açık portlar: yalnızca 22, 80, 443 (ufw)
- [ ] `client_max_body_size` uygun ayarlandı (10M)

## 7. Deployment

- [ ] `npm run build` başarılı
- [ ] `npx tsc --noEmit` — 0 hata
- [ ] Tüm statik dosyalar `/public/` altında ve erişilebilir
- [ ] `.next/` klasörü yalnızca build output (git'te yok)

---

**Son güncelleme:** Bu dosya Faz 9 kapsamında oluşturulmuştur.
