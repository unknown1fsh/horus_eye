# Horus Eye — Mimari İnceleme (Architecture Review)

**Rol:** Principal Software Architect · **Tarih:** 2026-12-16

---

## 1. Mevcut mimari

```
[Angular 20 SPA]  ──HTTP/SSE──▶  [Spring Boot 3.4 Modüler Monolit]  ──WebClient──▶  Dış API'ler
  features/*                         controller → service → repo          (Equibles, FRED, OpenSky, USGS,
  core/dashboard (shell)             ├ International                          CoinGecko, NVD, GDELT, ...)
  shared/services (feed'ler)         ├ LiveMarket/LiveSecurity (cache)
  shared/components (küre)           └ FeedProxyController + FeedCacheService(Redis)
                                            │
                                     [PostgreSQL 16] + [Redis 7 (opsiyonel)]
```

**Değerlendirme:**
- **Seçilen yaklaşım (modüler monolit + SPA) doğru.** Bu ölçek ve tek geliştirici için KISS uygun. Mikroservis/Kafka/K8s önerilmez.
- Katmanlama backend'de tutarlı: controller ince (çoğunlukla), servis interface+impl, repository Spring Data.
- Frontend feature-based + standalone + signals modern.

## 2. Mimari bulgular

| # | Bulgu | Kanıt | Risk |
|---|---|---|---|
| A1 | **Fat controller — iş verisi controller'da.** `EnterpriseDashboardController` yüzlerce satır sabit veri + `new Random()` üretimi + `Map<String,Object>` | `EnterpriseDashboardController.java:60-184` | Orta |
| A2 | **Katman tutarsızlığı.** LiveMarket/LiveSecurity interface'siz; `new ObjectMapper()`; proxy kendi `WebClient`'ini kuruyor | `LiveMarketService.java`, `FeedProxyController.java:41-56` | Orta |
| A3 | **Blocking dış çağrılar servis transaction'ı içinde** (senkron WebClient `.block`) | `ExternalApiServiceImpl:49,128`, `CountryServiceImpl:73` | Yüksek |
| A4 | **God component:** `globe-viewer.component.ts` 2.227 satır, 30+ input, 9 katman + raycast + animasyon tek sınıfta | `globe-viewer.component.ts` | Yüksek (bakım) |
| A5 | **Kopya feed servisleri:** 6 servis neredeyse birebir aynı (~60 satır × 6) | `*-feed.service.ts` | Orta |
| A6 | **Anemik domain:** DTO record'ları var ama domain modeli/entity davranışı yok; iş kuralları serviste dağınık | `entity/Country.java`, servisler | Düşük-Orta |
| A7 | **Ölü altyapı:** `feed_event` tablosu yazılmıyor, `publish()` çağrılmıyor, `FeedCacheService.probe()` çağrılmıyor | BE-09 | Orta |
| A8 | **Modül sınırı:** dashboard shell (`core/dashboard`) ile feature'lar arası bağımlılık gevşek ama RecentlyStreamService World sayfasına ait | `world-page.component.ts:316` | Orta |
| A9 | **Hata kontratı tutarsız:** REST Countries 502 atar; LiveMarket/Equibles hata yutar → 200 boş | backend review #10 | Orta |
| A10 | **Altyapı ölü/yarım:** Redis opsiyonel ama health check kapalı; observability yok | `application.properties` | Orta |

## 3. Clean Architecture / DDD kontrolü

| İlke | Durum |
|---|---|
| Dependency Inversion | 🟡 servis interface'leri var ama dış istemcilerde yok |
| Bounded contexts | 🔴 yok — her şey `com.scinar.horuseye` altında; domain modülleri ayrı paketlenmemiş |
| Domain modeli | 🔴 anemik; `Country`/`Continent` getter/setter |
| Repository abstraction | 🟢 Spring Data |
| Use-case katmanı | 🔴 yok (servisler doğrudan controller'dan çağrılıyor) |
| Event-driven | 🔴 yarım: SSE yayıncısı boş |
| Config yönetimi | 🟡 merkezi `application.properties` iyi; profil ayrımı yok (dev/prod) |
| Observability | 🔴 yok |
| Testability | 🔴 entegrasyon testi yok, küre test edilemez |

## 4. Teknoloji kararları değerlendirmesi

| Teknoloji | Karar | Gerekçe |
|---|---|---|
| Angular 20 + signals | **DOĞRU** | Modern, ekosistemle uyumlu |
| Spring Boot 3.4.4 | **DOĞRU ama** Spring Boot 3.4'ün OSS desteği dolmuş (OPS-07) — 3.5.x'e çık | — |
| Java 17 (pom) vs 21 (Docker/CI) | **TUTARSIZ** — 21'e sabitle | OPS-06 |
| PostgreSQL 16 + Flyway | **DOĞRU** | DDL `validate` + migration |
| Redis | **KULLANILMIYOR** — FeedCacheService ölü. Ya bağla ya kaldır | YAGNI |
| Three.js | **DOĞRU** | 3D küre için |
| hls.js | **DOĞRU** | Kamera akışı |
| WebFlux (WebClient) + Spring MVC (Tomcat) | **KARIŞIK** — WebClient MVC'de blocking çağrılıyor; iki stack birlikte; `spring-boot-starter-webflux` yalnız WebClient için. Alternatif: Spring 6.1 `RestClient` (senkron, bağımlılık hafif) | Karmaşıklık |
| Tauri (plan) | **MAKUL** — Electron'dan hafif | Roadmap |
| Docker Compose | **DOĞRU** — K8s gereksiz | — |

## 5. Önerilen hedef mimari (mutasyon değil, sadeleştirme)

1. **Backend:** Controller → `application service` (mevcut servisler) → `repository`; dış API'ler için **tek `OutboundClient` abstraction** (timeout, retry, metric, `asOf`/stale üstü ortak).
2. **Scheduler-first veri:** Feed'ler `@Scheduled` arka planda güncellenir; HTTP yalnızca cache'ten okur. (BE-05/06 çözümü)
3. **Tek flyweight/cache katmanı:** Equibles kalıbındaki `ReentrantLock` single-flight tüm feed servislerine.
4. **Feed `asOf`/`stale` sözleşmesi:** Tüm yanıtlara `{data, source, fetchedAt, stale}` — UI bunlardan rozet üretir.
5. **Frontend:** `globe-viewer`'ı `SceneBootstrap`, `LayerRenderer< T >` (earthquakes/aircraft/...), `PickingService`, `LabelService` bileşenlerine ayır; `PollingFeed<T>` base sınıfı; tüm bileşenler OnPush + tek clock servisi.
6. **Mimari karar kaydı (ADR):** yeni kütüphane/teknoloji kararları `docs/adr/` altında.

## 6. Mimari riskler

| Risk | Olasılık | Etki |
|---|---|---|
| Küre tek sınıfının büyümesi → her değişiklik unrelated katmanı bozar | Yüksek | Yüksek |
| Blocking çağrılar + Hikari tükenmesi altında 500 fırtınası | Orta | Yüksek |
| Feed hata kontratı tutarsızlığı → UI yanlış "LIVE" | Yüksek | Orta |
| Redis/SSE ölü kod → yanlış güven → gereksiz karmaşıklık | Orta | Orta |

## 7. Sonuç

Mimari **sağlam bir monolit**, ancak **bakım maliyeti kürenin god component'inde ve dağınık feed servislerinde birikmiş**. Mikroservise gitmek çözüm değil; **katman sınırlarını netleştirmek + scheduler/cache desenini birleştirmek + observability eklemek** yeterli. Mimari borç puanı: **8/15**.
