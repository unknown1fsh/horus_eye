# Horus Eye — Mevcut Durum Değerlendirmesi (Current State Assessment)

**Tarih:** 2026-12-16 · **Kaynak:** statik kod analizi (4 paralel derin inceleme) + `docs/ISSUES.md` (2026-11-09, 91 madde) + doğrulanmış çalıştırma izleri

---

## 1. Ürün kimlik kartı

| Alan | Değer |
|---|---|
| Ürün adı | Horus Eye |
| Kategori | Global situational awareness / geopolitical intelligence dashboard |
| Çözdüğü problem | Dağınık açık veri kaynaklarını (deprem, uçuş, fırtına, yangın, AIS/ISS, GDELT, finans/makro) tek 3D küre ve 4 panoda birleştirmek |
| Hedef kitle | Analistler, OSINT meraklıları, trader'lar, teknoloji/güvenlik profesyonelleri |
| Hedef sektör | Finans, güvenlik/istihbarat, medya/araştırma (potansiyel) |
| Model | Şu an B2C ücretsiz / self-hosted; ticari model tanımsız |
| SaaS mi? | Hayır — tek kullanıcı/kurulum modeli; multi-tenant yok |
| Roller | Yok (tek kullanıcı, auth yok) |
| Temel senaryo | Pano aç → kürede katman aç → sinyal/ülke incele → finans/emtia/tech panelini izle |
| Teknoloji | Angular 20 (standalone + signals), Spring Boot 3.4.4, Java 17 (pom) / 21 (Docker+CI), PostgreSQL 16, Redis 7 (opsiyonel), Flyway, Docker Compose, nginx, Three.js, hls.js |
| Mimari | Modüler monolit — Spring katmanlı + Angular feature-based SPA |
| Veri modeli | 2 tablo (`continent`, `country`), `feed_event` (yazılmıyor), soft-delete kolonu; bellek içi + Redis feed cache |
| Gelir modeli | Yok |
| Geliştirme olgunluğu | Fonksiyonel prototip / erken alpha |
| Production readiness | **NOT READY** |

---

## 2. Özellik envanteri ve durum sınıflandırması

| Özellik | Durum | Kanıt |
|---|---|---|
| 3D dünya küresi (Three.js) + tema | 🟢 COMPLETED but perf debt | `globe-viewer.component.ts` (2.227 satır) |
| 7 harita katmanı (deprem, uçak, fırtına, yangın, ISS, GDELT, hava kalitesi) | 🟡 PARTIALLY IMPLEMENTED | Veriler akıyor; bazı katmanlar rebuild/leak borçlu |
| Kamera webcam katmanı (2.401 kayıt) | 🟡 PARTIALLY İMPLEMENTED | Manifest yükleniyor; 268 düz http, hitbox maliyeti yüksek |
| Ülke/şehir arama + ülke bilgi paneli | 🟢 COMPLETED (UX borçlu) | `world-page.component.ts`, `country.service.ts` |
| Finance panosu (forex, kripto, hisse, getiri eğrisi, makro, FED, çevirici) | 🟡 PARTIALLY IMPLEMENTED | Equibles + CoinGecko canlı; forex günlük, makro statik, çevirici tek yönlü |
| Commodity panosu | 🔴 BROKEN (veri) | Tamamı statik, göreli zaman yanlış (DATA-05) |
| Tech panosu (CVE, bulut durumu, "siber saldırılar") | 🔴 PARTIALLY / BROKEN | CVE canlı ama sıralama yanlış; saldırılar `new Random()` ile sahte (DATA-03) |
| Realtime SSE akışı | 🔴 PARTIALLY — ölü | Yalnızca heartbeat; `publish()` çağrılmıyor; World sayfasına bağlı (UX-02) |
| Çoklu dashboard shell (World/Finance/Commodity/Tech) | 🟢 COMPLETED | `core/dashboard/*` |
| i18n TR/EN | 🟡 PARTIALLY | Sözlük var; panel/feed etiketleri hardcoded TR; `lang="tr"` sabit |
| Tema (dark/light) | 🟡 PARTIALLY | Yalnız World'de; finans sayfalarında sabit renkler |
| Ülke verisi senkronizasyonu | 🔴 BROKEN | REST Countries v3.1 deprecated → boş DB'de 502 (DATA-01) |
| Equibles entegrasyonu (hisse/VIX/FRED/getiri) | 🟢 COMPLETED (iyi test) | `EquiblesMarketServiceImpl`, 6 test / 23 assertion |
| Feed proxy + Redis cache | 🔴 PARTIALLY | `FeedCacheService` çağrılmıyor; proxy hataları 200 dönüyor |
| Kimlik doğrulama / yetkilendirme | 🔴 MISSING | Spring Security bağımlılığı bile yok |
| Kullanıcı hesabı / abonelik / ödeme | 🔴 MISSING | — |
| Export (CSV/PDF) | 🔴 MISSING | — |
| Alert / bildirim | 🔴 MISSING | — |
| Mobil uygulama | 🔴 MISSING (web responsive kısmi) | — |
| Desktop (Tauri) | ⚪ PLANNED | `ROADMAP_WORLDMONITOR_PARITY.md` Faz 11 |
| AI analyst / MCP | 📋 PLANNED | Roadmap Faz 10 |
| Test kapsamı | 🔴 Yetersiz | backend 14 `@Test` (3'ü smoke), frontend 2 test |
| CI/CD | 🔴 BROKEN | Workflow'lar `main` izliyor, dal `master` (OPS-01) |
| Docker/Compose | 🟡 PARTIALLY | Healthcheck var; root container, dev portu yok, env iletimi eksik |
| Gözlemlenebilirlik | 🔴 MISSING | Prometheus/metric/trace yok; actuator sadece health/info |

**Lejant:** 🟢 tamam & doğrulanmış · 🟡 kısmi / doğrulanmamış · 🔴 kırık / eksik · 📋 planlı · ⚪ ertelenmiş

---

## 3. Doğrulanmış bulguların toplamı

| Kaynak | Bulgu |
|---|---|
| `docs/ISSUES.md` (2026-11-09) | 91 madde (2 P0, 28 P1, 51 P2, 10 P3) |
| Bu denetim — backend (yeni) | 20 bulgu (7 important, 8 moderate, 5 nit) |
| Bu denetim — frontend (yeni) | 32 bulgu (5 critical, 15 important, 10 moderate, 2 nit) |
| Bu denetim — infra/test (yeni) | 23 bulgu + ISSUES.md çapraz eşlemesi |
| Diff code-review (Equibles) | 10 bulgu |
| **Birleşik (dedup sonrası)** | **~110 benzersiz sorun** |

## 4. Envanter — kod ve test sayıları

| Ölçüm | Değer |
|---|---|
| Backend Java dosyası | 42 (main) + 3 test |
| Frontend TS dosyası | ~90 (component + service + model) |
| `@Test` (backend) | 14 (11 gerçek assertion, 3 println smoke) |
| Frontend spec | 2 |
| Integration / Testcontainers / E2E | 0 |
| Flyway migration | 2 (`V1__init.sql`, `V2__add_feed_events.sql`) |
| Docker servis | 4 (backend, frontend, postgres, redis) |
| GitHub Actions workflow | 3 (hepsi kırık — branch uyumsuz) |
| Public asset boyutu | ~15 MB (countries-10m 12.5 MB, cities 1.3 MB, cameras 1.3 MB) |

## 5. En büyük 10 risk

1. Üretimde anonim erişimle dış API kotası tüketimi + SSE DoS (SEC-01, SEC-09).
2. Küre render/teardown sızıntısı → uzun oturumda WebGL context loss (FE-01, FE-02).
3. Boş DB'de ülke verisi hiç gelmiyor → ilk kurulum tamamen kırık (DATA-01).
4. CI hiç çalışmadığı için tüm kalite kapıları sahte (OPS-01).
5. Sahte/simüle veri (siber saldırılar, emtia, Polymarket) canlı veriyle aynı yüzeyde (DATA-03/05/06).
6. `.dockerignore` yok → secret'lar build context'ine sızıyor.
7. Veri güveni sinyali yok (`asOf`/`stale`), kesintide "LIVE" yanmaya devam ediyor (DATA-07).
8. Blocking dış çağrılar transaction ve istek thread'inde → Hikari/Tomcat tükenmesi (BE-04/06).
9. İki kopya kent verisi + O(n·m) arama → düşük donanımda jank.
10. Ticari altyapı yok (auth/plan/ödeme) → gelir üretilemez.

## 6. Karar noktaları (üst yönetime)

| Karar | Seçenek A | Seçenek B | Öneri |
|---|---|---|---|
| Hedef pazar | Global genel amaçlı dashboard | TR odaklı niş (finans + jeopolitik) | **B** — World Monitor ile genişlikte yarışılamaz |
| Dağıtım | SaaS only | Self-host OSS çekirdek + hosted Pro | **B** — tek dev için en düşük maliyet / en yüksek erişim |
| Veri kaynağı | Daha fazla feed ekle | Az feed, yüksek güven (asOf/stale, simülasyon ayrımı) | **B** — güven olmadan genişlik değersiz |
| Backend kararı | Mikroservis/eşzamanlılık | Modüler monolit kal, scheduler + cache iyileştir | **B** — KISS |
| Öncelik | Yeni özellik | 9 P0 blocker + test altyapısı | **B** |
