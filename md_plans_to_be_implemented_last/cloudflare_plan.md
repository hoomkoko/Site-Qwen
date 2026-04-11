# Cloudflare Migration Plan — SeaLand Next

> **Tarih:** 11 Nisan 2026
> **Proje:** sealand-next (Next.js 16.2.3, Prisma 7.5, PostgreSQL 17)
> **Mevcut Host:** Coolify (Hostinger VPS, Frankfurt) + Traefik + Let's Encrypt
> **Mevcut Domain:** `https://sitesealandtrip.duckdns.org/`
> **Hedef:** Cloudflare Tunnels (Zero Trust) + Cloudflare R2 (medya depolama)

---

## İçindekiler

1. [Faz 0 — Ön Hazırlık ve Alan Adı Stratejisi](#faz-0--ön-hazırlık-ve-alan-adı-stratejisi)
2. [Faz 1 — Cloudflare Hesap ve DNS Kurulumu](#faz-1--cloudflare-hesap-ve-dns-kurulumu)
3. [Faz 2 — Cloudflare Tunnel Kurulumu](#faz-2--cloudflare-tunnel-kurulumu)
4. [Faz 3 — Coolify + Tunnel Entegrasyonu](#faz-3--coolify--tunnel-entegrasyonu)
5. [Faz 4 — Cloudflare R2 Bucket Kurulumu](#faz-4--cloudflare-r2-bucket-kurulumu)
6. [Faz 5 — Next.js R2 Upload API Geliştirme](#faz-5--nextjs-r2-upload-api-geliştirme)
7. [Faz 6 — Admin Panel Gallery Güncelleme](#faz-6--admin-panel-gallery-güncelleme)
8. [Faz 7 — Mevcut Görsellerin R2'ye Taşınması](#faz-7--mevcut-görsellerin-r2ye-taşınması)
9. [Faz 8 — Güvenlik, CSP ve Final Ayarlar](#faz-8--güvenlik-csp-ve-final-ayarlar)
10. [Faz 9 — Test ve Go-Live Checklist](#faz-9--test-ve-go-live-checklist)
11. [Ortam Değişkenleri Özet Tablosu](#ortam-değişkenleri-özet-tablosu)

---

## Faz 0 — Ön Hazırlık ve Alan Adı Stratejisi

### 0.1 — DuckDNS Kısıtlaması ve Çözüm Stratejisi

> **🔴 KRİTİK BİLGİ:** DuckDNS, ücretsiz bir DDNS servisidir ve `duckdns.org` alan adının nameserver'larını değiştirmenize izin vermez. Cloudflare'i nameserver olarak DuckDNS'e bağlamak **teknik olarak mümkün DEĞİLDİR** çünkü `duckdns.org` domaini size ait değil — sadece bir subdomain (`sitesealandtrip.duckdns.org`) kullanıyorsunuz.

**İki Seçenek:**

| Seçenek | Avantajları | Dezavantajları |
|---------|-------------|----------------|
| **A) Gerçek domain satın al** (önerilen) | Cloudflare full proxy, CDN, WAF, SSL, Tunnel DNS routing, SEO avantajı, profesyonel görünüm | Yıllık ~10-15€ maliyet |
| **B) DuckDNS + Cloudflare Tunnel (CNAME routing)** | Ücretsiz, mevcut URL'yi korur | Cloudflare CDN/WAF/proxy avantajlarından yararlanamazsınız, Tunnel yine de çalışır ama DNS Cloudflare üzerinden yönetilmez |

### Önerim: Seçenek A — Gerçek Domain Al

Turizm ve rezervasyon platformu olduğu için profesyonel bir domain şarttır (örn: `sealandtrip.com`). Cloudflare üzerinden domain kaydı da yapabilirsiniz (Cloudflare Registrar — at-cost fiyat, ekstra kâr almaz).

> **📌 KARAR NOKTASI:** Devam etmeden önce bir domain adı belirle. Plan boyunca `sealandtrip.com` örneğini kullanacağım. DuckDNS ile devam etmek istersen Seçenek B'yi uygulayabiliriz ama R2 public URL'leri yine Cloudflare domain gerektirir.

### 0.2 — Mevcut Sistemin Yedeği
**📋 Manuel Görev**

```bash
# Sunucuda çalıştır (SSH ile bağlan)

# 1. PostgreSQL veritabanı yedeği
docker exec <coolify-postgres-container-name> pg_dump -U sealand sealand > ~/sealand-backup-$(date +%Y%m%d).sql

# 2. Upload dosyalarının yedeği
docker cp <coolify-app-container-name>:/app/public/uploads ~/sealand-uploads-backup
docker cp <coolify-app-container-name>:/app/public/fotolar ~/sealand-fotolar-backup

# 3. Coolify environment variables'ı not al (Coolify Dashboard → Application → Environment)
```

---

## Faz 1 — Cloudflare Hesap ve DNS Kurulumu

### 1.1 — Cloudflare Hesabı Oluştur
**📋 Manuel Görev**

1. [dash.cloudflare.com](https://dash.cloudflare.com) adresine git
2. **Sign Up** → E-posta ve şifre ile kayıt ol
3. E-posta doğrulamasını tamamla

### 1.2 — Domain Satın Al (Cloudflare Registrar veya Harici)
**📋 Manuel Görev**

**Seçenek A — Cloudflare Registrar'dan Al (önerilen):**
1. Cloudflare Dashboard → **Domain Registration** → **Register Domain**
2. İstediğin domain adını ara (örn: `sealandtrip.com`)
3. Satın alma işlemini tamamla
4. Domain otomatik olarak Cloudflare DNS'e bağlanır → **ek ayar gerekmez**

**Seçenek B — Harici Registrar'dan Al (Namecheap, Porkbun, vb.):**
1. Domain'i satın al
2. Cloudflare Dashboard → **Websites** → **Add a site** → Domain adını gir
3. **Free plan** seç → **Continue**
4. Cloudflare sana 2 nameserver verecek (örn: `ada.ns.cloudflare.com`, `bret.ns.cloudflare.com`)
5. Registrar'ın (Namecheap/Porkbun) paneline git → **DNS / Nameservers** ayarlarını bul
6. Mevcut nameserver'ları sil, Cloudflare'in verdiği 2 NS'i gir
7. Kaydet → Propagasyon 1-24 saat sürebilir (genelde 10-30 dk)
8. Cloudflare Dashboard'da domain'in **Active** olmasını bekle

### 1.3 — Temel DNS Kayıtları (Tunnel Olmadan Geçici)
**📋 Manuel Görev**

> **NOT:** Bu adım geçicidir. Faz 2'de Tunnel kurulduğunda DNS kaydı Tunnel CNAME'e dönüşecek. Eğer domain'i hemen test etmek istemiyorsan bu adımı atla, direkt Faz 2'ye geç.

Eğer Tunnel'dan önce siteyi test etmek istersen:
1. Cloudflare Dashboard → DNS → **Add Record**
2. Tür: `A`, Ad: `@`, Değer: `<Sunucu IP>`, Proxy: **ON** (turuncu bulut)
3. Tür: `A`, Ad: `www`, Değer: `<Sunucu IP>`, Proxy: **ON**

---

## Faz 2 — Cloudflare Tunnel Kurulumu

### 2.1 — Mimari Açıklama

```
                    ┌─────────────┐
  Kullanıcı ───────►│ Cloudflare  │ (SSL termination, CDN, WAF, DDoS koruması)
  (HTTPS)          │   Edge      │
                    └──────┬──────┘
                           │ (Cloudflare özel ağ — şifreli bağlantı)
                           ▼
                    ┌──────────────┐
                    │  cloudflared │ (Sunucudan dışarı giden bağlantı, gelen port açılmaz)
                    │  (daemon)    │
                    └──────┬───────┘
                           │ localhost:3000 (veya Traefik portu)
                           ▼
                    ┌──────────────┐
                    │ Coolify      │
                    │ (Traefik →   │
                    │  Next.js)    │
                    └──────────────┘
```

**Önemli:** Cloudflare Tunnel, sunucudan **dışarıya doğru** (outbound) bağlantı kurar. Sunucuda hiçbir inbound port açmanıza gerek kalmaz (80, 443 dahil). Bu, sunucuyu dış saldırılara karşı görünmez kılar.

### 2.2 — Cloudflare Zero Trust Dashboard Erişimi
**📋 Manuel Görev**

1. [one.dash.cloudflare.com](https://one.dash.cloudflare.com) adresine git
2. İlk girişte bir **Team Name** iste → Herhangi bir isim gir (örn: `sealand`)
3. **Free plan** seç (50 kullanıcıya kadar ücretsiz)

### 2.3 — Tunnel Oluştur (Cloudflare Dashboard'dan)
**📋 Manuel Görev**

1. Zero Trust Dashboard → **Networks** → **Tunnels** → **Create a tunnel**
2. Tunnel türü: **Cloudflared** seç → **Next**
3. Tunnel adı: `sealand-vps` → **Save tunnel**
4. Environment: **Docker** seç
5. Cloudflare sana bir `docker run` komutu gösterecek — bu komutu KOPYALA. İçinde `--token <TUNNEL_TOKEN>` olacak.

   Örnek:
   ```
   docker run cloudflare/cloudflared:latest tunnel --no-autoupdate run --token eyJhIjoi...
   ```
   
   **Bu token'ı güvenli bir yere kaydet!**

### 2.4 — Tunnel'a Public Hostname Ekle
**📋 Manuel Görev**

Tunnel oluşturulduktan sonra aynı sayfada **Public Hostnames** sekmesine gel:

1. **Add a public hostname**:
   - **Subdomain:** boş bırak (root domain için) veya `www`
   - **Domain:** `sealandtrip.com` (dropdown'dan seç)
   - **Type:** `HTTP`
   - **URL:** `host.docker.internal:3000`

   > **⚠️ ÖNEMLİ NOT (Coolify + Traefik):** Buradaki URL, Tunnel container'ının ulaşabileceği adres olmalı. İki seçenek var:
   >
   > **Seçenek A — Tunnel doğrudan Next.js container'a bağlanır (Traefik bypass):**
   > URL: `<nextjs-container-name>:3000` (Docker network üzerinden)
   > Bu durumda Traefik'in SSL ve routing rolü bypass edilir, Cloudflare SSL'i yönetir.
   >
   > **Seçenek B — Tunnel, Traefik üzerinden geçer:**
   > URL: `traefik:80` veya `localhost:80`
   > Traefik internal HTTP'den routing yapar, ama gereksiz katman ekler.
   >
   > **Önerim: Seçenek A** — Tunnel, direkt Next.js container'a bağlansın. Traefik artık dış trafiğe gerek duymayacak.

2. İkinci hostname ekle (www redirect):
   - **Subdomain:** `www`
   - **Domain:** `sealandtrip.com`
   - **Type:** `HTTP`
   - **URL:** `<nextjs-container-name>:3000` (aynı)

3. **Save hostname**

### 2.5 — cloudflared Container'ı Sunucuya Kur
**📋 Manuel Görev**

Sunucuya SSH ile bağlan ve aşağıdaki Docker Compose servisi ekle.

**Seçenek A — Coolify üzerinden ekle (önerilen):**

1. Coolify Dashboard → **Projects** → SeaLand projesi → **New Resource** → **Docker Compose**
2. Aşağıdaki compose dosyasını gir:

```yaml
version: '3.8'
services:
  cloudflared:
    image: cloudflare/cloudflared:latest
    container_name: sealand-cloudflared
    restart: unless-stopped
    command: tunnel --no-autoupdate run --token ${TUNNEL_TOKEN}
    environment:
      - TUNNEL_TOKEN=${TUNNEL_TOKEN}
    networks:
      - coolify  # Coolify'ın varsayılan ağı (Next.js container'ına erişim için)
```

3. Environment Variables'a `TUNNEL_TOKEN` değerini ekle

> **⚠️ Network Adı:** Coolify'ın kullandığı Docker network adını bulmak için sunucuda şu komutu çalıştır:
> ```bash
> docker network ls | grep -i coolify
> ```
> Genelde `coolify` veya `coolify_default` olur. Bunu compose'daki `networks` kısmına yaz.

**Seçenek B — Manuel Docker Run (Coolify dışında):**

```bash
# Sunucuda çalıştır
docker run -d \
  --name sealand-cloudflared \
  --restart unless-stopped \
  --network <coolify-network-name> \
  cloudflare/cloudflared:latest \
  tunnel --no-autoupdate run --token <TUNNEL_TOKEN>
```

### 2.6 — Tunnel Hostname URL'sini Doğru Container Adına Bağla
**📋 Manuel Görev**

Cloudflare Dashboard'daki hostname URL'si, Docker network içindeki container adını kullanmalı.

```bash
# Sunucuda Next.js container adını bul
docker ps --format '{{.Names}}' | grep -i sealand
```

Örneğin container adı `sealand-next-app-1` ise, Cloudflare Tunnel hostname URL'si:
```
http://sealand-next-app-1:3000
```

### 2.7 — Tunnel'ın Çalıştığını Doğrula
**📋 Manuel Görev**

1. Cloudflare Zero Trust Dashboard → **Tunnels** → `sealand-vps` → Status: **HEALTHY** olmalı
2. Tarayıcıda `https://sealandtrip.com` aç → Sitenin gelip gelmediğini kontrol et
3. Sunucuda: `docker logs sealand-cloudflared` → Hata var mı kontrol et

### 2.8 — Sunucu Portlarını Kapat
**📋 Manuel Görev**

Tunnel çalıştığı doğrulandıktan sonra sunucudaki gereksiz portları kapat:

```bash
# Sunucuda UFW ile port kapatma
sudo ufw default deny incoming
sudo ufw default allow outgoing

# SSH erişimini KORU (kilitlenmemek için!)
sudo ufw allow 22/tcp

# Coolify Dashboard erişimi (isteğe bağlı — bunu da Tunnel üzerinden yapabilirsin)
sudo ufw allow 8000/tcp

# 80 ve 443 artık GEREKMEZ — Tunnel her şeyi outbound yapar
# sudo ufw deny 80/tcp   # (zaten default deny)
# sudo ufw deny 443/tcp

sudo ufw enable
sudo ufw status
```

> **⚠️ DİKKAT:** SSH portunu (22) kapatma! Aksi halde sunucuya erişemezsin. SSH'ı da Tunnel üzerinden yapmak istersen bu adımı Cloudflare Access ile konfigüre etmen gerekir (ileri seviye — şimdilik 22'yi açık bırak).

### 2.9 — Coolify Dashboard'u Tunnel'a Taşı (İsteğe Bağlı)
**📋 Manuel Görev**

Coolify Dashboard'a da Tunnel üzerinden erişmek istersen:

1. Cloudflare Tunnel → **Public Hostnames** → **Add hostname**
   - Subdomain: `coolify`
   - Domain: `sealandtrip.com`
   - Type: `HTTP`
   - URL: `localhost:8000` (Coolify Docker host üzerinde çalışır)

2. **Cloudflare Access Policy** ekle (sadece sen erişebilsin):
   - Zero Trust → **Access** → **Applications** → **Add an application**
   - Type: **Self-hosted**
   - Domain: `coolify.sealandtrip.com`
   - Policy: E-posta ile one-time-pin (senin e-posta adresin)

Bu sayede `8000` portunu da kapatabilirsin:
```bash
sudo ufw deny 8000/tcp
```

---

## Faz 3 — Coolify + Tunnel Entegrasyonu

### 3.1 — Coolify Traefik Yapılandırması
**📋 Manuel Görev**

Tunnel aktif olduktan sonra Traefik'in rolü değişir:

**Seçenek A — Traefik'i devre dışı bırak (önerilen):**

Eğer Coolify'da tek bir uygulama çalıştırıyorsan ve Tunnel direkt Next.js container'a bağlanıyorsa, Traefik gereksizdir.

1. Coolify Dashboard → **Settings** → **Server** → Proxy Engine
2. Eğer Traefik disable seçeneği yoksa, bırak çalışsın — zarar vermez

**Seçenek B — Traefik'i internal routing için koru:**

Birden fazla uygulaman varsa Traefik internal routing için kalabilir. Tunnel → Traefik:80 → Container routing.

### 3.2 — NEXT_PUBLIC_BASE_URL Güncelle
**📋 Manuel Görev**

Coolify Dashboard → Application → Environment Variables:

```
NEXT_PUBLIC_BASE_URL=https://sealandtrip.com
```

Ardından **Redeploy** yap.

### 3.3 — DuckDNS'den Geçiş
**📋 Manuel Görev**

1. Yeni domain çalıştığından emin ol (`https://sealandtrip.com` erişilebilir)
2. DuckDNS kaydını sil veya bırak (zarar vermez)
3. Eski URL'den yeniye 301 redirect istersen: DuckDNS'i güncelleme — kullanıcılar yeni domain'e yönlenecekler

---

## Faz 4 — Cloudflare R2 Bucket Kurulumu

### 4.1 — R2 Planı ve Fiyatlandırma

| Özellik | Ücretsiz Katman (Free) |
|---------|------------------------|
| Depolama | 10 GB/ay |
| Class A ops (PUT, POST, LIST) | 1 milyon/ay |
| Class B ops (GET) | 10 milyon/ay |
| Egress (çıkış trafiği) | **Sınırsız** (AWS'den farkı bu!) |

> Turizm sitesi için başlangıçta fazlasıyla yeterli.

### 4.2 — R2 Bucket Oluştur
**📋 Manuel Görev**

1. Cloudflare Dashboard → **R2 Object Storage** → **Create bucket**
2. Bucket adı: `sealand-media`
3. Location: **European Union (EU)** seç (sunucu Frankfurt'ta, gecikme düşük olur)
4. Default storage class: **Standard**
5. **Create bucket**

### 4.3 — Public Access (Custom Domain) Ayarla
**📋 Manuel Görev**

R2 bucket'ına public erişim için custom domain bağla:

1. R2 → `sealand-media` bucket → **Settings** sekmesi
2. **Public access** bölümü → **Custom Domains** → **Connect Domain**
3. Domain: `media.sealandtrip.com`
4. **Continue** → Cloudflare otomatik olarak DNS CNAME kaydı ekler
5. Status: **Active** olmasını bekle

> Bu sayede dosyalarına `https://media.sealandtrip.com/sealand-odalar/kral-dairesi-video.mp4` gibi temiz URL'lerle erişilebilir.

### 4.4 — R2 API Token Oluştur
**📋 Manuel Görev**

1. Cloudflare Dashboard → **R2 Object Storage** → **Manage R2 API Tokens** (sağ sidebar)
2. **Create API token**
3. Token adı: `sealand-next-app`
4. Permissions: **Object Read & Write**
5. Specify bucket(s): **Apply to specific buckets only** → `sealand-media` seç
6. TTL: İstersen süresiz (No expiry)
7. Client IP filtering: İstersen sunucu IP'ni gir (ek güvenlik)
8. **Create API Token**

**Şu bilgileri kaydet:**
```
R2_ACCOUNT_ID=<Cloudflare Account ID — Dashboard üst bar'da görünür>
R2_ACCESS_KEY_ID=<Token oluşturma sonrası gösterilen Access Key ID>
R2_SECRET_ACCESS_KEY=<Token oluşturma sonrası gösterilen Secret Access Key>
R2_BUCKET_NAME=sealand-media
R2_PUBLIC_URL=https://media.sealandtrip.com
```

> **⚠️ Secret Access Key sadece bir kez gösterilir!** Hemen güvenli bir yere kaydet.

### 4.5 — R2 CORS Ayarları
**📋 Manuel Görev**

R2 → `sealand-media` bucket → **Settings** → **CORS Policy** → **Edit CORS Policy**

Aşağıdaki JSON'u gir:

```json
[
  {
    "AllowedOrigins": [
      "https://sealandtrip.com",
      "https://www.sealandtrip.com"
    ],
    "AllowedMethods": [
      "GET",
      "PUT",
      "DELETE",
      "HEAD"
    ],
    "AllowedHeaders": [
      "Content-Type",
      "Content-Length",
      "x-amz-content-sha256",
      "x-amz-date",
      "authorization"
    ],
    "MaxAgeSeconds": 3600
  }
]
```

> **NOT:** POST metodu eklenmedi çünkü dosya yükleme server-side (API Route) üzerinden yapılacak, browser'dan direkt R2'ye yükleme yapmıyoruz. `GET` public erişim için gerekli.

**Save**

---

## Faz 5 — Next.js R2 Upload API Geliştirme

### 5.1 — AWS S3 SDK Kurulumu
**🤖 Agent Tarafından Yapılabilir**

```bash
cd sealand-next
npm install @aws-sdk/client-s3
```

`@aws-sdk/client-s3` paketi Cloudflare R2 ile tam uyumludur (R2, S3 API uyumlu).

### 5.2 — R2 Client Kütüphanesi Oluştur
**🤖 Agent Tarafından Yapılabilir**

`src/lib/r2.ts` dosyası oluşturulacak:

```typescript
import { S3Client, PutObjectCommand, DeleteObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID!;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID!;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY!;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME!;
const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL!; // https://media.sealandtrip.com

export const r2Client = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

/**
 * R2'ye dosya yükle.
 * @param key — R2 object key (örn: "sealand-odalar/kral-dairesi-video.mp4")
 * @param body — Dosya buffer'ı
 * @param contentType — MIME type
 * @returns Public URL
 */
export async function uploadToR2(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<string> {
  await r2Client.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );

  return `${R2_PUBLIC_URL}/${key}`;
}

/**
 * R2'den dosya sil.
 * @param key — R2 object key
 */
export async function deleteFromR2(key: string): Promise<void> {
  await r2Client.send(
    new DeleteObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
    }),
  );
}

/**
 * R2'de dosyanın var olup olmadığını kontrol et.
 * @param key — R2 object key
 */
export async function existsInR2(key: string): Promise<boolean> {
  try {
    await r2Client.send(
      new HeadObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: key,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Public URL'den R2 key'i çıkar.
 * "https://media.sealandtrip.com/sealand-odalar/foto.webp" → "sealand-odalar/foto.webp"
 */
export function extractR2Key(publicUrl: string): string | null {
  if (!publicUrl.startsWith(R2_PUBLIC_URL)) return null;
  return publicUrl.slice(R2_PUBLIC_URL.length + 1); // +1 for the trailing "/"
}
```

### 5.3 — Upload API Route'u Güncelle
**🤖 Agent Tarafından Yapılabilir**

Mevcut `src/app/api/upload/route.ts` güncellenecek. Önemli değişiklikler:

1. **Dosya artık local filesystem yerine R2'ye yüklenecek**
2. **Admin custom key/path belirleyebilecek** (formData'da `customKey` alanı)
3. **Video desteği eklenecek** (mp4, webm, mov)
4. **Görseller hâlâ sharp ile optimize edilecek**, videolar olduğu gibi yüklenecek

Yeni upload route kodu:

```typescript
export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { requireAdminCapability, AuthError } from '@/lib/auth';
import {
  errorResponse,
  logApiTrace,
  startRequestTrace,
  successResponse,
  withTraceHeaders,
} from '@/lib/api-utils';
import { log } from '@/lib/logger';
import sharp from 'sharp';
import { uploadToR2, existsInR2 } from '@/lib/r2';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;   // 10 MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024;   // 100 MB

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const ALLOWED_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES];

// POST /api/upload — admin: upload file to R2
export async function POST(req: NextRequest) {
  const trace = startRequestTrace(req, '/api/upload');
  try {
    await requireAdminCapability('gallery:manage');

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const customKey = (formData.get('customKey') as string | null)?.trim();

    if (!file) {
      const response = errorResponse('No file provided', 400);
      logApiTrace(trace, { event: 'UPLOAD_ERROR', statusCode: 400, level: 'warn', details: 'No file' });
      return withTraceHeaders(response, trace);
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      const response = errorResponse(
        'Invalid file type. Allowed: JPEG, PNG, WebP, AVIF, GIF, MP4, WebM, MOV',
        400,
      );
      logApiTrace(trace, { event: 'UPLOAD_ERROR', statusCode: 400, level: 'warn', details: { fileType: file.type } });
      return withTraceHeaders(response, trace);
    }

    const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);
    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;

    if (file.size > maxSize) {
      const limit = isVideo ? '100MB' : '10MB';
      const response = errorResponse(`File too large. Maximum ${limit} allowed`, 400);
      logApiTrace(trace, { event: 'UPLOAD_ERROR', statusCode: 400, level: 'warn', details: { fileSize: file.size } });
      return withTraceHeaders(response, trace);
    }

    // Custom key validasyonu
    if (customKey) {
      // Path traversal koruması
      if (customKey.includes('..') || customKey.startsWith('/') || customKey.startsWith('\\')) {
        return withTraceHeaders(errorResponse('Invalid custom key', 400), trace);
      }
      // Sadece güvenli karakterlere izin ver
      if (!/^[a-zA-Z0-9\-_\/\.]+$/.test(customKey)) {
        return withTraceHeaders(
          errorResponse('Custom key can only contain letters, numbers, hyphens, underscores, slashes, and dots', 400),
          trace,
        );
      }
    }

    let buffer = Buffer.from(await file.arrayBuffer());
    let finalContentType = file.type;
    let width: number | undefined;
    let height: number | undefined;
    let fileSize = buffer.length;

    // Görselleri optimize et (videolar olduğu gibi yüklenecek)
    if (!isVideo) {
      try {
        const pipeline = sharp(buffer)
          .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82 });
        buffer = await pipeline.toBuffer();
        const meta = await sharp(buffer).metadata();
        width = meta.width;
        height = meta.height;
        fileSize = buffer.length;
        finalContentType = 'image/webp';
      } catch {
        return withTraceHeaders(errorResponse('Invalid or corrupt image file', 400), trace);
      }
    }

    // R2 key oluştur
    const ext = isVideo ? file.name.split('.').pop()?.toLowerCase() || 'mp4' : 'webp';
    let r2Key: string;

    if (customKey) {
      // Custom key'e uzantı ekle (yoksa)
      r2Key = customKey.includes('.') ? customKey : `${customKey}.${ext}`;
    } else {
      // Otomatik key: tarih bazlı klasörleme
      const now = new Date();
      const datePrefix = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
      const safeName = file.name
        .replace(/\.[^.]+$/, '')       // Uzantıyı kaldır
        .replace(/[^a-zA-Z0-9\-_]/g, '-') // Güvenli karakterler
        .replace(/-+/g, '-')          // Tekrar eden tireleri birleştir
        .toLowerCase()
        .slice(0, 80);                // Max uzunluk
      const timestamp = Date.now();
      r2Key = `${datePrefix}/${safeName}-${timestamp}.${ext}`;
    }

    // Aynı key'de dosya var mı kontrol et
    if (customKey && await existsInR2(r2Key)) {
      return withTraceHeaders(
        errorResponse(`A file already exists at "${r2Key}". Use a different key or delete the existing file first.`, 409),
        trace,
      );
    }

    // R2'ye yükle
    const publicUrl = await uploadToR2(r2Key, buffer, finalContentType);

    const response = successResponse(
      {
        url: publicUrl,
        key: r2Key,
        width,
        height,
        fileSize,
        mimeType: finalContentType,
        uploadSource: 'r2',
      },
      201,
    );
    logApiTrace(trace, {
      event: 'UPLOAD_R2_SUCCESS',
      statusCode: 201,
      details: { r2Key, publicUrl, originalName: file.name, width, height },
    });
    return withTraceHeaders(response, trace);
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      const response = errorResponse(err.message, err.status);
      logApiTrace(trace, { event: 'UPLOAD_ERROR', statusCode: err.status, level: 'warn', details: err.message });
      return withTraceHeaders(response, trace);
    }
    log('error', 'UPLOAD_R2_ERROR', { details: { error: String(err) } });
    logApiTrace(trace, { event: 'UPLOAD_ERROR', statusCode: 500, level: 'error', details: String(err) });
    return withTraceHeaders(errorResponse('Upload failed', 500), trace);
  }
}
```

### 5.4 — Gallery DELETE Route'u Güncelle (R2 Silme)
**🤖 Agent Tarafından Yapılabilir**

`src/app/api/gallery/[id]/route.ts` dosyasındaki `DELETE` handler'ında, hard delete yapılırken dosya local filesystem yerine R2'den silinecek:

```typescript
// Mevcut kod (DEĞİŞECEK):
if (existing.url.startsWith('/uploads/')) {
  const filePath = join(process.cwd(), 'public', existing.url);
  await unlink(filePath).catch(() => {});
}

// Yeni kod:
import { deleteFromR2, extractR2Key } from '@/lib/r2';

const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL || '';
if (existing.url.startsWith(R2_PUBLIC_URL)) {
  const key = extractR2Key(existing.url);
  if (key) {
    await deleteFromR2(key).catch((err) => {
      log('warn', 'R2_DELETE_FAILED', { details: { key, error: String(err) } });
    });
  }
} else if (existing.url.startsWith('/uploads/')) {
  // Legacy local dosyalar için geriye uyumluluk
  const filePath = join(process.cwd(), 'public', existing.url);
  await unlink(filePath).catch(() => {});
}
```

### 5.5 — Upload DELETE Route Güncelle
**🤖 Agent Tarafından Yapılabilir**

`src/app/api/upload/[filename]/route.ts` — Bu route artık R2 key tabanlı silme de desteklemeli. Mevcut local deletion logic'i yanında R2 desteği eklenmeli.

### 5.6 — Serve Upload Route (Geriye Uyumluluk)
**🤖 Agent Tarafından Yapılabilir**

`src/app/api/serve-upload/[...path]/route.ts` — Bu route mevcut local dosyaları servis eder. R2'ye geçtikten sonra artık yeni dosyalar R2 URL'leri ile erişileceğinden bu route'a ihtiyaç kalmaz. Ancak migration sırasında hâlâ local'da kalan eski dosyalar için bu route'u **KORUMALISIN**.

---

## Faz 6 — Admin Panel Gallery Güncelleme

### 6.1 — AdminUploadQueue Bileşenini Güncelle
**🤖 Agent Tarafından Yapılabilir**

`src/features/admin/shared/components/AdminUploadQueue.tsx` bileşeninde:

1. Upload formData'ya `customKey` alanı ekle
2. Admin'in dosya adı ve yol belirleyebileceği input alanları ekle
3. Yüklenen dosyanın R2 URL'sini gallery kaydına otomatik kaydet

Değişiklikler:

- Upload form'a `customKey` text input'u ekle (isteğe bağlı alan)
- Placeholder: `örn: turlar/dalyan-tekne/kapak-gorseli` 
- Key girilmezse otomatik oluşturulur
- Video dosyası seçildiğinde video preview göster

### 6.2 — GalleryPageClient Upload Alanı
**🤖 Agent Tarafından Yapılabilir**

`src/features/admin/gallery/components/GalleryPageClient.tsx` dosyasında:

1. Upload queue'nun R2 custom key özelliğini yansıt
2. Video dosyalarını da destekle (thumbnail placeholder ile)
3. `uploadSource: 'r2'` bilgisini gallery item badge'i olarak göster

### 6.3 — Video Preview Desteği
**🤖 Agent Tarafından Yapılabilir**

Gallery ve picker bileşenlerinde, URL'nin video uzantısı (.mp4, .webm, .mov) içerip içermediğini kontrol ederek `<video>` tag'i ile preview göster:

```typescript
function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov)$/i.test(url);
}

// Kullanım: Thumbnail alanında
{isVideoUrl(image.url) ? (
  <video src={image.url} className="..." muted playsInline preload="metadata" />
) : (
  <img src={image.url} alt={image.alt || ''} className="..." />
)}
```

---

## Faz 7 — Mevcut Görsellerin R2'ye Taşınması

### 7.1 — Migration Script Oluştur
**🤖 Agent Tarafından Yapılabilir**

`scripts/migrate-to-r2.ts` script'i oluşturulacak. Bu script:

1. `public/uploads/` ve `public/fotolar/` dizinlerindeki tüm dosyaları okur
2. Her dosyayı R2'ye yükler
3. Veritabanındaki tüm URL referanslarını günceller:
   - `GalleryImage.url`
   - `Tour.mainImage`, `Tour.images`, `Tour.sideImages`, `Tour.gallery`, `Tour.videoUrl`
   - `Media.url`
   - `Post.image`, `Post.ogImage`
   - `Destination.image`
   - `TourLocation.image`
   - `User.image`
   - `ReviewPhoto.url`
   - `SiteSetting` values (hero images vb.)
4. Eski `/uploads/xxx.webp` → `https://media.sealandtrip.com/uploads/xxx.webp` (aynı path yapısını koruyarak)
5. `public/fotolar/` → `https://media.sealandtrip.com/fotolar/` (aynı yapı)
6. Dry-run modu (varsayılan) ile önce ne yapacağını göster
7. `--execute` flag'i ile gerçekten çalıştır

```bash
# Önce dry-run
npx tsx scripts/migrate-to-r2.ts

# Sonra gerçek migration
npx tsx scripts/migrate-to-r2.ts --execute
```

### 7.2 — Migration'ı Çalıştır
**📋 Manuel Görev**

1. Sunucuya SSH ile bağlan
2. Script'i container içinde veya doğrudan sunucuda çalıştır
3. Dry-run çıktısını kontrol et
4. Sorun yoksa `--execute` ile çalıştır
5. Tarayıcıda birkaç sayfa açarak görsellerin R2'den geldiğini doğrula

### 7.3 — Eski Local Storage Temizliği
**📋 Manuel Görev**

Migration tamamlandıktan ve doğrulandıktan sonra:

1. `public/uploads/` içindeki dosyaları sil (DB'de artık R2 URL'leri var)
2. Docker volume'ü temizle
3. `next.config.ts`'deki `/uploads/:path*` rewrite kuralını kaldır (veya legacy fallback olarak bırak)

> **⚠️ Bu adımı acele etme.** Migration'dan sonra en az 1 hafta bekle ve her şeyin çalıştığından emin ol.

---

## Faz 8 — Güvenlik, CSP ve Final Ayarlar

### 8.1 — next.config.ts CSP Güncelleme
**🤖 Agent Tarafından Yapılabilir**

Content-Security-Policy header'ına R2 public domain'i ekle:

```typescript
// img-src satırına ekle:
"img-src 'self' data: blob: https://media.sealandtrip.com https://*.tile.openstreetmap.org ...",

// connect-src satırına ekle (upload için):
"connect-src 'self' https://media.sealandtrip.com ...",

// media-src ekle (video için):
"media-src 'self' https://media.sealandtrip.com",
```

### 8.2 — next.config.ts Images Domain
**🤖 Agent Tarafından Yapılabilir**

`remotePatterns`'a R2 domain'ini spesifik olarak ekle (wildcard yerine):

```typescript
images: {
  formats: ['image/avif', 'image/webp'],
  remotePatterns: [
    { protocol: 'https', hostname: 'media.sealandtrip.com' },
    { protocol: 'https', hostname: '**' }, // Mevcut wildcard (diğer external kaynaklar için)
  ],
},
```

### 8.3 — Ortam Değişkenlerini Coolify'a Ekle
**📋 Manuel Görev**

Coolify Dashboard → Application → Environment Variables:

```
R2_ACCOUNT_ID=<cloudflare-account-id>
R2_ACCESS_KEY_ID=<r2-token-access-key>
R2_SECRET_ACCESS_KEY=<r2-token-secret-key>
R2_BUCKET_NAME=sealand-media
R2_PUBLIC_URL=https://media.sealandtrip.com
```

Bu değişkenler **Build Time'da gerekmez**, sadece Runtime'da gerekir. Coolify'da "Available at Runtime" olarak işaretle.

### 8.4 — Dockerfile Güncelleme
**🤖 Agent Tarafından Yapılabilir**

Docker volume artık uploads için gerekmeyecek (R2 kullanıyoruz). Ancak geçiş döneminde bırakılabilir.

`Dockerfile`'da `VOLUME` satırını kaldırmak veya yoruma almak:
```dockerfile
# Artık gerekmez — R2 kullanıyoruz
# VOLUME ["/app/public/uploads"]
```

### 8.5 — docker-compose.yml Güncelleme
**🤖 Agent Tarafından Yapılabilir**

R2 environment variables ekle, uploads volume'ü geçiş sonrası kaldır:

```yaml
environment:
  # ... mevcut değişkenler ...
  - R2_ACCOUNT_ID=${R2_ACCOUNT_ID}
  - R2_ACCESS_KEY_ID=${R2_ACCESS_KEY_ID}
  - R2_SECRET_ACCESS_KEY=${R2_SECRET_ACCESS_KEY}
  - R2_BUCKET_NAME=${R2_BUCKET_NAME:-sealand-media}
  - R2_PUBLIC_URL=${R2_PUBLIC_URL}
```

### 8.6 — Cloudflare Cache Ayarları
**📋 Manuel Görev**

Cloudflare Dashboard → Caching → Configuration:

1. **Browser Cache TTL:** Respect Existing Headers (veya 1 month)
2. `media.sealandtrip.com` için **Cache Rule** ekle:
   - If hostname = `media.sealandtrip.com`
   - Then: Cache Everything, Edge TTL = 1 month, Browser TTL = 1 week
   - Bu sayede R2'den gelen medya dosyaları Cloudflare edge'de cache'lenir

### 8.7 — Cloudflare WAF / Security Ayarları
**📋 Manuel Görev**

1. Cloudflare Dashboard → **Security** → **WAF**
2. Managed Rules: **Cloudflare Managed Ruleset** → **Deploy**
3. Bot Fight Mode: **On** (ücretsiz planda mevcut)
4. Security Level: **Medium**

---

## Faz 9 — Test ve Go-Live Checklist

### 9.1 — Fonksiyonel Testler
**📋 Manuel Görev**

- [ ] `https://sealandtrip.com` erişilebilir
- [ ] `https://www.sealandtrip.com` → root domain'e yönleniyor
- [ ] HTTP → HTTPS redirect çalışıyor
- [ ] Admin paneli giriş yapılabiliyor
- [ ] Admin Gallery sayfası açılıyor, mevcut görseller görünüyor
- [ ] Admin'den yeni görsel yükleme çalışıyor (otomatik key)
- [ ] Admin'den custom key ile görsel yükleme çalışıyor
- [ ] Admin'den video yükleme çalışıyor
- [ ] Yüklenen dosya `https://media.sealandtrip.com/...` URL'si ile erişilebilir
- [ ] Gallery'den dosya silme (archive) çalışıyor
- [ ] Gallery'den hard delete → R2'den de siliniyor
- [ ] Tur sayfalarındaki görseller R2'den yükleniyor
- [ ] Homepage hero görselleri çalışıyor
- [ ] Blog post görselleri çalışıyor
- [ ] Varsa mevcut `/uploads/` veya `/fotolar/` URL'li eski görseller hâlâ erişilebilir

### 9.2 — Güvenlik Testleri
**📋 Manuel Görev**

- [ ] Sunucu IP'si artık dışarıdan erişilemez (port 80, 443 kapalı)
- [ ] `nmap <sunucu-ip>` → sadece 22 (ve isteğe bağlı 8000) açık
- [ ] Cloudflare'den `Cf-Connecting-Ip` header'ı geliyor
- [ ] R2 API token'ı sadece `sealand-media` bucket'a erişebiliyor
- [ ] Upload route'a auth olmadan erişim denendiğinde 401 dönüyor
- [ ] Custom key'de path traversal (`../`) denendiğinde 400 dönüyor
- [ ] CSP header'ı `media.sealandtrip.com`'u kapsıyor

### 9.3 — Performans Testleri
**📋 Manuel Görev**

- [ ] R2'deki görsellerin Cloudflare cache'ten geldiğini doğrula:
  ```bash
  curl -I https://media.sealandtrip.com/test-gorsel.webp | grep cf-cache-status
  # Beklenen: cf-cache-status: HIT
  ```
- [ ] Lighthouse Performance skoru kontrol et (medya dosyaları CDN'den geldiği için artmalı)
- [ ] İlk sayfa yükleme süresi (TTFB) kontrol et

---

## Ortam Değişkenleri Özet Tablosu

| Değişken | Nerede | Build/Runtime | Mevcut/Yeni |
|----------|--------|---------------|-------------|
| `NEXT_PUBLIC_BASE_URL` | Coolify | Build + Runtime | Güncelle → `https://sealandtrip.com` |
| `R2_ACCOUNT_ID` | Coolify | Runtime | **YENİ** |
| `R2_ACCESS_KEY_ID` | Coolify | Runtime | **YENİ** |
| `R2_SECRET_ACCESS_KEY` | Coolify | Runtime | **YENİ** |
| `R2_BUCKET_NAME` | Coolify | Runtime | **YENİ** |
| `R2_PUBLIC_URL` | Coolify | Runtime | **YENİ** |
| `TUNNEL_TOKEN` | cloudflared container | Runtime | **YENİ** |
| `DATABASE_URL` | Coolify | Build + Runtime | Değişmez |
| `JWT_SECRET` | Coolify | Build + Runtime | Değişmez |
| Diğer mevcut env vars | Coolify | Runtime | Değişmez |

---

## İş Akışı Özeti

```
┌─────────────── ADIM SIRASI ───────────────────────────────┐
│                                                            │
│  Faz 0  ──►  Yedek al, domain kararı ver                 │
│  Faz 1  ──►  Cloudflare hesap + DNS (Manuel)              │
│  Faz 2  ──►  Cloudflare Tunnel kur (Manuel)               │
│  Faz 3  ──►  Coolify entegrasyonu, port kapat (Manuel)    │
│  Faz 4  ──►  R2 bucket + token + CORS (Manuel)            │
│  Faz 5  ──►  Next.js R2 API kodu (Agent)                  │
│  Faz 6  ──►  Admin Gallery UI (Agent)                     │
│  Faz 7  ──►  Mevcut dosyaları migrate et (Agent + Manuel) │
│  Faz 8  ──►  CSP, cache, güvenlik ayarları (Agent+Manuel) │
│  Faz 9  ──►  Test ve go-live (Manuel)                     │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

> **Tahmini Manuel İş:** Faz 0-4 ve Faz 9 tamamen manuel (Cloudflare Dashboard + sunucu SSH işlemleri)
> **Agent Yapabilir:** Faz 5-8 kod değişiklikleri (r2.ts, upload route, gallery route, CSP, Docker configs, migration script)
