# Prisma ile Database Kontrol Rehberi

Bu projede Prisma kurulumu `@sealand/storefront` workspace'i altında durur:

- Prisma schema: `apps/storefront/prisma/schema.prisma`
- Prisma config: `apps/storefront/prisma.config.ts`
- Migration klasoru: `apps/storefront/prisma/migrations`
- Generated client: `apps/storefront/src/generated/prisma`
- Database connection: repo kokundeki `.env` icindeki `DATABASE_URL`

> Not: `DATABASE_URL` gizli bilgidir. Terminal ciktisini paylasirken URL, kullanici adi, sifre, host ve port bilgilerini maskeleyin.

## 1. Bagimliliklarin hazir oldugunu kontrol et

Repo kokunden calistir:

```bash
npm install
```

Bu proje npm workspace kullaniyor. Prisma paketleri `apps/storefront/package.json` icinde bulunur.

## 2. DATABASE_URL var mi kontrol et

Degeri yazdirmadan sadece tanimli olup olmadigini kontrol et:

```bash
node -e "require('dotenv').config({ path: '.env', quiet: true }); console.log(process.env.DATABASE_URL ? 'DATABASE_URL tanimli' : 'DATABASE_URL eksik')"
```

Beklenen sonuc:

```text
DATABASE_URL tanimli
```

## 3. Prisma Client uret

Repo kokunden calistir:

```bash
npm run --workspace=@sealand/storefront db:generate
```

Beklenen sonuc: Prisma Client `apps/storefront/src/generated/prisma` altina uretilir.

## 4. Prisma schema gecerliligini kontrol et

Repo kokunden calistir:

```bash
npm run --workspace=@sealand/storefront db:validate
```

Beklenen sonuc:

```text
The schema at prisma/schema.prisma is valid
```

## 5. Migration durumu kontrol et

Repo kokunden calistir:

```bash
npm run --workspace=@sealand/storefront db:status
```

Beklenen sonuc su an bu projede:

```text
27 migrations found in prisma/migrations
Database schema is up to date!
```

Bu komut database'e gercekten baglanir. Eger `DATABASE_URL` hataliysa veya database kapaliysa burada hata alirsiniz.

## 6. Database icerigini Prisma Client ile kontrol et

Tablo sayilarini okumak icin:

```bash
npm run --workspace=@sealand/storefront db:check
```

23 Nisan 2026 tarihinde bu repo icin dogrulanan sonuc:

```text
users: 17
tours: 26
tourOptions: 4
categories: 5
destinations: 6
bookings: 3
reviews: 7
```

## 7. Prisma Studio ile gorsel kontrol yap

Repo kokunden calistir:

```bash
npm run --workspace=@sealand/storefront db:studio
```

Terminalde acilan URL'yi tarayicida ac. Genelde su adrese gelir:

```text
http://localhost:5555
```

Prisma Studio'da su kontrolleri yapilabilir:

- `Tour` tablosunda tur kayitlarini incele
- `TourOption` tablosunda tur opsiyonlarini incele
- `Booking` tablosunda booking kayitlarini incele
- `User` tablosunda admin/kullanici kayitlarini incele
- `Review` tablosunda yorum kayitlarini incele

Studio'yu kapatmak icin terminalde `Ctrl+C` kullan.

## 8. Schema ile canli database farkini kontrol et

Canli database'den introspection ciktisini ekrana basmak icin:

```bash
cd apps/storefront
node scripts/prisma-root-env.mjs db pull --print
```

Bu komut dosyayi degistirmez, sadece canli database semasini terminale basar. Fark analizi yaparken mevcut `prisma/schema.prisma` ile karsilastirabilirsiniz.

## 9. Degisiklik yaparken guvenli akis

Schema degistireceksen:

```bash
cd apps/storefront
node scripts/prisma-root-env.mjs migrate dev --name aciklayici_migration_adi
npm run db:generate
```

Production veya paylasimli ortamda migration uygulamak icin:

```bash
cd apps/storefront
node scripts/prisma-root-env.mjs migrate deploy
```

Onemli kurallar:

- Canli database'de rastgele `db push` kullanma.
- Migration dosyalarini elle degistirmeden once mevcut ortamin durumunu kontrol et.
- Silme veya kolon tipi degistirme gibi veri kaybi riski olan islemlerde once backup al.
- SeaLand admin icin operasyonel verileri kontrol ederken `net revenue`, bookings, tours, options, media ve reviews tablolarini birlikte dusun.

## 10. Hata durumunda hizli kontrol listesi

- `DATABASE_URL eksik`: repo kokundeki `.env` icinde `DATABASE_URL` var mi kontrol et.
- `P1001` veya connection hatasi: database host/port erisilebilir mi kontrol et.
- `schema.prisma is valid` geciyor ama app hata veriyor: `npm run --workspace=@sealand/storefront db:generate` tekrar calistir.
- Migration bekliyor gorunuyorsa: once `npm run --workspace=@sealand/storefront db:status`, sonra uygun ortamdaysa `migrate deploy`.
- Prisma Studio acilmiyorsa: 5555 portu dolu olabilir; terminal ciktisindaki alternatif URL'yi kullan.
