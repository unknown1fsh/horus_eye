# Horus Eye — Performans ve Ölçeklenebilirlik İncelemesi (Performance Review)

**Rol:** Performance & Scalability Specialist · **Tarih:** 2026-12-16 · **Not:** Sayısal kapasite iddiaları ölçülmemiştir; tahminler açıkça işaretlidir.

---

## 1. Ölçülen / doğrulanmış veriler

| Ölçüm | Değer | Kaynak |
|---|---|---|
| `countries-10m.geojson` | 12.5 MB | ISSUES.md FE-11 |
| `cities.json` | 1.3 MB, 7.148 kayıt | ISSUES.md, frontend review |
| `cameras.json` | 1.3 MB, 2.401 kayıt | ISSUES.md |
| Frontend build | Başarılı, 3 stil bütçesi uyarısı | ISSUES.md |
| Backend test | 14 test, 0 hata | ISSUES.md |
| Equibles yenileme | 4 istek / yenileme, 6sa cache → ~16 istek/gün (100/gün kota) | ISSUES.md EQ |
| GDELT v1 yanıtı | 2 satır için 14.9 sn (20 sn timeout) | DATA-12 |
| Açık (audit) npm | 6 | SEC-02 |

**Ölçülmemiş (belirtilir):** yük testi, p95 latency, bellek profili, GC duraklamaları, küre FPS sayıları.

## 2. Frontend performans bulguları

| # | Bulgu | Etki | Şiddet |
|---|---|---|---|
| P1 | **Her frame'de 7.148 şehir taranıp yeniden sıralanıyor** (`updateCitiesVisibility`, `animate()` → her kare) | Ana thread %100, jank, dashboard donması | 🔴 Critical |
| P2 | **Her OrbitControls `change` event'inde tüm marker geometry dispose+yeniden allocate** (autoRotate açık → sürekli) | GC/GPU buffer churn | 🔴 Critical |
| P3 | **Kamera katmanı kapalıyken ~4.800 mesh kuruluyor** + opacity slider tüm katmanı rebuild ediyor | Başlangıç yavaş, slider input rebuild | 🟠 |
| P4 | **12.5 MB 10m LOD ana thread'de senkron parse + earcut** (zoom eşiğinde saniyelerce freeze) | İlk zoom donması | 🟠 |
| P5 | **City label CanvasTexture sızıntısı** (`SpriteMaterial.dispose()` map bırakmaz) | GPU bellek monotonic büyüme | 🟠 |
| P6 | **`cities.json` 2× yükleniyor** (world page + globe) + 2 kopya bellek | 2.6 MB download, çift bellek | 🟠 |
| P7 | **Search O(cities × countries)** nested find | Yazarken jank | 🟡 |
| P8 | **OnPush yok + 4 ayrı 1sn timer + `pure:false` t-pipe** → boştayken bile CD | Boşta CPU/batarya | 🟠 |
| P9 | **`preserveDrawingBuffer: true` + `setPixelRatio(2)`** (kullanan yok) | GPU maliyeti | 🟡 |
| P10 | **Her poll'da item başına 2 sphere + 2 material allocate** (uçak 1.500 → 3.000 obje/30sn) | Allocation spike | 🟡 |
| P11 | **Zone içi requestAnimationFrame** (FE-01) | Tüm uygulama CD her kare | 🟠 |
| P12 | **Sayfa görünmezken polling sürüyor** (FE-07) | Kota/pil | 🟡 |
| P13 | **Küre destroy'da listener/sahne dispose yok** (FE-02) | Uzun oturumda WebGL context loss | 🟠 |
| P14 | **nginx gzip/brotli yok** | İlk yükleme boyutu | 🟡 |

**En yüksek etki (yapısal):** P1+P11 (zone dışı döngü + frame başına işi kaldır) + P2 (unit geometry + scale) + P13 (dispose). Bu dördü tek bir "globe overhaul" işi.

## 3. Backend performans bulguları

| # | Bulgu | Etki | Şiddet |
|---|---|---|---|
| B1 | **Soğuk cache'de finance isteği 4 sıralı dış çağrı (60s'ye kadar) Tomcat thread'ini bloklar** | Thread tükenmesi, cold start | 🟠 |
| B2 | **/tech en kötü 60s** (NVD 2×20 + status 2×10) | Thread bloklama | 🟠 |
| B3 | **`@Transactional` içinde 30s timeout'lu blocking HTTP** | Hikari pool tükenmesi | 🔴 |
| B4 | **Cache stampede:** LiveMarket/LiveSecurity'de lock yok → TTL bitiminde her istek dışarı | Upstream 429, yük | 🟠 |
| B5 | **Proxy her istekte `.block()` + sunucu cache yok** | Amplifikasyon | 🟠 |
| B6 | **SSE heartbeat tek thread'de blocking send** | Yavaş client herkesi kilitler | 🟠 |
| B7 | **Senkronizasyonda N+1 `findByIsoCode` + her listede `COUNT(*)`** | DB gereksiz yük | 🟡 |
| B8 | **Redis cache kullanılmıyor** (kullanılsa feed yükü azalır) | Upstream kotası | 🟡 |
| B9 | **Case-insensitive wildcard LIKE** | Tam tarama | 🟡 |

## 4. Ölçek senaryoları (tahmini, ölçülmemiştir)

| Eşzamanlı kullanıcı | Altyapı (tahmin) | Darboğaz | Ölçülmesi gereken |
|---:|---|---|---|
| 10 | 1 backend (1 GB) + 1 Postgres + 1 Redis (mevcut compose) | Küre istemci GPU | FPS, bellek |
| 100 | + 2 backend replikası, Redis cache aktif | Dış API kotaları (Equibles 100/gün, OpenSky) | Upstream 429, p95 latency |
| 1.000 | LB + 4 backend + managed Postgres + Redis + CDN | Feed proxy/cache, SSE bağlantı sayısı, Hikari | Kapasite testi, kuyruklama |
| 10.000 | Yatay ölçek, CDN, feed'lerin ayrı servise ayrılması, kota yönetimi | Dış kaynak kota/ToS, DB yazma | Yük testi, maliyet |
| 100.000 | Ürün büyük olasılıkla enterprise/API modeline döner | Tüm katmanlar | — |

**Yorum:** Bugünkü mimari **10–100 kullanıcıya** makul. 1.000+ için önce **scheduler'lı veri + Redis cache + SSE limitsizliğin kaldırılması** gerekir. Mikroservis bu aşamada gereksiz; tek süreç + arka plan yenileme yeterli (doğrulanması gereken: load test).

## 5. Maliyet tahmini (kaba)

| Bileşen | 10 kullanıcı | 100 kullanıcı |
|---|---|---|
| VPS (2-4 vCPU, 4-8 GB) | $5–20/ay | $20–50/ay |
| Postgres (managed/self) | $0–15 | $15–40 |
| Redis | $0–5 | $5–15 |
| Domain/TLS | $1–2 | $1–2 |
| **Toplam (tahmini)** | **~$6–42/ay** | **~$41–107/ay** |

(Gerçek sağlayıcı fiyatları `INFRASTRUCTURE_COST_ANALYSIS.md` içinde.)
