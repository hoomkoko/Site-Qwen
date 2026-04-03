# SeaLand Trip — RUNBOOK (Operasyonel Kılavuz)

> Son güncelleme: 3 Nisan 2026  
> Bu dokümanda sık karşılaşılan operasyonel senaryolar ve çözümleri yer alır.

---

## İçindekiler

1. [Sentry Alarm Yanıtı](#1-sentry-alarm-yanıtı)
2. [Slot Tutarsızlığı Onarımı](#2-slot-tutarsızlığı-onarımı)
3. [Email Backlog Temizliği](#3-email-backlog-temizliği)
4. [Veritabanı Yedekleme](#4-veritabanı-yedekleme)
5. [Veritabanı Geri Yükleme](#5-veritabanı-geri-yükleme)
6. [Migration Geri Alma (Rollback)](#6-migration-geri-alma-rollback)
7. [Deploy & Redeploy](#7-deploy--redeploy)
8. [Cron Job Sorunları](#8-cron-job-sorunları)
9. [Ödeme (Iyzipay) Sorunları](#9-ödeme-iyzipay-sorunları)
10. [Yüksek CPU / Memory Kullanımı](#10-yüksek-cpu--memory-kullanımı)

---

## 1. Sentry Alarm Yanıtı

### Yeni hata bildirimi geldiğinde:

1. **Sentry Dashboard** → ilgili issue'yu aç
2. **Stack trace** ve **breadcrumbs** kontrol et
3. Hata sıklığını değerlendir (tek seferlik mi, tekrarlayan mı?)
4. **Kritik hatalar** (payment, booking, auth):
   - Coolify → Logs ile canlı container loglarını kontrol et
   - Etkilenen kullanıcıları tespit et
   - Gerekirse hotfix branch oluştur → PR → merge → auto-deploy
5. **Non-kritik hatalar** (UI, optional feature):
   - Issue'yu Sentry'de assign et
   - Sprint backlog'a ekle

### Sentry ortam değişkenleri:
```
SENTRY_DSN=https://xxx@xxx.ingest.sentry.io/xxx
NEXT_PUBLIC_SENTRY_DSN=https://xxx@xxx.ingest.sentry.io/xxx
SENTRY_ORG=your-org
SENTRY_PROJECT=sealand-next
```

---

## 2. Slot Tutarsızlığı Onarımı

### Belirti:
- Tur kapasitesi doldu gösteriyor ama gerçekte boş slot var
- Veya tersine: bookedSlots sayısı gerçek PAID booking'lerden farklı

### Çözüm:

Coolify → SeaLand Site → **Terminal** sekmesi:

```bash
npx tsx scripts/repair-slots.ts
```

Bu script:
- Tüm `TourAvailability` kayıtlarını tarar
- Her tarih için `PAID` booking'lerdeki toplam kişi sayısını hesaplar
- `bookedSlots` değerini doğru sayıya günceller
- **Idempotent** — tekrar çalıştırılabilir, zarar vermez
- Dry-run değil, doğrudan düzeltir (çıktıda değişen kayıtları raporlar)

### Doğrulama:

```sql
SELECT ta."tourId", ta."date", ta."bookedSlots",
       COALESCE(SUM(b."adultCount" + b."childCount" + b."infantCount"), 0) as actual
FROM "TourAvailability" ta
LEFT JOIN "Booking" b ON b."tourId" = ta."tourId"
  AND b."bookingDate" = ta."date"
  AND b."status" = 'PAID'
GROUP BY ta."id"
HAVING ta."bookedSlots" != COALESCE(SUM(b."adultCount" + b."childCount" + b."infantCount"), 0);
```

Sonuç boş olmalı — tutarsızlık kalmadı demektir.

---

## 3. Email Backlog Temizliği

### Belirti:
- Kullanıcılar booking doğrulama / hatırlatma e-postası almıyor
- `EmailQueue` tablosunda çok sayıda `PENDING` kayıt birikmiş

### Teşhis:

```sql
SELECT "status", COUNT(*) FROM "EmailQueue" GROUP BY "status";
```

### Çözüm — Manuel cron tetikleme:

```bash
# Container içinden (Coolify Terminal):
curl -s -X POST http://localhost:3000/api/cron/emails \
  -H "Authorization: Bearer $CRON_SECRET" \
  -H "Content-Type: application/json" | jq .
```

Beklenen yanıt:
```json
{
  "scheduled": { "sent": 15, "failed": 2, "skipped": 1 },
  "abandoned": { "sent": 3, "skipped": 0 },
  "timestamp": "2026-04-03T10:30:00.000Z"
}
```

### Sürekli başarısız olanları temizle:

```sql
-- retryCount limiti dolmuş (≥3) ve FAILED olanları sil
DELETE FROM "EmailQueue"
WHERE "status" = 'FAILED' AND "retryCount" >= 3 AND "createdAt" < NOW() - INTERVAL '7 days';
```

### RESEND_API_KEY kontrolü:
Eğer tüm e-postalar başarısız oluyorsa → Coolify env'de `RESEND_API_KEY` doğru set edilmiş mi kontrol et.

---

## 4. Veritabanı Yedekleme

### Otomatik yedek:

```bash
# Coolify Terminal'den:
bash scripts/backup-db.sh
```

- `pg_dump` ile gzip sıkıştırmalı yedek alır
- Yedek dizini: `/var/backups/sealand-postgres/`
- 7 günlük rotasyon (eski yedekler otomatik silinir)
- Dosya adı formatı: `sealand_YYYYMMDD_HHMMSS.sql.gz`

### Manuel yedek (container dışından):

```bash
pg_dump -h <VPS_IP> -p 5555 -U postgres postgres | gzip > sealand_backup_$(date +%Y%m%d).sql.gz
```

---

## 5. Veritabanı Geri Yükleme

> **DİKKAT:** Bu işlem mevcut verileri siler. Yalnızca kritik durumlarda yapın.

```bash
# Sıkıştırılmış yedekten geri yükle
gunzip -c /var/backups/sealand-postgres/sealand_YYYYMMDD_HHMMSS.sql.gz | psql -h localhost -U postgres postgres
```

Geri yüklemeden sonra:
```bash
npx prisma migrate deploy   # Eksik migration varsa uygula
```

---

## 6. Migration Geri Alma (Rollback)

> Prisma `migrate deploy` rollback desteklemez. Manuel SQL ile geri alınmalıdır.

### Son migration'ı geri alma:

1. Migration dosyasını incele: `prisma/migrations/TIMESTAMP_NAME/migration.sql`
2. Ters işlemleri yaz (DROP INDEX, DROP TABLE, ALTER COLUMN vb.)
3. Coolify Terminal'den ters SQL'i çalıştır:
   ```bash
   psql $DATABASE_URL -c "DROP INDEX IF EXISTS \"Index_name\";"
   ```
4. `_prisma_migrations` tablosundan kaydı sil:
   ```sql
   DELETE FROM "_prisma_migrations" WHERE "migration_name" = 'TIMESTAMP_NAME';
   ```
5. Schema dosyasını da geri al (git revert)
6. Redeploy

---

## 7. Deploy & Redeploy

### Normal deploy:
`main` branch'e push → Coolify otomatik build + deploy

### Manuel redeploy:
Coolify → Applications → SeaLand Site → **Redeploy**

### Deploy sonrası kontroller:
1. `GET /api/health` — `{"status":"ok","database":"connected"}` dönmeli
2. Coolify Logs → Migration başarılı mı?
3. Site erişilebilir mi? (ana sayfa + bir tur detay sayfası)
4. Sentry'de yeni hata var mı?

### Deploy başarısız olursa:
1. Coolify → Deployments → ilgili deploy logunu incele
2. Build hatası mı, runtime hatası mı?
3. Build hatası: env var eksik olabilir (DATABASE_URL, JWT_SECRET)
4. Runtime hatası: migration sorunu olabilir → `npx prisma migrate status`

---

## 8. Cron Job Sorunları

### Cron çalışmıyor:
1. `CRON_SECRET` env var set mi?
2. Coolify Logs'ta cron loglarını ara: `CRON_CLEANUP`, `CRON_EMAILS`
3. Manuel test:
   ```bash
   curl -s -X POST http://localhost:3000/api/cron/cleanup \
     -H "Authorization: Bearer $CRON_SECRET" | jq .
   ```

### Cron döngüsü durmuş:
- `entrypoint.sh` her 30 dakikada `cron.js` çalıştırır
- Container restart gerekebilir: Coolify → **Restart**

---

## 9. Ödeme (Iyzipay) Sorunları

### Sandbox ↔ Production geçiş:
```
# Sandbox
IYZICO_BASE_URL=https://sandbox-api.iyzipay.com

# Production
IYZICO_BASE_URL=https://api.iyzipay.com
```

### Callback gelmiyor:
1. `CALLBACK_SECRET` doğru set mi?
2. Iyzipay dashboard'da callback URL doğru mu?
   - Olması gereken: `https://sealandtrip.com/api/payments/callback`
3. Sentry/Logs'ta `CALLBACK_HMAC_INVALID` hatası var mı?

### Ödeme başarısız ama booking PENDING kaldı:
- Cron her 30 dk'da 2 saatten eski PENDING booking'leri EXPIRED yapar
- Acil temizlik:
  ```sql
  UPDATE "Booking" SET "status" = 'EXPIRED', "paymentStatus" = 'EXPIRED'
  WHERE "status" = 'PENDING' AND "paymentStatus" = 'PENDING'
  AND "createdAt" < NOW() - INTERVAL '2 hours';
  ```

---

## 10. Yüksek CPU / Memory Kullanımı

### Teşhis:
```bash
# Container içi
top -n 1 -b | head -20
```

### Node.js memory limiti:
- Docker Compose'da `--max-old-space-size=512` ayarlı
- Limit aşılıyorsa container restart olabilir

### Olası nedenler:
1. **Email backlog:** Çok sayıda e-posta kuyruğu → cron tetikle veya temizle
2. **Büyük sorgu:** Admin panel booking listesi filtresiz → pagination kontrol et
3. **Memory leak:** Sentry'de `OutOfMemoryError` var mı? Container loglarında `SIGKILL` var mı?

### Hızlı çözüm:
Coolify → SeaLand Site → **Restart**
