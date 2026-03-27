# SeaLand Trip — Deployment Rehberi (Coolify)

Bu proje **Hostinger VPS + Coolify** uzerinde Docker container olarak calisir.
Nginx, PM2 veya manuel deploy gerekmez — Coolify her seyi otomatik yonetir.

---

## Altyapi Ozeti

| Bilesen | Teknoloji | Aciklama |
|---------|-----------|----------|
| VPS | Hostinger, Ubuntu 24.04 | 2 vCPU, 8GB RAM, Frankfurt |
| Deploy Platform | Coolify (port 8000) | Dashboard: http://187.124.170.232:8000 |
| Reverse Proxy | Traefik (Coolify yonetir) | SSL termination + routing |
| Database | PostgreSQL (Coolify Docker) | Internal hostname ile baglanti |
| Build | Dockerfile (3-stage) | deps → builder → runner |
| Runtime | node:22-alpine, standalone | CMD node server.js |

---

## Environment Variables (Coolify Dashboard)

**Coolify → Applications → "SeaLand Site" → Environment Variables**

Her degisken icin "Available at Buildtime" toggle ACIK olmali.

| Name | Deger | Not |
|------|-------|-----|
| DATABASE_URL | postgres://postgres:<SIFRE>@o1wy319zwhbzfr5nag33n6dk:5432/postgres | Internal hostname kullan |
| JWT_SECRET | <uretilen-deger> | JWT imzalama anahtari |
| NODE_ENV | production | |
| NEXT_PUBLIC_BASE_URL | http://cy7vi947imysmsi3jf1k9pjo.187.124.170.232.sslip.io | sslip.io URL, 3000 portu degil |

> UYARI: DATABASE_URL icin internal hostname kullanilmali (o1wy319zwhbzfr5nag33n6dk:5432),
> dis IP (187.124.170.232:5555) degil. Dis IP sadece kendi bilgisayarindan DB erisimine yarar.

### Opsiyonel Env Degiskenleri (Sonradan eklenebilir)

```
IYZICO_API_KEY=...
IYZICO_SECRET_KEY=...
IYZICO_BASE_URL=https://sandbox-api.iyzipay.com
RESEND_API_KEY=...
NEXT_PUBLIC_HCAPTCHA_SITE_KEY=...
HCAPTCHA_SECRET_KEY=...
```

---

## Ilk Kurulum

### 1. Coolify'da Uygulama Olustur
- Coolify Dashboard → New Resource → Application
- Source: GitHub (Deploy Key ile bagli)
- Repo: erencankur/sealand-next, Branch: main
- Build Pack: Dockerfile
- Port: 3000

### 2. Environment Variables Ekle
Yukardaki tabloyu kullanarak tum zorunlu degiskenleri ekle.
Her degisken icin "Available at Buildtime" toggle ACIK olmali.

### 3. Ilk Deploy'u Baslat
Coolify → Applications → SeaLand Site → Deploy

### 4. Prisma Migrationlari Calistir — ZORUNLU, yalnizca ilk kurulumda
Deploy basarili olduktan sonra Coolify Terminal sekmesinden:
```bash
npx prisma migrate deploy
```
Beklenen cikti: 6 migrations applied successfully

### 5. Admin Kullanicisi Olustur — ZORUNLU, yalnizca ilk kurulumda
```bash
npx prisma db seed
```

---

## Sonraki Deploylar (Otomatik)

main branch'e push yapildiginda Coolify otomatik olarak:
1. Yeni Docker image build eder
2. Health check yapar
3. Sifir-downtime ile yeni container'i ayaga kaldirır

Manuel tetiklemek icin: Coolify → Applications → SeaLand Site → Redeploy

---

## Log ve Monitoring

| Kontrol | Yer |
|---------|-----|
| Uygulama loglari | Coolify → SeaLand Site → Logs |
| Build loglari | Coolify → SeaLand Site → Deployments → ilgili deployment |
| DB yonetimi | Coolify → Databases → SeaLandDB |
| Health check | GET /api/health |

---

## ⚠️ Kalici Dosya Depolama (Uploads)

Yüklenen resimler container icinde `public/uploads/` dizinine kaydedilir.
**Yeni deploy yapildiginda container yeniden olusturulur ve yuklenen dosyalar KAYBOLUR.**

### Coolify'da Volume Ayari (ZORUNLU)

1. Coolify → Applications → SeaLand Site → **Storages** sekmesi
2. Asagidaki volume'leri ekle:

| Container Path | Aciklama |
|----------------|----------|
| `/app/public/uploads` | Yuklenen resimler |
| `/app/public/fotolar` | Tur fotolari |
| `/app/public/logolar` | Logo dosyalari |

3. **Redeploy** yap ki volume mount aktif olsun

> NOT: Volume eklenmeden yuklenen tum dosyalar bir sonraki deploy'da kaybolur.
> docker-compose.yml'da zaten tanimli ancak Coolify Dockerfile build'de docker-compose kullanmaz.

---

## Sorun Giderme

| Sorun | Kontrol |
|-------|---------|
| Build failed | Coolify → Deployments → Deploy log |
| Site acilmiyor | Coolify → Logs → runtime hatalari |
| DB baglanti hatasi | DATABASE_URL internal hostname kullaniyor mu? |
| 187.124.170.232:3000 acilmiyor | Normal — Traefik routing yapiyor, sslip.io URL'i kullan |

---

## Domain (sealandtrip.com) Eklenince

1. Coolify → SeaLand Site → Settings → Domains → sealandtrip.com ekle
2. DNS: A record → 187.124.170.232
3. Coolify Traefik otomatik Let's Encrypt SSL sertifikasi alir
4. NEXT_PUBLIC_BASE_URL degerini https://sealandtrip.com olarak guncelle → Redeploy
