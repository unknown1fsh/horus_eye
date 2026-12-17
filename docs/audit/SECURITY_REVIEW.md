# Horus Eye — Güvenlik ve Gizlilik İncelemesi (Security & Privacy Review)

**Rol:** Security Engineer & DevSecOps · **Referans:** OWASP Top 10, OWASP API Security Top 10 · **Tarih:** 2026-12-16

> **Gizlilik notu:** Bu dosyada secret, token, exploit payload'ı veya kişisel veri yoktur. Secret içeren dosyalar (`.env`) yalnız adıyla anılır. Uyarı: `.env` dosyası çalışma ağacında canlı API anahtarı + DB şifresi taşır; **git'e hiç commit edilmemiştir** (doğrulandı).

---

## 1. Bulgu özeti

| Seviye | Adet |
|---|---:|
| Critical | 1 |
| High | 5 |
| Medium | 7 |
| Low / Info | 4 |

## 2. Bulgular

### 🔴 CRITICAL

**S-1 — Kimlik doğrulama ve yetkilendirme yok (OWASP A01/A07)**
Kanıt: `pom.xml`'de Spring Security bağımlılığı yok; `grep` `SecurityFilterChain|@PreAuthorize|@EnableWebSecurity` → 0 sonuç. Tüm uçlar anonim: `/api/v1/countries`, `/api/v1/finance`, `/api/v1/tech`, `/api/v1/stream` (SSE), `/api/v1/feeds/*` proxy.
Etki: İnternete açıldığında saldırgan (a) Equibles 100 istek/gün kotasını, OpenSky/NVD/CoinGecko kotalarını tüketebilir, (b) sınırsız SSE bağlantısı açabilir (DoS), (c) proxy üzerinden upstream yükü yaratabilir.
Öneri: M5 için Spring Security + API anahtarı/JWT; M0 için en az **IP bazlı hız sınırı** (Bucket4j / gateway) ve SSE bağlantı limiti (SEC-09). Admin uçları (Swagger) profil ile kapatılmalı (SEC-07).

### 🟠 HIGH

**S-2 — Güvenlik başlıkları yok (OWASP A05)**
Kanıt: `docker/nginx.conf` — CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` yok. Uygulama binlerce üçüncü taraf akış (hls, youtube embed, kamera) yüklüyor.
Öneri: CSP başlıkları; `media-src`/`frame-src` allowlist.

**S-3 — Standart CORS hatası: duplicate `Access-Control-Allow-Origin`**
Kanıt: `CorsConfig` `/**` için başlığı ekliyor; `FeedProxyController` her yanıtta elle aynı başlığı ekliyor (SEC-05). Tarayıcı çapraz istekte yanıtı reddeder.
Öneri: controller'daki elle başlık ekleme kaldırılmalı.

**S-4 — Secret sızma vektörü: `.dockerignore` yok**
Kanıt: `docker-compose.yml:29,58` `context: ..`; repo kökünde `.dockerignore` yok. Build context canlı `.env`'i + `.git/` + `node_modules/` + `target/` daemon'a gönderiyor. `COPY` `.env`'i image'a koymasa da remote/CI builder'da secret build cache'ine girer.
Öneri: repo köküne `.dockerignore` (`.env*`, `.git`, `**/node_modules`, `**/target`, `frontend/dist`).

**S-5 — Equibles API anahtarı ifşası (rotasyon gerekiyor)**
Kanıt: `docs/ISSUES.md` EQ-01 — anahtar sohbet geçmişinde düz metin bir kez bulundu. Dosya git'e commit edilmedi. **Anahtarın kendisi bu raporda yazılmaz.**
Öneri: Equibles panelinden anahtarı iptal/yenile, `.env`'e yaz; eski anahtarı geçersiz kıl.

**S-6 — Bağımlılık zafiyetleri (`npm audit`)**
Kanıt: ISSUES.md SEC-02 — 6 açık (4 yüksek, 2 orta); Angular sanitization bypass/XSS dahil.
Öneri: Angular'ı yamalı 20.x'e yükselt, CI'a `npm audit --omit=dev --audit-level=high` ekle, Dependabot etkinleştir (OPS-13).

### 🟡 MEDIUM

**S-7 — Doğrulanmamış `isoCode` dış API tetikliyor (SEC-04)**
`/countries/code/{herhangi}` her bilinmeyen değerde dış çağrı → kvota + 502. `^[A-Za-z]{2}$` validasyonu + negatif cache.

**S-8 — Upstream hata metni istemciye sızıyor (SEC-06)**
`"Ülkeler senkronize edilirken hata: " + e.getMessage()` — ayrıntı (301, stack detayı) ekrana. Genel mesaj + log.

**S-9 — SSE bağlantı sınırı yok; `subscribers` sayısı sızıyor (SEC-09)**
Unbounded `ConcurrentHashMap` emitters, 2sa timeout, auth yok. IP başına + toplam limit; sayıyı çıkar.

**S-10 — Swagger/OpenAPI üretimde açık (SEC-07)**
`springdoc.api-docs.path`, `swagger-ui` herkese açık. `prod` profiliyle kapat (`springdoc.api-docs.enabled=false`).

**S-11 — Kamera manifesti: 268 düz HTTP akış + `nip.io` ham IP + 13 `tos:unknown` (SEC-08)**
Mixed content + güvenilmeyen kaynak. HTTPS olmayanları ele, URL allowlist, CSP `media-src`.

**S-12 — Feed proxy SSRF/DoS yüzeyi (yeni)**
`FeedProxyController` istemci-girdiye dayalı URL mi alıyor kontrol edilmeli; `.block()` 20s servlet thread'inde + cache yok → amplifikasyon. Yalnız sabit upstream listesi ile çalış, `FeedCacheService` bağla.

**S-13 — `bypassSecurityTrustResourceUrl` allow-list'siz (yeni frontend)**
`camera-popup.component.ts:317-380` YouTube parse edilemezse orijinal URL'i `bypassSecurityTrustResourceUrl` ile iframe'e koyuyor. `new URL()` + allowlisted host zorunlu; sanitize.

### 🔵 LOW / INFO

**S-14 — Kullanıcı girdisi loglara ham + LIKE joker kaçırma yok (SEC-10)** — Bean Validation, log temizleme.
**S-15 — Soft-delete sızıntısı:** `findByIsoCode` silinmiş kayıtları döndürüyor (BE-13) → veri tutarsızlığı (gizlilik sınıflaması düşük).
**S-16 — TLS yok, `ALLOWED_ORIGIN` sabit, profil ayrımı yok (OPS-08).**
**S-17 — Container'lar root çalışıyor, 8080 host'a açık (OPS-03).**

## 3. OWASP Top 10 kontrol tablosu

| Kategori | Durum | Not |
|---|---|---|
| A01 Broken Access Control | 🔴 | Auth yok, IDOR sınıflaması N/A (kullanıcı verisi yok ama uçlar açık) |
| A02 Cryptographic Failures | 🟡 | TLS yok, secret `.env`'de (dosya izinleri OS'a bağlı) |
| A03 Injection | 🟢/🟡 | JPA parametreli sorgular iyi; LIKE wc escape yok; elle JSON üretimi riskli |
| A04 Insecure Design | 🟡 | Rate limit/kota yok, SSE limitsiz |
| A05 Security Misconfiguration | 🔴 | Başlık yok, Swagger açık, CORS duplicate |
| A06 Vulnerable Components | 🔴 | npm audit 6 açık; eski Spring Boot (OSS destek bitti) |
| A07 Auth Failures | 🔴 | Auth mekanizması yok |
| A08 Data Integrity Failures | 🟡 | Elle JSON, doğrulanmamış feed verisi |
| A09 Logging/Monitoring | 🔴 | Observability/audit log yok |
| A10 SSRF | 🟡 | Proxy upstream URL'leri sabit olmalı; doğrulanmalı |

## 4. KVKK / GDPR değerlendirmesi (hukuki danışmanlık değildir)

| Konu | Durum |
|---|---|
| Kişisel veri işleme | Kullanıcı hesabı yok → kimlik verisi yok |
| Çerez / consent | Yok |
| Üçüncü taraf istekleri | ⚠️ Google Fonts render-blocking (UX-16), harici kamera/stream — **veri minimizasyonu açısından self-host font + bol kaynak izni önerilir** |
| Hesap silme / veri export | N/A (hesap yok) — M5'te eklenmeli |
| Aydınlatma metni / gizlilik politikası | Yok — M5'te gerekli |
| Loglarda kişisel veri | IP logleniyorsa maskeleme/saklama süresi tanımlanmalı |
| Yurt dışına veri aktarımı | Dış API sağlayıcılarına istekler → M5'te değerlendirme gerekli |

**Uzman gerekli:** KVKK/GDPR resmi uyum denetimi; hukuki görüş alınmalı.

## 5. Öncelikli güvenlik aksiyonları

1. `.dockerignore` ekle (S-4) — 5 dakika
2. Equibles anahtarını rotate et (S-5)
3. CI'ı `master`'a bağla + `npm audit` kapısı (S-6)
4. nginx güvenlik başlıkları + CORS duplicate kaldır (S-2, S-3)
5. Hız sınırı + SSE limit (S-1 kısmi, S-9)
6. Spring Security + API anahtarı (M5 tam)
7. Swagger prod'da kapat (S-10)
