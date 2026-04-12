# INFOS — Sunucu & Ortam Bilgileri

> Bu dosya, `sealand-next` projesinin deploy sürecine rehberlik edecek bilgiler toplanmıştır
> Format: Her sorunun altındaki `CEVAP:` satırına bilgiler girilmiştir.

---

## 1. VPS & Sunucu Bilgileri

**S1.1 — VPS'in IP adresi nedir?**
CEVAP: IPv4: 187.124.170.232

**S1.2 — VPS spesifikasyonları nedir?**
CEVAP: 2 vCPU, 8 GB RAM, 100 GB SSD, Ubuntu 24.04 LTS

**S1.3 — Sunucu lokasyonu nerede?**
CEVAP: Frankfurt

**S1.4 — SSH erişimi nasıl yapılandırıldı?**
CEVAP: Sadece şifre

---

## 2. Coolify Kurulumu

**S2.1 — Coolify hangi yöntemle kuruldu? (Script mi, Docker Compose mi, başka?)**
CEVAP: Coolify uygulamasını seçerek kurdum

**S2.2 — Coolify dashboard'una nasıl erişiyorsunuz?**
CEVAP: http://187.124.170.232:8000/

**S2.3 — Coolify'da `sealand-next` uygulaması oluşturuldu mu?**
CEVAP: Evet, "SeaLand" adında uygulama var, durumu "Running"

**S2.4 — Coolify'da uygulama tipi ne seçildi?**
CEVAP: Dockerfile

---

## 3. Domain & DNS & SSL

**S3.1 — Domain satın alındı mı?**
CEVAP: Hayır. Domain alındıktan sonra DNS yöntemi ve SSL sertifikası ile ilgilenilecektir. 'sealandtrip.com' domainini kullanacağım ancak şu anda bu domaini başka sitede kullanıyorum, daha sonra bu projedeki siteye geçiricem.

---

## 4. Veritabanı (PostgreSQL)

**S4.1 — PostgreSQL nerede çalışıyor?**
CEVAP: Coolify üzerinde Docker container olarak — Coolify → Databases → "SeaLandDB" adında PostgreSQL

**S4.2 — Veritabanı adı, kullanıcı adı oluşturuldu mu?**
CEVAP: Veritabanı adı: `SeaLandDB`, kullanıcı adı: `postgres`

**S4.3 — DATABASE_URL formatı nasıl? (şifresiz örnek)**
CEVAP: `postgres://postgres:***@o1wy319zwhbzfr5nag33n6dk:5432/postgres`

**S4.4 — Prisma migrate deploy çalıştırıldı mı? Migration'lar uygulandı mı?**
CEVAP: Evet. `npx prisma migrate deploy` — 6 migration bulundu, hepsi uygulandı. Seed de çalıştırıldı (4 kategori, 7 lokasyon, 5 destinasyon, 8 tur, admin kullanıcı, 2 blog yazısı).

---

## 5. Git Repository

**S5.1 — Proje GitHub'a push edildi mi? Repo URL'i nedir?**
CEVAP:
`https://github.com/erencankur/sealand-next` (private repo)
origin	https://github.com/erencankur/sealand-next.git (fetch)
origin	https://github.com/erencankur/sealand-next.git (push)

**S5.2 — Coolify bu repo'ya bağlandı mı? (Deploy key veya GitHub App ile)**
CEVAP: Evet

**S5.3 — Ana branch adı nedir? (main, master, vb.)**
CEVAP: `main`

---

## 6. Coolify Build & Deploy Ayarları

**S6.1 — Coolify'da build komutu ne olarak ayarlandı?**
CEVAP: Build Pack: Dockerfile

**S6.2 — Coolify'da start/run komutu ne?**
CEVAP: `node server.js` (Dockerfile'ın CMD satırında tanımlandı)

**S6.3 — Coolify'da PORT env değişkeni ayarlandı mı? Kaç?**
CEVAP: Network Ports Exposes 3000

**S6.4 — Coolify'da Dockerfile kullanılıyor mu? (Repoda Dockerfile var — kullanıldı mı?)**
CEVAP: Evet, Build Pack: Dockerfile — repodaki `sealand-next/Dockerfile` kullanılıyor

**S6.5 — İlk build başarıyla tamamlandı mı? Hata aldıysa kopyalayın:**
CEVAP: Build geçmişi ve fix'ler için aşağıdaki S6.6 bölümüne bakın.

---

## 6.6 — BUILD HATA GEÇMİŞİ & FİX'LER

| # | Hata | Kök Neden | Çözüm | Commit | Durum |
|---|------|-----------|-------|--------|-------|
| 1 | Repository not found | GitHub Deploy Key yok | S5.3 talimatlarıyla Deploy Key eklendi | — | ✅ |
| 2 | `Cannot find module 'dotenv'` in prisma.config.ts | `dotenv` devDependency, `npm ci` sadece prod kurar | Dockerfile'da `npm ci` → `npm install --frozen-lockfile`; prisma.config.ts'de try-catch ile opsiyonel | 6053aad | ✅ |
| 3 | `JWT_SECRET is required in production` | auth.ts module-level çağrı, Dockerfile'da JWT_SECRET tanımlı değil | Dockerfile builder stage'e `ARG JWT_SECRET` + `ENV JWT_SECRET=placeholder` eklendi | d2013b4 | ✅ |
| 4 | `import dotenv from "dotenv"` (seed.ts) | prisma/seed.ts Docker context'e dahil, Turbopack çözmeye çalıştı | `.dockerignore`'a `prisma/seed.ts` eklendi | d8a0ade | ✅ |
| 5 | `iyzipay` module type error | `@types/iyzipay` → `export = Iyzipay` (CJS), kod ESM `import` kullanıyordu | `require("iyzipay")` ile değiştirildi | ef7e4d3 | ✅ |
| 6 | `Failed to collect page data for /api/admin/audit-logs` | 42 API route + 22 sayfa dosyasında `export const dynamic = "force-dynamic"` eksik — Next.js build sırasında DB bağlantısı gerektiren route'ları statik render etmeye çalıştı | Tüm API route ve page dosyalarına `force-dynamic` eklendi (64 dosya) | fc9bcf0 | ✅ |
| 7 | `afb50c4` eski VPS dosyaları temizlendi | Legacy dosyalar kafa karıştırıyordu | nginx/, ecosystem.config.js, scripts/ silindi | afb50c4 | ✅ |
| 8 | `'use client'` direktifi sıralama hatası | 22 client component'ta `export const dynamic` satırı `'use client'`'tan önce geliyordu — Next.js 16 `'use client'`'ın ilk satır olmasını zorunlu kılar | 22 dosyada satır 1-2 yer değiştirildi; contact/page.tsx'de `import dynamic` → `import dynamicImport` | a59b017 | ✅ |

**Son commit:** `1e1f5a7` — Prisma CLI + config runner stage'e eklendi. Site çalışıyor.

---

## 7. Environment Variables (.env)

**S7.1 — Coolify Environment Variables (ZORUNLU)**

### Coolify'da eklenmesi gereken değişkenler

**Coolify Dashboard → Applications → "SeaLand" → Environment Variables**

| Name | Value | Buildtime | Runtime |
|------|-------|-----------|---------|
| `DATABASE_URL` | `postgres://postgres:<SIFRE>@o1wy319zwhbzfr5nag33n6dk:5432/postgres` | ✅ Açık | ✅ Açık |
| `JWT_SECRET` | `X5zsGpSdAbqcUUF/CmQxzCPccSptorK1LTZaFasPnck=` | ✅ Açık | ✅ Açık |
| `NODE_ENV` | `production` | ✅ Açık | ✅ Açık |
| `NEXT_PUBLIC_BASE_URL` | `http://cy7vi947imysmsi3jf1k9pjo.187.124.170.232.sslip.io` | ✅ Açık | ✅ Açık |


### Diğer opsiyonel env değişkenleri (sonradan eklenebilir)
```
IYZICO_API_KEY=...          # Ödeme sistemi
IYZICO_SECRET_KEY=...       # Ödeme sistemi
IYZICO_BASE_URL=https://sandbox-api.iyzipay.com
HCAPTCHA_SECRET_KEY=...     # Captcha doğrulama
RESEND_API_KEY=...          # E-posta gönderimi
NEXT_PUBLIC_HCAPTCHA_SITE_KEY=...
```

---

## 8. Nginx Durumu

**S8.1 — Sunucuda ayrıca Nginx kurulu mu?**
CEVAP: Hayır, Nginx kurulu değil (hiçbir çıktı yok, temiz VPS) 

---

## 9. Mevcut Durum Özeti

**S9.1 — Şu an sitenin durumu nedir?**

```
[✅] Site çalışıyor: http://cy7vi947imysmsi3jf1k9pjo.187.124.170.232.sslip.io/
[✅] Build başarılı (commit 1e1f5a7)
[✅] Migration'lar uygulandı (6 migration)
[✅] Seed tamamlandı (turlar, kategoriler, admin kullanıcı, blog)
[✅] Tüm sayfalar yükleniyor, turlar listeleniyor
```

### Son Commit Geçmişi (en yeni üstte)

| Commit | Açıklama | Durum |
|--------|----------|-------|
| `1e1f5a7` | Prisma CLI + config runner stage'e eklendi | ✅ |
| `6a230e4` | schema url eklendi (sonra revert edildi) | ✅ |
| `c44aae5` | prisma.config.ts runner'dan çıkarıldı | ✅ |
| `db6480a` | Prisma dir runner stage'e kopyalandı | ✅ |
| `a59b017` | `'use client'` direktif sıralama fix (22 dosya) | ✅ |
| `afb50c4` | Eski VPS dosyaları temizlendi | ✅ |
| `fc9bcf0` | `force-dynamic` — 42 API route + 22 sayfa | ✅ |
| `ef7e4d3` | iyzipay `require` fix | ✅ |
| `d8a0ade` | `prisma/seed.ts` `.dockerignore`'a eklendi | ✅ |
| `07a28fc` | Dockerfile `ARG` tanımları + bcryptjs dependencies'e | ✅ |
| `d2013b4` | JWT_SECRET Dockerfile placeholder | ✅ |
| `6053aad` | `prisma.config.ts` dotenv try-catch | ✅ |

---

### ⚡ BUILD SONRASI YAPILACAKLAR (Öncelik Sırasıyla)

#### ADIM 1 — Build başarılı mı kontrol et
```
Coolify → Applications → "SeaLand" → Deployments
Beklenen: "Deployment successful" + Status "Running"
```

#### ADIM 2 — Prisma migration'ları çalıştır (ZORUNLU — tablolar yok)
```bash
# VPS SSH'dan:
docker ps | grep -i sealand          # Container ID'yi bul
docker exec -it <CONTAINER_ID> npx prisma migrate deploy
# Beklenen: "X migrations applied."
```

#### ADIM 3 — Admin kullanıcısı oluştur
```bash
docker exec -it <CONTAINER_ID> npx prisma db seed
```

#### ADIM 4 — Siteyi test et
```
http://cy7vi947imysmsi3jf1k9pjo.187.124.170.232.sslip.io/
(http://187.124.170.232:3000 ÇALIŞMAYACAK — Coolify Traefik ile routing yapıyor)
```

#### ADIM 5 — Kalan env değişkenlerini ekle (opsiyonel servisler için)
```
IYZICO_API_KEY / IYZICO_SECRET_KEY   → Ödeme sistemi
RESEND_API_KEY                        → E-posta
HCAPTCHA_SECRET_KEY                   → Captcha
NEXT_PUBLIC_HCAPTCHA_SITE_KEY         → Captcha (frontend)
```

---

**S9.2 — Bilinen Limitasyonlar**

| Sorun | Neden | Çözüm |
|-------|-------|-------|
| `http://187.124.170.232:3000` açılmıyor | Coolify Traefik yönetiyor, port 3000 dışa açık değil | sslip.io URL'i kullan |
| `[LOGGER] File write failed` | Container'da `public/logs/` dizini yok | Kritik değil, runtime'ı etkilemez |
| Ödeme çalışmıyor | `IYZICO_*` env'leri eklenmedi | ADIM 5 |
| E-posta çalışmıyor | `RESEND_API_KEY` eklenmedi | ADIM 5 |
| HTTPS yok | Domain alınmadı | `sealandtrip.com` alındıktan sonra DNS + SSL |

---

**S9.3 — NEWPLAN5.md Faz Durumu**

```
[✅] Faz 0 — VPS satın alma + Coolify kurulumu ✅
[~]  Faz 1 — VPS güvenlik kurulumu (KISMI — UFW/fail2ban bilinmiyor)
[~]  Faz 2 — SSL + Reverse proxy (Traefik var, domain/HTTPS yok)
[✅] Faz 3 — Veritabanı (PostgreSQL ayakta, migrations uygulandı, seed tamamlandı)
[✅] Faz 4 — İlk deploy (commit 1e1f5a7, build başarılı, site çalışıyor)
[✅] Faz 5 — Post-deploy validasyon (turlar listeleniyor, admin mevcut, sayfalar yükleniyor)
```

---

## 10. DETAYLI EYLEM PLANI (Sıfırdan Adım Adım)

> Bu plan, hiçbir ön bilgi gerektirmeden her adımı sıfırdan anlatır.
> Her adımda neyi, nerede, nasıl yapacağın tam olarak açıklanmıştır.
> **Sırayla takip et. Bir adımı tamamlamadan diğerine geçme.**

---

### ADIM 1 — Coolify'da `NEXT_PUBLIC_BASE_URL` Değerini Düzelt

**Sorun:** Şu anda Coolify'da `NEXT_PUBLIC_BASE_URL` = `http://187.124.170.232:3000` olarak ayarlanmış. Bu URL çalışmıyor çünkü Coolify'ın Traefik reverse proxy'si port 3000'i dışa açmıyor.

**Yapılacak:**
1. Tarayıcıda aç: `http://187.124.170.232:8000`
2. Sol menüden **Applications** → **"SeaLand"** tıkla
3. Üst menüden **"Environment Variables"** sekmesine geç
4. `NEXT_PUBLIC_BASE_URL` satırını bul
5. Değerini şununla değiştir: `http://cy7vi947imysmsi3jf1k9pjo.187.124.170.232.sslip.io`
6. **"Available at Buildtime"** toggle'ının **açık (yeşil)** olduğundan emin ol
7. **Save** butonuna tıkla
8. ⚠️ Bu değişiklik yeni bir build gerektirir — ADIM 2'den sonra tetikleyeceğiz

**Durum:** [x] Yapıldı

---

### ADIM 2 — Gereksiz Proje Dosyalarını Temizle

**Sorun:** Projede eski VPS (Nginx + PM2) mimarisinden kalan 4 dosya var. Artık Docker + Coolify kullandığımız için bunlar gereksiz ve kafa karıştırıcı.

**Silinecek dosyalar ve nedenleri:**

| Dosya | Neden Silinmeli |
|-------|-----------------|
| `nginx/sealand.conf` | Nginx kullanılmıyor, Coolify+Traefik var |
| `ecosystem.config.js` | PM2 config dosyası, Docker'da PM2 yok |
| `scripts/deploy.sh` | Eski VPS deploy scripti, Coolify otomatik deploy yapıyor |
| `scripts/backup.sh` | Eski cron backup scripti, Docker volume'larla yedekleme yapılır |

**Ayrıca güncellenmesi gereken:**
| Dosya | Durum |
|-------|-------|
| `DEPLOYMENT.md` | İçeriği tamamen eski (Nginx + PM2 anlatıyor). Coolify'a göre güncellenecek |

**Yapılacak:** Bu temizliği ben (Copilot) yapacağım. Onay verdiğinde dosyaları sileceğim, DEPLOYMENT.md'yi güncelleyeceğim, commit + push yapacağım.

**Durum:** [ ] Onay bekleniyor

---

### ADIM 3 — Coolify'da Build Durumunu Kontrol Et

**Yapılacak:**
1. Tarayıcıda aç: `http://187.124.170.232:8000`
2. Sol menüden **Applications** → **"SeaLand"** tıkla
3. Üst menüden **"Deployments"** sekmesine geç
4. En üstteki deployment'a bak:
   - ✅ **"Deployment successful"** yazıyorsa → ADIM 4'e geç
   - ❌ **"Deployment failed"** yazıyorsa → hata logunu kopyala, buraya yapıştır

**Eğer ADIM 1'deki env değişikliğini yaptıysan:**
- Deployments sayfasında sağ üstte **"Redeploy"** butonuna tıkla
- Yeni build başlayacak, 3-5 dakika bekle
- Tekrar kontrol et

**Durum:** [ ] Yapılmadı

---

### ADIM 4 — Coolify Terminal ile Migration Çalıştır

> **ÖNEMLİ:** `docker ps`, `docker exec` gibi komutları **kendi bilgisayarının terminali değil**, VPS sunucusu üzerinde çalıştırman gerekiyor. Bunu yapmanın 2 yolu var:

#### YOL A — Coolify Dashboard Terminali (EN KOLAY)
1. `http://187.124.170.232:8000` aç
2. **Applications** → **"SeaLand"** tıkla
3. Üst menüdeki sekmelerde **"Terminal"** sekmesini bul ve tıkla
4. Açılan terminale şu komutu yaz ve Enter'a bas:
```bash
npx prisma migrate deploy
```
5. Beklenen çıktı:
```
6 migrations found in prisma/migrations
6 migrations applied successfully
```

#### YOL B — SSH ile VPS'e Bağlanma (Alternatif)
1. Mac'inde Terminal uygulamasını aç (Spotlight'a "Terminal" yaz)
2. Şu komutu yaz:
```bash
ssh root@187.124.170.232
```
3. Şifreni gir (VPS şifresi, Hostinger'dan aldığın)
4. Şimdi VPS'in içindesin. Şu komutu yaz:
```bash
docker ps
```
5. Çıktıda "sealand" geçen satırı bul, ilk sütundaki **CONTAINER ID**'yi kopyala (örn: `a1b2c3d4e5f6`)
6. Şu komutu yaz (container ID'yi kendi değerinle değiştir):
```bash
docker exec -it a1b2c3d4e5f6 npx prisma migrate deploy
```
7. Beklenen çıktı: `6 migrations applied successfully`

**Durum:** [x] Yapıldı — `npx prisma migrate deploy` → 6 migration bulundu, hepsi uygulandı (container: c0e372203c10). Prisma v7 zorlukları: prisma.config.ts + `npm install prisma@7.5.0 --no-save` runner stage'e eklenmesi gerekti (4 Dockerfile iterasyonu).

---

### ADIM 5 — Admin Kullanıcısı Oluştur (Seed)

Prisma `db seed` container'da çalışmadığı için (tsx, dotenv, @prisma/adapter-pg eksik), raw SQL kullanan özel bir Node.js seed scripti yazıldı (`pg` + `bcryptjs` kullanarak).

**Sonuç:**
- 4 kategori (Sunset Cruises, Dinner Shows, Private Yachts, City Tours)
- 7 lokasyon (Istanbul, Bursa, Cappadocia, Izmir, Pamukkale, Sile, Sapanca)
- 5 destinasyon
- 8 tur
- 1 admin kullanıcı (admin@sealandtrip.com)
- 2 blog yazısı

**Durum:** [x] Yapıldı

---

### ADIM 6 — Siteyi Test Et

1. Homepage: ✅ Yükleniyor — turlar, destinasyonlar, "Why Choose Us" bölümü görünüyor
2. /tours: ✅ 9 tur listeleniyor (8 seed + 1 önceden eklenen "Example Tour")
3. Filtreler (location, category, duration, price): ✅ Çalışıyor
4. Footer: ✅ Sosyal medya, partner web siteleri, iletişim bilgileri

**Durum:** [x] Yapıldı

---

### ADIM 7 — Kalan Env Değişkenlerini Ekle (Opsiyonel)

Bu adım ödeme, e-posta ve captcha sistemlerinin çalışması için gerekli. Şimdilik atlanabilir.

| Değişken | Ne İşe Yarıyor | Nereden Alınır |
|----------|----------------|----------------|
| `IYZICO_API_KEY` | Ödeme sistemi (iyzico) | iyzico merchant dashboard |
| `IYZICO_SECRET_KEY` | Ödeme sistemi (iyzico) | iyzico merchant dashboard |
| `IYZICO_BASE_URL` | iyzico API endpoint | Sandbox: `https://sandbox-api.iyzipay.com` |
| `RESEND_API_KEY` | E-posta gönderimi | resend.com dashboard |
| `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | Captcha (frontend) | hcaptcha.com dashboard |
| `HCAPTCHA_SECRET_KEY` | Captcha (backend) | hcaptcha.com dashboard |

**Durum:** [ ] Atlandı / [ ] Yapıldı