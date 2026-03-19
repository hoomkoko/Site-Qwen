# SeaLand Trip — Deployment Rehberi

Bu dokümantasyon, projenin Hostinger VPS üzerinde production ortamına deploy edilmesini kapsar.

---

## Gereksinimler

- Ubuntu 22.04+ VPS
- Node.js 20+ (LTS)
- PostgreSQL 15+
- Nginx
- PM2 (`npm install -g pm2`)
- Certbot (SSL)

---

## 1. Sunucu Hazırlık

```bash
# Sistem güncellemesi
sudo apt update && sudo apt upgrade -y

# Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# PM2
sudo npm install -g pm2

# Nginx
sudo apt install -y nginx

# Certbot
sudo apt install -y certbot python3-certbot-nginx

# PostgreSQL
sudo apt install -y postgresql postgresql-contrib
```

---

## 2. Veritabanı Kurulumu

```bash
sudo -u postgres psql

CREATE USER sealand WITH PASSWORD 'STRONG_PASSWORD_HERE';
CREATE DATABASE sealand_prod OWNER sealand;
GRANT ALL PRIVILEGES ON DATABASE sealand_prod TO sealand;
\q
```

---

## 3. Proje Kurulumu

```bash
# Proje dizini
sudo mkdir -p /var/www/sealand
sudo chown $USER:$USER /var/www/sealand

# Repo clone
cd /var/www/sealand
git clone <repo-url> .

# Ortam değişkenleri
cp .env.production.example .env
# .env dosyasını düzenle — tüm değerleri gerçek production değerleri ile doldur
nano .env

# Bağımlılıklar
npm ci --omit=dev

# Prisma
npx prisma generate
npx prisma migrate deploy

# Seed (opsiyonel — ilk kurulumda)
npx tsx prisma/seed.ts

# Build
npm run build
```

---

## 4. Nginx Yapılandırması

```bash
sudo cp nginx/sealand.conf /etc/nginx/sites-available/sealand.conf
sudo ln -s /etc/nginx/sites-available/sealand.conf /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

---

## 5. SSL Sertifikası

```bash
sudo certbot --nginx -d sealandtrip.com -d www.sealandtrip.com
```

Certbot, Nginx yapılandırmasını otomatik günceler ve yenileme cron'u ekler.

---

## 6. PM2 ile Başlatma

```bash
cd /var/www/sealand
pm2 start ecosystem.config.js
pm2 save
pm2 startup  # Sistem başlangıcında otomatik başlat
```

### PM2 Komutları

| Komut | Açıklama |
|-------|----------|
| `pm2 status` | Process durumu |
| `pm2 logs sealand` | Canlı loglar |
| `pm2 restart sealand` | Yeniden başlat |
| `pm2 stop sealand` | Durdur |
| `pm2 monit` | Canlı monitor |

---

## 7. Otomatik Yedekleme

```bash
# Backup dizini
sudo mkdir -p /backups/sealand

# Cron ayarla
crontab -e
# Ekle: Her gece 02:00
0 2 * * * /var/www/sealand/scripts/backup.sh
```

---

## 8. Firewall

```bash
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
sudo ufw status
```

---

## 9. Güncelleme (Sonraki Deploy'lar)

```bash
cd /var/www/sealand
./scripts/deploy.sh
```

Veya manuel:
```bash
git pull origin main
npm ci --omit=dev
npx prisma migrate deploy
npx prisma generate
npm run build
pm2 restart sealand
```

---

## 10. Health Check

Uygulama sağlık durumu: `GET /api/health`

```json
{
  "status": "ok",
  "uptime": 3600,
  "database": "connected",
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

PM2 ile monitoring:
```bash
pm2 monit
```

---

## Sorun Giderme

| Sorun | Çözüm |
|-------|-------|
| 502 Bad Gateway | `pm2 status` kontrol, `pm2 restart sealand` |
| DB bağlantı hatası | `DATABASE_URL` kontrol, PostgreSQL servis durumu |
| SSL hatası | `sudo certbot renew --dry-run` |
| Permission hatası | `sudo chown -R $USER:$USER /var/www/sealand` |
| Build hatası | `npx tsc --noEmit` ile hata kontrol |
