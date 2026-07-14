# 🗺️ Horus Eye → WorldMonitor Parity Roadmap

> **Hedef:** [worldmonitor.app](https://www.worldmonitor.app/) seviyesinde, 4 dashboard (World / Tech / Finance / Commodity), 50+ harita katmanı, 65+ veri kaynağı, çoklu dil, AI analyst ve cross-platform desktop kapsayan tam-yığın bir global situational awareness platformu.
>
> **Mevcut durum:** Tek dashboard (3D globe), 7 katman, 2 dil. Mimari sağlam (Angular 20 standalone + signals, Spring Boot 3.4, plugin'lenebilir feed servisleri).
>
> **Strateji:** Faz faz, her faz kendi içinde shippable. Her faz sonunda kullanılabilir bir artış var — kaplumbağa-tavşan değil, kartopu.

---

## 📊 İçindekiler

- [0. Gap Analizi & Stratejik Kararlar](#0-gap-analizi--stratejik-kararlar)
- [1. Mevcut Mimari Özeti](#1-mevcut-mimari-özeti)
- [2. Hedef Mimari (Multi-Dashboard)](#2-hedef-mimari-multi-dashboard)
- [Faz 1 — Mimari Refactor: Multi-Dashboard Shell](#faz-1--mimari-refactor-multi-dashboard-shell)
- [Faz 2 — Plugin-Based Feed System](#faz-2--plugin-based-feed-system)
- [Faz 3 — World Monitor Genişletme (10 yeni feed)](#faz-3--world-monitor-genişletme-10-yeni-feed)
- [Faz 4 — Finance Monitor](#faz-4--finance-monitor)
- [Faz 5 — Commodity Monitor](#faz-5--commodity-monitor)
- [Faz 6 — Tech Monitor](#faz-6--tech-monitor)
- [Faz 7 — News Aggregator (500+ RSS)](#faz-7--news-aggregator-500-rss)
- [Faz 8 — Harita Katmanları Genişletme (50+)](#faz-8--harita-katmanları-genişletme-50)
- [Faz 9 — i18n Genişletme (20+ dil)](#faz-9--i18n-genişletme-20-dil)
- [Faz 10 — AI Analyst (Pro Tier)](#faz-10--ai-analyst-pro-tier)
- [Faz 11 — Cross-Platform Desktop](#faz-11--cross-platform-desktop)
- [Faz 12 — Production Hardening](#faz-12--production-hardening)
- [Maliyet & API Key Envanteri](#maliyet--api-key-envanteri)
- [Risk & Mitigasyon Tablosu](#risk--mitigasyon-tablosu)

---

## 0. Gap Analizi & Stratejik Kararlar

### 0.1 Ölçek karşılaştırması

| Boyut                     | Horus Eye (şu an)               | WorldMonitor (hedef)                | Çarpan |
|---------------------------|----------------------------------|-------------------------------------|--------|
| Dashboard sayısı          | 1 (Globe)                        | 4 (World/Finance/Commodity/Tech)    | 4×     |
| Aktif veri feed'i         | 7                                | 65+                                 | ~9×    |
| Harita katmanı seçeneği   | 7                                | 50+                                 | ~7×    |
| Dil                       | 2 (TR, EN)                       | 20+                                 | 10×    |
| Render hedefi             | Web (Angular SPA)                | Web + Win + macOS + Linux           | 4×     |
| Veri güncelleme modu      | Polling + SSE                    | Polling + SSE + WebSocket + Cron    | —      |
| AI özelliği               | yok                              | LLM brief + MCP server              | —      |
| Auth/Subscription         | yok                              | Free + Pro tier                     | —      |
| Persistence               | localStorage (UI tercihleri)     | Time-series DB (chart geçmişi)      | —      |

### 0.2 Stratejik kararlar (peşinen al)

1. **Tek SPA, multi-dashboard.** Her dashboard ayrı route; 5. dashboard'a kadar tek `dist/`.
2. **Plugin-tabanlı feed mimarisi.** Yeni feed ekleme maliyeti **şu an** ~250 LOC (model + service + popup + layer reg) → **hedef** ~80 LOC (config + adapter), feed'in 90%'ı runtime-konfigürasyondan.
3. **Globe = sadece bir view tipi**. Finance dashboard'ı 3D küre değil; chart-yoğun grid. `DashboardLayout` soyutla.
4. **Premium tier baştan opt-in**. AI analyst + uzun-vadeli chart history Pro'da; free tier rate-limited.
5. **Backend = orchestration + cache + auth proxy**. Browser direkt vurmadığı her feed Spring Boot'tan geçer. Cache TTL'ler feed-bazlı (deprem 1dk, makro 1saat).
6. **PostgreSQL + Timescale extension** zaman-serisi için. Chart geçmişi PostGIS değil Timescale.
7. **i18n yeni boyut:** `dictionary.ts` (TS hardcoded) → JSON locale dosyaları, runtime fetch, code-split.
8. **Desktop = Tauri**, Electron değil. Bundle ~10MB, RAM ~80MB. Rust backend; Angular WebView'a yüklenir.

### 0.3 Bu roadmap'in kapsam dışı bıraktıkları

- Mobile native app (iOS/Android) — PWA yeterli (Faz 12'de PWA eklenecek).
- Happy Monitor dashboard'ı (kullanıcı talebi: 4 dashboard).
- Self-hosted MCP marketplace — sadece Anthropic MCP spec uygunluğu, kayıt third-party'ye.
- Sosyal özellikler (paylaşım, yorum) — sadece "snapshot URL export" kapsamda.

---

## 1. Mevcut Mimari Özeti

### 1.1 Frontend (Angular 20 standalone + signals)

```
frontend/src/app/
├── app.component.ts                   ← sadece <router-outlet />
├── app.routes.ts                      ← TEK route: '' → GlobePageComponent
├── app.config.ts                      ← provideRouter + provideHttpClient
├── features/
│   └── globe/
│       └── globe-page.component.ts    ← TÜM sayfa: globe + panels + dock + popups (484 LOC)
└── shared/
    ├── components/  (24 component)
    │   ├── globe-viewer/              ← Three.js sahne, 7 katman overlay
    │   ├── layer-panel/               ← Sol katman kontrolü
    │   ├── search-bar/, theme-switcher/, locale-switcher/, stream-status/
    │   ├── disclaimer-modal/, country-info-panel/
    │   └── feed-popups/               ← her feed'in detail popup'ı
    ├── services/   (14 service, hepsi @Injectable providedIn:'root')
    │   ├── earthquake-feed.service.ts  ← prototip pattern: signals + auto-refresh
    │   ├── wildfire-feed, storm-feed, aircraft-feed, iss-feed, gdelt-feed, camera-feed
    │   ├── country.service, globe-data.service, geo-loader.service
    │   ├── layer-state.service        ← global UI durumu (enabled/opacity/count/error)
    │   ├── locale.service, theme.service
    │   └── realtime-stream.service    ← SSE EventSource client
    ├── models/                         ← her feed'in interface + parser
    │   └── layer.model.ts             ← LAYER_DEFINITIONS sabiti
    └── i18n/
        ├── dictionary.ts              ← TR + EN inline obje
        └── t.pipe.ts                  ← {{ 'key' | t }}
```

**Önemli pattern'ler (korunacak):**
- Signals-first: hiç RxJS, `effect()` ile reactivity.
- Standalone components, `@for`/`@if`/`@let` modern template syntax.
- Layer state tek kaynak: `LayerStateService`. Her feed servisi `state()[id].enabled` effect'iyle açıldığında start/stop yapıyor.
- Feed servisi konvansiyonu: `_items` signal, `count` computed, `refresh()` async, abort controller.

### 1.2 Backend (Spring Boot 3.4 + Java 21)

```
backend/src/main/java/com/scinar/horuseye/
├── HorusEyeApplication.java
├── config/             ← CorsConfig, WebConfig
├── controller/
│   ├── CountryController.java         ← REST Countries sync
│   ├── ContinentController.java
│   ├── GlobeDataController.java       ← ülke koordinatları
│   ├── FeedProxyController.java       ← OpenSky+GDELT+EONET CORS proxy
│   └── StreamController.java          ← SSE /api/v1/stream
├── service/
│   ├── ContinentService, CountryService, ExternalApiService
│   └── FeedCacheService.java          ← Redis wrapper, optional
├── repository/                         ← JPA
├── entity/                             ← Country, Continent
├── dto/                                ← request/response
├── exception/                          ← GlobalExceptionHandler
└── util/
```

**Önemli pattern'ler:**
- Spring WebFlux `WebClient` ile dış feed fetch (FeedProxyController).
- Flyway migration: `V1__baseline.sql`, `V2__feed_event_audit.sql`.
- Redis opsiyonel, fallback'siz çalışır (`FeedCacheService.isAvailable()` ile gate'lenir).
- ApiResponse wrapper standart formatta.

### 1.3 Mevcut sınırlamalar (refactor hedefi)

| Sınırlama                                                                      | Etki                          |
|--------------------------------------------------------------------------------|-------------------------------|
| `globe-page.component.ts` 484 LOC, 14 service inject, 11 popup component       | Tek dashboard varsayımı       |
| `LayerId` union type'da 8 hardcoded değer                                      | Yeni feed eklemek union'a dokun |
| `LAYER_DEFINITIONS` const array, runtime'da değiştirilemez                     | Plugin sistemine engel        |
| `i18n/dictionary.ts` TS code içinde inline                                    | Çeviri ekleme rebuild gerektirir |
| `app.routes.ts` tek route                                                     | Multi-dashboard yok          |
| Feed servislerinin her biri elden yazılmış (boilerplate ~150 LOC)              | 65+ feed → ~10K LOC tekrarı   |

---

## 2. Hedef Mimari (Multi-Dashboard)

### 2.1 Hedef yapı (yıldız = yeni)

```
frontend/src/app/
├── app.routes.ts                         ★ /world, /finance, /commodity, /tech
├── core/                                 ★ yeni: dashboard altyapısı
│   ├── dashboard/
│   │   ├── dashboard-registry.ts         ★ dashboard tanımları (id, label, route, view)
│   │   ├── dashboard-shell.component.ts  ★ tüm dashboard'lar için ortak shell
│   │   └── dashboard-switcher.component.ts  ★ sol üst dashboard combobox
│   ├── feed/
│   │   ├── feed-plugin.interface.ts      ★ FeedPlugin sözleşmesi
│   │   ├── feed-registry.service.ts      ★ runtime plugin kaydı
│   │   ├── feed-adapter.base.ts          ★ FetchAdapter, SseAdapter, WsAdapter base
│   │   └── feed-orchestrator.service.ts  ★ poll/SSE start/stop koordinasyonu
│   ├── view/
│   │   ├── view-host.component.ts        ★ GlobeView | GridView | MapView | ChartView
│   │   └── view-type.token.ts            ★ ViewType union + DI token
│   └── workspace/
│       ├── workspace.service.ts          ★ kullanıcı layout save/load
│       └── workspace.model.ts
├── features/                             ★ dashboard'lar
│   ├── world/
│   │   ├── world-page.component.ts       ← (eski globe-page → buraya taşı)
│   │   └── world.config.ts               ★ aktif katmanlar, varsayılan layout
│   ├── finance/                          ★
│   │   ├── finance-page.component.ts
│   │   ├── widgets/
│   │   │   ├── forex-grid.component.ts
│   │   │   ├── crypto-grid.component.ts
│   │   │   ├── markets-grid.component.ts
│   │   │   ├── central-banks-panel.component.ts
│   │   │   └── macro-chart.component.ts
│   │   └── finance.config.ts
│   ├── commodity/                        ★
│   │   └── ...
│   ├── tech/                             ★
│   │   └── ...
│   └── shared-views/                     ★ tüm dashboard'larda kullanılabilir view'lar
│       ├── globe-view/                   ← bugünkü GlobeViewerComponent
│       ├── grid-view/                    ★ Tabulator-style data grid
│       ├── chart-view/                   ★ ECharts wrapper
│       └── map-view/                     ★ 2D MapLibre/Leaflet
└── shared/                                ← mevcut, sadece reusable utilities
    ├── components/  (ortak: search-bar, theme-switcher, ...)
    ├── services/    (LocaleService, ThemeService, RealtimeStreamService, ...)
    └── i18n/        ★ runtime JSON loader
```

### 2.2 Yeni route şeması

```typescript
// app.routes.ts (Faz 1 sonu)
export const routes: Routes = [
  { path: '', redirectTo: '/world', pathMatch: 'full' },
  {
    path: '',
    loadComponent: () => import('./core/dashboard/dashboard-shell.component')
                            .then(m => m.DashboardShellComponent),
    children: [
      { path: 'world',     loadComponent: () => import('./features/world/world-page.component').then(m => m.WorldPageComponent) },
      { path: 'finance',   loadComponent: () => import('./features/finance/finance-page.component').then(m => m.FinancePageComponent) },
      { path: 'commodity', loadComponent: () => import('./features/commodity/commodity-page.component').then(m => m.CommodityPageComponent) },
      { path: 'tech',      loadComponent: () => import('./features/tech/tech-page.component').then(m => m.TechPageComponent) }
    ]
  },
  { path: '**', redirectTo: '/world' }
];
```

### 2.3 FeedPlugin sözleşmesi (Faz 2'nin kalbi)

```typescript
// core/feed/feed-plugin.interface.ts
export interface FeedPlugin<TItem = unknown> {
  /** Globally unique. Layer ID = feed ID. Örnek: 'acled-conflicts', 'forex-usd', 'firms-fire' */
  readonly id: string;

  /** Hangi dashboard'lara bağlanabilir */
  readonly dashboards: ReadonlyArray<DashboardId>;

  /** Layer panel'de görünen meta */
  readonly meta: {
    readonly nameTr: string;
    readonly nameEn: string;
    readonly icon: string;
    readonly accentColor: string;
    readonly category: 'geopolitical' | 'environmental' | 'finance' | 'commodity' | 'tech' | 'infrastructure';
    readonly tier: 'free' | 'premium';
    readonly description: string;
    readonly source: { name: string; url: string; license: string };
  };

  /** Fetch / stream stratejisi */
  readonly adapter: FeedAdapter<TItem>;

  /** Map render hint'leri (3D globe'da nasıl gösterilecek?) */
  readonly render?: {
    readonly type: 'marker' | 'heatmap' | 'arc' | 'choropleth' | 'trail';
    readonly markerSize?: (item: TItem) => number;
    readonly markerColor?: (item: TItem) => string;
    readonly toLatLng?: (item: TItem) => { lat: number; lng: number };
  };

  /** Detail popup component (lazy) */
  readonly popup?: () => Promise<Type<unknown>>;

  /** Layer enabled olduğunda baş, kapatıldığında durdur. Refresh interval feed'in kendi içinde. */
  readonly defaultEnabled: boolean;
  readonly defaultOpacity: number;
}

export interface FeedAdapter<T> {
  readonly kind: 'poll' | 'sse' | 'websocket' | 'static';
  readonly url: string;
  readonly intervalMs?: number;            // poll için
  readonly parse: (raw: unknown) => T[];
  readonly headers?: Record<string, string>;
}
```

**Etkisi:** Yeni feed eklemek artık 1 dosya: `feeds/conflict/acled.feed.ts` → `FeedRegistry.register(acledFeed)`. Service, layer-state entegrasyonu, refresh timer, abort controller — hepsi orchestrator'da merkezi.

---

## Faz 1 — Mimari Refactor: Multi-Dashboard Shell

**Hedef:** Mevcut `globe-page.component.ts`'i `features/world/`'e taşı, üstüne dashboard switcher + shared shell ekle, route'ları kur. **Hiçbir feed kırılmamalı**, sadece görsel olarak World dashboard sol üstte bir switcher görünür.

**Süre tahmini:** 1 oturum (8-10 saat).

### 1.1 Yeni dosyalar

| Dosya                                                                    | Amaç                                                |
|--------------------------------------------------------------------------|-----------------------------------------------------|
| `frontend/src/app/core/dashboard/dashboard.model.ts`                     | `DashboardId` union + `Dashboard` interface         |
| `frontend/src/app/core/dashboard/dashboard-registry.ts`                  | `DASHBOARDS` sabiti (4 dashboard tanımı)            |
| `frontend/src/app/core/dashboard/dashboard-shell.component.ts`           | Router-outlet'i saran ortak shell (dock + switcher) |
| `frontend/src/app/core/dashboard/dashboard-switcher.component.ts`        | Combobox: World / Finance / Commodity / Tech        |
| `frontend/src/app/core/dashboard/active-dashboard.service.ts`            | Aktif dashboard signal, route ile sync             |
| `frontend/src/app/features/world/world-page.component.ts`                | `globe-page.component.ts`'in taşınmış hali         |
| `frontend/src/app/features/world/world.config.ts`                        | Bu dashboard'da hangi katmanlar aktif              |
| `frontend/src/app/features/finance/finance-page.component.ts`            | İSKELET — "Coming soon" placeholder                |
| `frontend/src/app/features/commodity/commodity-page.component.ts`        | İSKELET                                             |
| `frontend/src/app/features/tech/tech-page.component.ts`                  | İSKELET                                             |

### 1.2 Değişecek dosyalar

| Dosya                                                                | Değişiklik                                                                  |
|----------------------------------------------------------------------|-----------------------------------------------------------------------------|
| `frontend/src/app/app.routes.ts`                                     | Yukarıdaki 4-child route şemasına geç                                       |
| `frontend/src/app/app.component.ts`                                  | Sadece `<router-outlet />` — değişmiyor                                     |
| `frontend/src/app/features/globe/globe-page.component.ts`            | SİL (içeriği `features/world/`'a taşındı). Eski path `**` redirect ile çöz |
| `frontend/src/app/shared/components/layer-panel/layer-panel.component.ts` | "Sadece aktif dashboard'a ait katmanlar göster" filtre ekle           |
| `frontend/src/app/shared/services/layer-state.service.ts`            | `enabledLayersFor(dashboardId)` computed ekle                                |
| `frontend/src/app/shared/models/layer.model.ts`                      | Her `LayerDefinition`'a `dashboards: DashboardId[]` field ekle              |
| `frontend/src/app/shared/i18n/dictionary.ts`                         | `nav.dashboard.world`, `nav.dashboard.finance`, vb. eklenir                 |

### 1.3 Validation kriterleri

- [ ] `/` → `/world`'e redirect, mevcut globe ekrana gelir, 7 katman çalışır.
- [ ] Sol üstte dashboard switcher; tıklayınca route değişir, Finance/Commodity/Tech "Coming soon" gösterir.
- [ ] Layer panel sadece aktif dashboard'ın layer'larını gösterir.
- [ ] Theme + locale switcher tüm dashboard'larda persiste.
- [ ] `npm run build` warning'siz geçer.
- [ ] CI'daki frontend workflow green.

### 1.4 Bu fazda **YAPMAYACAĞIMIZ** şeyler

- Henüz yeni feed eklenmiyor.
- Henüz plugin sistemi yok (Faz 2).
- Henüz Finance/Commodity/Tech'te içerik yok.

---

## Faz 2 — Plugin-Based Feed System

**Hedef:** Mevcut 7 feed'i (earthquakes, wildfires, storms, aircraft, iss, gdelt, cameras) `FeedPlugin` sözleşmesine taşı; `FeedRegistry` + `FeedOrchestrator` ile yönet. Bundan sonra her yeni feed ~80 LOC.

**Süre tahmini:** 2 oturum (16-20 saat).

### 2.1 Yeni dosyalar

| Dosya                                                                    | Amaç                                                     |
|--------------------------------------------------------------------------|----------------------------------------------------------|
| `frontend/src/app/core/feed/feed-plugin.interface.ts`                    | `FeedPlugin<T>`, `FeedAdapter<T>` sözleşmesi             |
| `frontend/src/app/core/feed/feed-registry.service.ts`                    | Plugin kayıt + lookup; `register(plugin)`, `list()`      |
| `frontend/src/app/core/feed/feed-orchestrator.service.ts`                | Layer enable → adapter.start, disable → stop             |
| `frontend/src/app/core/feed/adapters/poll-adapter.ts`                    | fetch + setInterval + AbortController                    |
| `frontend/src/app/core/feed/adapters/sse-adapter.ts`                     | EventSource wrapper                                       |
| `frontend/src/app/core/feed/adapters/ws-adapter.ts`                      | WebSocket wrapper, reconnect, backoff                    |
| `frontend/src/app/core/feed/feed-state.service.ts`                       | `items: Map<feedId, Signal<unknown[]>>`                  |
| `frontend/src/app/features/world/feeds/earthquake.feed.ts`               | Mevcut servisi plugin'e dönüştür                         |
| `frontend/src/app/features/world/feeds/wildfire.feed.ts`                 | "                                                        |
| `frontend/src/app/features/world/feeds/storm.feed.ts`                    | "                                                        |
| `frontend/src/app/features/world/feeds/aircraft.feed.ts`                 | "                                                        |
| `frontend/src/app/features/world/feeds/iss.feed.ts`                      | "                                                        |
| `frontend/src/app/features/world/feeds/gdelt.feed.ts`                    | "                                                        |
| `frontend/src/app/features/world/feeds/camera.feed.ts`                   | "                                                        |
| `frontend/src/app/features/world/feeds/index.ts`                         | `bootstrap()` → tüm plugin'leri registry'ye kaydeder     |

### 2.2 Silinecek dosyalar (taşıma sonrası)

- `frontend/src/app/shared/services/earthquake-feed.service.ts`
- `frontend/src/app/shared/services/wildfire-feed.service.ts`
- `frontend/src/app/shared/services/storm-feed.service.ts`
- `frontend/src/app/shared/services/aircraft-feed.service.ts`
- `frontend/src/app/shared/services/iss-feed.service.ts`
- `frontend/src/app/shared/services/gdelt-feed.service.ts`
- `frontend/src/app/shared/services/camera-feed.service.ts`

### 2.3 Değişecek dosyalar

| Dosya                                                                | Değişiklik                                                                  |
|----------------------------------------------------------------------|-----------------------------------------------------------------------------|
| `frontend/src/app/shared/components/globe-viewer/globe-viewer.component.ts` | Inputs'lar tek tek değil, `feeds: Map<id, items[]>` ile geç          |
| `frontend/src/app/features/world/world-page.component.ts`            | 14 service inject yerine `feedState.itemsFor(id)`; popup mapping plugin'den |
| `frontend/src/app/shared/models/layer.model.ts`                      | `LAYER_DEFINITIONS` SİL → `FeedRegistry.list()` çıktısından üret             |
| `frontend/src/app/shared/services/layer-state.service.ts`            | Initial state runtime'da plugin listesinden üretilecek                       |

### 2.4 Validation

- [ ] Mevcut 7 katmanın tamamı eskisi gibi çalışıyor.
- [ ] `frontend/src/app/features/world/feeds/` altında 7 dosya, ortalama 80 satır.
- [ ] Yeni feed eklemek için template var: `docs/HOW_TO_ADD_FEED.md`.
- [ ] `npm run build` size karşılaştırması: önceki dist'ten ≤ %5 büyümeli (yeni kod kazancı küçük).

### 2.5 Trade-off

- **Risk:** Refactor sırasında subtle race condition. Mitigasyon: her plugin migrate sonrası verify-output harness ile smoke test.
- **Trade-off:** Plugin sistemi tip güvenliğini düşürebilir (`unknown` item type). Mitigasyon: her plugin generic parameter (`FeedPlugin<EarthquakeItem>`).

---

## Faz 3 — World Monitor Genişletme (10 yeni feed)

**Hedef:** World dashboard'ı 7 → 17 katman. WorldMonitor seviyesinde "conflict & disaster" derinliği yakala.

**Süre tahmini:** 3 oturum (24-30 saat). Her oturumda 3-4 feed.

### 3.1 Eklenecek feed'ler

| Feed                          | Kaynak                                              | Adapter | TTL    | Render        | Plugin dosyası                                              |
|-------------------------------|-----------------------------------------------------|---------|--------|---------------|-------------------------------------------------------------|
| **ACLED Conflict Events**     | https://api.acleddata.com/acled/read.json           | poll    | 1 saat | marker (red)  | `features/world/feeds/acled.feed.ts`                       |
| **NASA FIRMS Active Fires**   | https://firms.modaps.eosdis.nasa.gov/api/area/csv/...| poll    | 15 dk  | heatmap       | `features/world/feeds/firms.feed.ts`                       |
| **AIS Maritime Vessels**      | https://stream.aisstream.io (WebSocket)             | ws      | live   | marker (cyan) | `features/world/feeds/aisstream.feed.ts`                   |
| **Power Outages (US)**        | https://poweroutage.us/api/web/states                | poll    | 30 dk  | choropleth    | `features/world/feeds/power-outage.feed.ts`                |
| **GDACS Disasters**           | https://www.gdacs.org/xml/rss.xml                   | poll    | 1 saat | marker (orange)| `features/world/feeds/gdacs.feed.ts`                       |
| **Protest Events (GDELT subset)** | GDELT 2.0 protest filter                          | poll    | 1 saat | pulse         | `features/world/feeds/protests.feed.ts`                    |
| **OpenStreetMap Notes**       | https://api.openstreetmap.org/api/0.6/notes         | poll    | 1 saat | marker        | `features/world/feeds/osm-notes.feed.ts`                   |
| **Volcanoes (Smithsonian)**   | https://volcano.si.edu/feeds/...                    | poll    | 6 saat | marker (red)  | `features/world/feeds/volcanoes.feed.ts`                   |
| **Solar Flares (DONKI)**      | https://api.nasa.gov/DONKI/FLR                      | poll    | 1 saat | overlay panel | `features/world/feeds/solar-flares.feed.ts`                |
| **Lightning Strikes**         | https://www.blitzortung.org (community ToS dikkat)  | sse?    | live   | pulse         | `features/world/feeds/lightning.feed.ts`                   |

### 3.2 Backend tarafı

- `FeedProxyController.java`: ACLED + FIRMS + GDACS + Volcanoes endpoint'leri eklensin (API key gereken FIRMS için `application.properties` → `feed.firms.apiKey`).
- Yeni dosya: `backend/src/main/java/com/scinar/horuseye/controller/AisStreamController.java` — WebSocket proxy (browser AISStream'e kendi key'iyle bağlanamaz, sunucu üzerinden multiplex).
- `application.properties` yeni anahtarlar:
  ```properties
  feed.acled.apiKey=${ACLED_API_KEY:}
  feed.acled.email=${ACLED_EMAIL:}
  feed.firms.apiKey=${FIRMS_MAP_KEY:}
  feed.aisstream.apiKey=${AISSTREAM_API_KEY:}
  feed.nasa.apiKey=${NASA_API_KEY:DEMO_KEY}
  ```
- `.env.example` güncelle.
- Flyway migration `V3__feed_metadata.sql`: feed config'leri DB'den okumak için (admin tab feature flag).

### 3.3 Frontend yeni component'ler

- `frontend/src/app/features/world/widgets/conflict-ticker.component.ts` — sağ alt scrolling ticker (ACLED + protests).
- `frontend/src/app/features/world/widgets/disaster-feed.component.ts` — GDACS + volcanoes liste.
- `frontend/src/app/shared-views/globe-view/heatmap-layer.ts` — Three.js shader-based heatmap (FIRMS için).
- `frontend/src/app/shared-views/globe-view/choropleth-layer.ts` — Power outage state-level renkleme.
- Yeni popup'lar: `acled-popup`, `firms-popup`, `aisstream-popup`, `gdacs-popup`, `volcano-popup`.

### 3.4 Validation

- [ ] Her feed'in en az 1 sample item'ı görselleşir (live API mock'sız).
- [ ] Layer panel'de "Geopolitical" / "Environmental" / "Infrastructure" kategorileri açılır-kapanır gruplar.
- [ ] FIRMS heatmap GPU usage <%30 (RTX 3060 baseline).
- [ ] AIS WebSocket reconnect: ağ kesintisinde exponential backoff (1s → 2s → 4s → max 30s).

---

## Faz 4 — Finance Monitor

**Hedef:** İkinci dashboard. Forex + crypto + global markets + central banks + makro veriler. View tipi: globe değil, **grid + chart**.

**Süre tahmini:** 4 oturum (32-40 saat).

### 4.1 Yeni view tipi

`frontend/src/app/features/shared-views/grid-view/grid-view.component.ts`
- Apache ECharts wrapper (`echarts: ^5.5`, peer dep eklenecek).
- Virtual scrolling grid (CDK Virtual Scroll).
- Sparkline mini-chart per row.

### 4.2 Eklenecek feed'ler

| Feed                       | Kaynak                                                       | Adapter | TTL    | Adı                                |
|----------------------------|--------------------------------------------------------------|---------|--------|------------------------------------|
| **Forex (50+ çift)**       | https://api.exchangerate.host/latest (free)                 | poll    | 60 sn  | `features/finance/feeds/forex.feed.ts` |
| **Crypto (top 250)**       | https://api.coingecko.com/api/v3/coins/markets               | poll    | 60 sn  | `features/finance/feeds/crypto.feed.ts` |
| **Global Markets indices** | https://query1.finance.yahoo.com/v7/finance/quote (unofficial) veya **Twelve Data** free tier | poll | 5 dk | `features/finance/feeds/markets.feed.ts` |
| **Central Bank rates**     | BIS XML feed + manuel scrape RSS                            | poll    | 1 saat | `features/finance/feeds/cb-rates.feed.ts` |
| **FRED Macro indicators**  | https://api.stlouisfed.org/fred/series/observations          | poll    | 6 saat | `features/finance/feeds/fred.feed.ts`   |
| **IMF DataMapper**         | https://www.imf.org/external/datamapper/api/v1               | poll    | 1 gün  | `features/finance/feeds/imf.feed.ts`    |
| **Prediction Markets**     | Polymarket public API                                        | poll    | 5 dk   | `features/finance/feeds/polymarket.feed.ts` |
| **Yield curves**           | FRED                                                         | poll    | 6 saat | `features/finance/feeds/yield-curves.feed.ts` |

### 4.3 Yeni widget'lar

```
features/finance/widgets/
├── forex-grid.component.ts            ← TL/USD, USD/EUR, vs. live grid
├── crypto-grid.component.ts           ← BTC/ETH dahil top 250
├── markets-heat.component.ts          ← treemap: sektör/region heatmap
├── central-banks-panel.component.ts   ← her merkez bankası: rate, son toplantı, sonraki
├── macro-chart.component.ts           ← Multi-series ECharts (CPI, unemployment, GDP)
├── yield-curve.component.ts           ← Anlık + 1y önceki yield curve karşılaştırma
└── prediction-market-card.component.ts ← Polymarket binary markets
```

### 4.4 Backend genişleme

- Yeni controller: `FinanceController.java`
  - `/api/v1/finance/forex` — exchangerate.host proxy + Redis 60s cache
  - `/api/v1/finance/markets` — Twelve Data proxy + API key gizleme (BURADA proxy ZORUNLU, key sızdırılamaz)
  - `/api/v1/finance/fred/{seriesId}` — FRED proxy
- Yeni entity: `MacroSeries`, `MacroObservation` (Timescale hypertable)
- Flyway `V4__finance_timeseries.sql`:
  ```sql
  CREATE EXTENSION IF NOT EXISTS timescaledb;
  CREATE TABLE macro_observation (
    series_id TEXT NOT NULL,
    ts        TIMESTAMPTZ NOT NULL,
    value     DOUBLE PRECISION NOT NULL,
    PRIMARY KEY (series_id, ts)
  );
  SELECT create_hypertable('macro_observation', 'ts');
  CREATE INDEX ON macro_observation (series_id, ts DESC);
  ```
- Yeni service: `MacroBackfillService` — gece (cron 02:00 UTC) FRED + IMF güncel 30 yıllık seri backfill.

### 4.5 Yeni dependency'ler

```json
// frontend/package.json
"echarts": "^5.5.0",
"echarts-for-angular": "^0.0.4",   // veya custom wrapper
"@angular/cdk": "^20.0.0"          // virtual scroll için
```

```xml
<!-- backend/pom.xml -->
<dependency>
  <groupId>org.postgresql</groupId>
  <artifactId>postgresql</artifactId>
</dependency>
<!-- timescaledb extension Postgres'in kendisinde -->
```

### 4.6 Validation

- [ ] Forex grid 60sn'de bir auto-update; 50+ çift görünür.
- [ ] Crypto grid top 250 sparkline'larıyla render <2s.
- [ ] FRED CPI grafiği 30 yıllık history zoom edilebilir.
- [ ] Yield curve normal/inverted durumu vurgular.
- [ ] Lighthouse Performance ≥ 80 (her widget lazy).

---

## Faz 5 — Commodity Monitor

**Hedef:** Üçüncü dashboard. Enerji + emtia + lojistik + tedarik zinciri. View karması: 2D map (MapLibre) + grid + chart.

**Süre tahmini:** 3 oturum (24-30 saat).

### 5.1 Yeni view tipi

`frontend/src/app/features/shared-views/map-view/map-view.component.ts`
- MapLibre GL JS (Mapbox açık-kaynak fork, key gerektirmez).
- Style: OpenFreeMap dark.
- Layer: GeoJSON + heatmap + custom tile.

### 5.2 Eklenecek feed'ler

| Feed                         | Kaynak                                                       | Adapter | TTL     | Adı                                          |
|------------------------------|--------------------------------------------------------------|---------|---------|----------------------------------------------|
| **Oil Prices (WTI, Brent)**  | EIA https://api.eia.gov/v2/petroleum/pri/spt/data           | poll    | 6 saat  | `features/commodity/feeds/oil-prices.feed.ts` |
| **Natural Gas**              | EIA                                                          | poll    | 6 saat  | `features/commodity/feeds/gas-prices.feed.ts` |
| **Metals (Au, Ag, Cu)**      | metals.live veya Alpha Vantage                              | poll    | 5 dk    | `features/commodity/feeds/metals.feed.ts`    |
| **Maritime Freight Rates**   | Baltic Exchange (BDIY proxy via Yahoo)                      | poll    | 1 gün   | `features/commodity/feeds/freight.feed.ts`   |
| **Port Congestion**          | AIS + Marine Traffic public API                              | poll    | 1 saat  | `features/commodity/feeds/port-congestion.feed.ts` |
| **Mining Operations**        | Global Mining Initiative open dataset + Wikidata SPARQL     | static  | haftalık| `features/commodity/feeds/mines.feed.ts`     |
| **Pipelines**                | OpenStreetMap pipeline ways (Overpass)                       | static  | aylık   | `features/commodity/feeds/pipelines.feed.ts` |
| **Power Plants**             | World Resources Institute Global Power Plant DB              | static  | aylık   | `features/commodity/feeds/power-plants.feed.ts` |
| **Supply Chain Incidents**   | Resilinc public RSS + GDELT supply-chain filter             | poll    | 1 saat  | `features/commodity/feeds/supply-chain.feed.ts` |

### 5.3 Yeni widget'lar

```
features/commodity/widgets/
├── oil-spread-chart.component.ts      ← WTI-Brent spread tarihsel
├── shipping-routes.component.ts        ← Major route heatmap (Suez, Panama, Hormuz)
├── mine-detail-popup.component.ts
├── pipeline-flow.component.ts          ← Animated flow arrows
└── commodity-correlation.component.ts  ← Korelasyon matrisi (oil vs USD vs gold)
```

### 5.4 Backend genişleme

- `CommodityController.java`: EIA + metals proxy.
- Yeni static dataset loader: `StaticDatasetService.java` — startup'ta `/data/mines.geojson`, `/data/power-plants.csv` yükle, indexe at.
- Flyway `V5__commodity_assets.sql`: mines, pipelines, power_plants tabloları (PostGIS geometry kolonu).

### 5.5 PostGIS aktivasyonu

```sql
-- V5__commodity_assets.sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE infrastructure_asset (
  id BIGSERIAL PRIMARY KEY,
  asset_type TEXT NOT NULL,           -- 'mine' | 'pipeline' | 'power_plant'
  name TEXT,
  operator TEXT,
  capacity NUMERIC,
  capacity_unit TEXT,
  commodity TEXT,                     -- 'oil', 'gas', 'gold', ...
  country_iso CHAR(3),
  geom GEOMETRY NOT NULL,             -- POINT veya LINESTRING
  meta JSONB
);
CREATE INDEX ON infrastructure_asset USING GIST (geom);
CREATE INDEX ON infrastructure_asset (asset_type, country_iso);
```

### 5.6 Validation

- [ ] Oil price grafiği YTD performans gösterir.
- [ ] 1000+ mine marker'ı clustered render (>4 zoom seviyesi).
- [ ] Suez Canal port congestion canlı sayı.
- [ ] Pipeline flow animation 60fps.

---

## Faz 6 — Tech Monitor

**Hedef:** Dördüncü dashboard. AI labs + cloud status + GitHub trends + cybersec + tech news. View: card grid + ticker.

**Süre tahmini:** 2 oturum (16-20 saat).

### 6.1 Eklenecek feed'ler

| Feed                            | Kaynak                                                  | Adapter | TTL     |
|---------------------------------|---------------------------------------------------------|---------|---------|
| **AI Lab Announcements**        | OpenAI/Anthropic/Google blogs RSS, HuggingFace API     | poll    | 1 saat  |
| **HuggingFace Trending**        | https://huggingface.co/api/models?sort=trending          | poll    | 1 saat  |
| **GitHub Trending**             | unofficial https://github.com/trending HTML scrape       | poll    | 6 saat  |
| **Cloud Provider Status**       | AWS/GCP/Azure status JSON feeds (per region)             | poll    | 5 dk    |
| **Cybersec Incidents**          | CISA KEV catalog + NVD CVE feed                          | poll    | 1 saat  |
| **Hacker News Top**             | https://hacker-news.firebaseio.com/v0/topstories.json    | poll    | 15 dk   |
| **arxiv-sanity AI papers**      | arxiv.org cs.AI RSS                                      | poll    | 6 saat  |
| **DataDog Public Status**       | status.datadoghq.com RSS                                 | poll    | 5 dk    |

### 6.2 Widget'lar

```
features/tech/widgets/
├── ai-lab-feed.component.ts            ← Bento card grid
├── cloud-status-grid.component.ts      ← Region × Service matrix
├── cve-ticker.component.ts             ← KEV ticker
├── github-trending-list.component.ts
├── hn-top-list.component.ts
└── ai-models-leaderboard.component.ts  ← HF trending
```

### 6.3 Backend

- `TechController.java`: tüm RSS aggregator burada (cache-heavy).
- `RssAggregatorService.java`: Apache Rome library ile RSS/Atom parse → unified `NewsItem` model.
- Yeni entity: `news_item` (Postgres FTS index için tsvector kolon).

### 6.4 Validation

- [ ] AI lab kart grid'i son 7 günlük announcement gösterir.
- [ ] Cloud status: 1 saat içinde herhangi bir region "degraded"'a düşerse banner alert.
- [ ] CVE ticker: yeni KEV eklendiğinde notification ses (kullanıcı opt-in).

---

## Faz 7 — News Aggregator (500+ RSS)

**Hedef:** Cross-dashboard haber katmanı. 500+ RSS, deduplikasyon, geo-tagging, trending topics.

**Süre tahmini:** 2 oturum (16-20 saat).

### 7.1 Backend yeni modüller

```
backend/src/main/java/com/scinar/horuseye/news/
├── NewsController.java                 ← /api/v1/news?dashboard=world&since=...
├── NewsAggregatorService.java          ← @Scheduled cron, 500 RSS paralel fetch
├── RssParser.java                       ← Rome wrapper
├── NewsDeduper.java                     ← SimHash veya MinHash dedupe
├── NewsGeoTagger.java                   ← spaCy NER + Nominatim resolve
├── NewsClassifier.java                  ← naive bayes (kategori: geo/finance/tech/...)
└── NewsRepository.java
```

### 7.2 Database

`V6__news.sql`:
```sql
CREATE TABLE news_item (
  id            BIGSERIAL PRIMARY KEY,
  source_id     TEXT NOT NULL,
  source_url    TEXT NOT NULL,
  title         TEXT NOT NULL,
  summary       TEXT,
  url           TEXT NOT NULL,
  published_at  TIMESTAMPTZ NOT NULL,
  fetched_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  simhash       BIGINT NOT NULL,
  category      TEXT NOT NULL,         -- 'geopolitical', 'finance', ...
  language      CHAR(2),
  countries     TEXT[],                -- ISO3 array
  geo_tags      JSONB,                 -- [{lat, lng, name, confidence}]
  fts           TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', coalesce(title,'') || ' ' || coalesce(summary,''))) STORED
);
CREATE INDEX ON news_item (category, published_at DESC);
CREATE INDEX ON news_item USING GIN (fts);
CREATE INDEX ON news_item (simhash);   -- dedupe için
CREATE TABLE news_source (
  id        TEXT PRIMARY KEY,
  url       TEXT NOT NULL,
  name      TEXT NOT NULL,
  category  TEXT NOT NULL,
  language  CHAR(2),
  enabled   BOOLEAN NOT NULL DEFAULT TRUE,
  poll_interval_seconds INT NOT NULL DEFAULT 1800
);
```

### 7.3 Source yönetimi

`backend/src/main/resources/news-sources.yaml` — 500+ kaynak konfigürasyonu (Reuters, AP, BBC, Al-Jazeera, RT, Xinhua, vb.; her biri için region + category + language metadata).

`AdminNewsController.java` (Pro tier'da): runtime'da source ekle/sil/disable.

### 7.4 Frontend

- `shared/components/news-stream/news-stream.component.ts` — her dashboard'ın sağ alt köşesinde scrolling ticker.
- `features/world/widgets/news-map.component.ts` — geo-tagged haberleri globe'a marker olarak yansıtır.
- `features/finance/widgets/finance-news.component.ts` — sadece finance kategorisi.

### 7.5 Validation

- [ ] 500 RSS source 30 dk'da en az %95 başarı oranıyla fetch (HEAD 304 destekli).
- [ ] Dedupe: aynı story'nin 3 farklı kaynaktaki versiyonu tek görünür.
- [ ] Geo-tagging: %70 precision (manuel 100 örnek annotate, eval).
- [ ] Trending topics computed: son 6 saat içinde en çok geçen named entities (`/api/v1/news/trending`).

---

## Faz 8 — Harita Katmanları Genişletme (50+)

**Hedef:** 3D globe + 2D map için 50+ background/overlay katman seçeneği. Kullanıcı kombine edebilsin.

**Süre tahmini:** 2 oturum (16-20 saat).

### 8.1 Katman kategorileri

| Kategori          | Örnekler                                                                                    |
|-------------------|---------------------------------------------------------------------------------------------|
| **Background**    | NASA Black Marble (gece), BlueMarble (gündüz), MapTiler Satellite, OSM Standard, Stamen Toner |
| **Terrain**       | SRTM elevation, Mapbox terrain-rgb                                                          |
| **Boundaries**    | Country, admin-1, admin-2 (Natural Earth)                                                   |
| **Demographic**   | Population density (WorldPop), urban areas (GHSL)                                           |
| **Climate**       | Köppen climate zones, current weather (OpenWeather), wind currents (NOAA GFS)              |
| **Land use**      | ESA WorldCover 2021                                                                          |
| **Infrastructure**| Submarine cables (TeleGeography), shipping lanes density, airport network, rail network    |
| **Hazards**       | Seismic hazard zones, flood risk (Aqueduct), drought (SPI)                                  |
| **Conservation**  | Protected areas (WDPA), biodiversity hotspots                                              |
| **Pollution**     | Light pollution (VIIRS DNB), air quality (OpenAQ)                                          |

### 8.2 Yeni dosyalar

```
frontend/src/app/core/map-layers/
├── map-layer.model.ts                  ← MapLayer interface (tile URL, opacity, blend mode)
├── map-layer-registry.ts                ← 50+ tanım
├── map-layer-state.service.ts          ← aktif background + overlay stack
└── tile-source/
    ├── raster-tile-source.ts            ← XYZ tile fetcher
    ├── vector-tile-source.ts            ← MVT
    └── geojson-source.ts
```

### 8.3 Globe entegrasyon

`globe-viewer.component.ts`'de:
- `EarthMaterial` artık single texture değil, **multi-texture blend**: background + 2 overlay (max).
- Custom shader (GLSL): `mix(bg, overlay1, opacity1)` × 2.
- Tile loader: dinamik level-of-detail.

### 8.4 UI

`shared/components/map-layer-selector/map-layer-selector.component.ts` — sağ üstte:
- Background dropdown (50 katman)
- Overlay stack (drag-drop sırala, opacity slider per overlay)
- Saved presets ("Default Dark", "Satellite + Cities", "Population Heat")

### 8.5 Validation

- [ ] 50 background seçeneği test edildi, her birinin sağlığı health-check'te.
- [ ] 2 overlay blend mode'u çalışıyor.
- [ ] Tile fetch failure'da graceful fallback (öncekine geri dön, banner göster).

---

## Faz 9 — i18n Genişletme (20+ dil)

**Hedef:** TR/EN'den TR, EN, ES, FR, DE, PT, IT, RU, AR, ZH, JA, KO, HI, ID, VI, TH, PL, NL, UK, FA, TR'ye (20 dil).

**Süre tahmini:** 2 oturum (16-20 saat). Çoğunluk insan-translation tooling.

### 9.1 Refactor: dictionary.ts → JSON files

`frontend/src/assets/i18n/`:
```
i18n/
├── en.json
├── tr.json
├── es.json
├── zh.json
├── ar.json   ← RTL test
├── ...
└── index.json   ← available locales metadata
```

### 9.2 Yeni i18n loader

`frontend/src/app/shared/i18n/i18n-loader.service.ts`:
- HTTP fetch `/assets/i18n/{locale}.json`
- Cache + fallback (puan eksik key'de EN'e dön)
- ICU MessageFormat (plural, gender) — `@formatjs/intl-messageformat`.

### 9.3 RTL support

`frontend/src/styles.scss`: `[dir="rtl"]` selector ile mirror layout. Layer panel sağa kayar, vb.

### 9.4 Translation pipeline

- `scripts/extract-i18n-keys.mjs` — kod tabanını tara, eksik key bul.
- `scripts/translate-via-deepl.mjs` — DeepL API ile ilk taslak (manuel review için).
- `crowdin.yml` veya Weblate self-hosted: community contribution flow.

### 9.5 Validation

- [ ] 20 dilde dashboard switcher render'ı doğru.
- [ ] AR + FA'da RTL: layer panel sağa, search-bar metin yönü.
- [ ] ZH/JA için CJK font fallback (Noto Sans CJK).
- [ ] Missing key warning console'a, prod build'de raporlanır.

---

## Faz 10 — AI Analyst (Pro Tier)

**Hedef:** WorldMonitor'un farklılaştırıcı özelliği. User'ın aktif dashboard durumunu LLM'e brief verir; özet + insight üretir. MCP server expose et.

**Süre tahmini:** 4 oturum (32-40 saat).

### 10.1 Backend yeni modüller

```
backend/src/main/java/com/scinar/horuseye/ai/
├── BriefController.java                ← POST /api/v1/brief
├── BriefService.java                   ← LLM çağrısı
├── ContextBuilder.java                  ← dashboard state → LLM context
├── PromptTemplate.java                  ← per-dashboard prompt
└── mcp/
    ├── McpServer.java                  ← Anthropic MCP spec impl
    ├── McpTool.java                    ← Tool definitions
    └── McpResources.java               ← Data resources exposed
```

### 10.2 LLM seçimi

`application.properties`:
```properties
ai.provider=anthropic              # 'anthropic' | 'openai' | 'local'
ai.anthropic.apiKey=${ANTHROPIC_API_KEY:}
ai.anthropic.model=claude-sonnet-4-6  # opus için Pro+
ai.openai.apiKey=${OPENAI_API_KEY:}
ai.openai.model=gpt-4o-mini
ai.local.endpoint=http://localhost:11434  # Ollama
```

### 10.3 Auth + Subscription

`backend/src/main/java/com/scinar/horuseye/auth/`:
- `AuthController.java`: sign-up, login, refresh
- JWT + Spring Security
- `User`, `Subscription` entities
- Stripe integration (`SubscriptionService.java`) — webhook handler

Flyway `V7__auth.sql`:
```sql
CREATE TABLE app_user (
  id           BIGSERIAL PRIMARY KEY,
  email        TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  tier         TEXT NOT NULL DEFAULT 'free',  -- 'free' | 'pro' | 'enterprise'
  stripe_customer_id TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE subscription (
  id           BIGSERIAL PRIMARY KEY,
  user_id      BIGINT NOT NULL REFERENCES app_user(id),
  status       TEXT NOT NULL,         -- 'active' | 'past_due' | 'canceled'
  current_period_end TIMESTAMPTZ,
  stripe_subscription_id TEXT
);
CREATE TABLE brief_history (
  id           BIGSERIAL PRIMARY KEY,
  user_id      BIGINT NOT NULL REFERENCES app_user(id),
  dashboard_id TEXT NOT NULL,
  prompt       TEXT NOT NULL,
  response     TEXT NOT NULL,
  model        TEXT NOT NULL,
  tokens_in    INT NOT NULL,
  tokens_out   INT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 10.4 MCP server

WorldMonitor'un öne çıkan farklılaştırıcısı. Anthropic MCP spec: https://spec.modelcontextprotocol.io.

`McpServer.java` expose et:
- **Resources:** `horus://feeds/{feedId}` (live data), `horus://countries/{iso}`, `horus://news/recent`
- **Tools:** `getEarthquakesNear(lat,lng,radius_km)`, `getActiveConflicts(country)`, `summarizeDashboard(dashboardId)`
- **Prompts:** "daily-brief", "regional-tension-report"

Claude Desktop'ta kullanıcı: `mcp.json` → `horus-eye` server ekle → "Türkiye'deki son aktif çatışmaları özetle" sorabilir.

### 10.5 Frontend

- `features/shared/ai-brief-panel/ai-brief-panel.component.ts` — sağda kayan drawer:
  - "Brief me on this dashboard" butonu
  - Streaming response (SSE)
  - Token kullanım göstergesi (free: 10/gün, pro: ∞)
- `features/auth/`: login, register, account settings, billing portal redirect

### 10.6 Prompt caching (önemli!)

Backend prompt cache **olmazsa olmaz** maliyet kontrolü için. `BriefService.java`:
- Dashboard state'in büyük statik kısmı (country list, layer definitions, source metadata) → `cache_control: ephemeral`.
- Live data (current items) → cacheable değil.
- Sistem prompt'u kalıcı cached.

Beklenen kazanç: 4-5× token tasarrufu, 60-80% latency düşüşü.

### 10.7 Validation

- [ ] Free user 10 brief/gün, sonrası 429.
- [ ] Pro user limitsiz, streaming response 1-2s'de ilk token.
- [ ] MCP server Claude Desktop'tan tool call'lara cevap veriyor.
- [ ] Stripe test webhook → subscription state senkron.
- [ ] Brief history kullanıcı paneline yükleniyor.

---

## Faz 11 — Cross-Platform Desktop

**Hedef:** Win/macOS/Linux için native binary. Tauri ile (Electron değil).

**Süre tahmini:** 2 oturum (16-20 saat).

### 11.1 Yapı

```
desktop/
├── src-tauri/
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   └── src/
│       ├── main.rs                     ← Tauri entry
│       ├── tray.rs                     ← Sistem tray icon (notification center)
│       └── ipc.rs                      ← Frontend ↔ Rust IPC
└── package.json                         ← Tauri CLI scripts
```

`tauri.conf.json` build hedefleri:
- `app-windows.msi`, `app-macos-universal.dmg`, `app-linux.AppImage`, `app-linux.deb`

### 11.2 Native özellikler

- **System tray:** Kritik alert (yeni 7.0+ deprem, CVE KEV) tray notification.
- **Auto-update:** Tauri updater, GitHub Releases'tan check.
- **Local storage:** SQLite, Pro tier offline cache.
- **Custom protocol:** `horus-eye://share/dashboard-snapshot/abc123` deep linking.

### 11.3 CI

Yeni workflow `.github/workflows/desktop.yml`:
- macOS runner: dmg + universal binary
- Windows runner: msi + code signing (Sertifika gerek)
- Ubuntu runner: AppImage + deb

### 11.4 Validation

- [ ] Windows 11'de install + run.
- [ ] macOS Sonoma'da install + run (notarization sonra eklenir).
- [ ] Ubuntu 24'te AppImage çalışır.
- [ ] Auto-update mevcut versiyonu yeniyle değiştirir.

---

## Faz 12 — Production Hardening

**Hedef:** Production-grade observability, security, SLA. Public launch hazırlığı.

**Süre tahmini:** 2 oturum (16-20 saat).

### 12.1 Observability

- **OpenTelemetry** Spring Boot agent → OTLP exporter
- **Prometheus** scrape `/actuator/prometheus`
- **Grafana** dashboard (provisioning yaml ile docker-compose'a embed)
- **Loki** centralized log
- Frontend: **Sentry** error tracking (free tier)

`backend/pom.xml`:
```xml
<dependency>
  <groupId>io.micrometer</groupId>
  <artifactId>micrometer-registry-prometheus</artifactId>
</dependency>
<dependency>
  <groupId>io.opentelemetry.instrumentation</groupId>
  <artifactId>opentelemetry-spring-boot-starter</artifactId>
</dependency>
```

### 12.2 Rate limiting

- Bucket4j → per-IP `/api/v1/feeds/*` 60 req/min free, 1000/min Pro.
- Brief endpoint `/api/v1/brief` per-user token bucket.

### 12.3 Security

- Spring Security config: CSP header, HSTS, X-Frame-Options.
- API key rotation: `application.properties`'de şifreli secret (Jasypt veya externalized SOPS).
- Dependency scan: Snyk veya OWASP dependency-check CI'da.

### 12.4 PWA + offline

- `frontend/ngsw-config.json` — service worker.
- Last fetched data IndexedDB cache, offline'da read-only mod.
- Install prompt mobil'de.

### 12.5 Kubernetes

`k8s/`:
- `backend-deployment.yaml`, `frontend-deployment.yaml` (Nginx)
- `postgres-statefulset.yaml`, `redis-statefulset.yaml`
- `ingress.yaml` (Traefik)
- Helm chart `charts/horus-eye/`

### 12.6 Domain + CDN

- Cloudflare DNS + CDN.
- Let's Encrypt SSL.
- Subdomain plan: `app.horus-eye.io`, `api.horus-eye.io`, `docs.horus-eye.io`.

### 12.7 Validation

- [ ] Grafana'da live dashboard: request rate, error rate, p95 latency, feed health.
- [ ] Sentry frontend error %0.5 altında.
- [ ] OWASP ZAP scan: high-severity 0.
- [ ] PWA Lighthouse: Installable + Offline ready.
- [ ] K8s deploy → blue/green ile zero-downtime release.

---

## Maliyet & API Key Envanteri

### Ücretsiz (key veya register, ücret yok)
- USGS, NASA EONET, NASA FIRMS (key), wheretheiss.at, GDELT, REST Countries, OpenSky (rate-limited), exchangerate.host, CoinGecko (rate-limited), FRED (key), Polymarket, HuggingFace, GitHub trending, HN, EIA (key), OpenStreetMap (Nominatim throttle), OpenAQ, WorldPop, OpenFreeMap.

### Düşük maliyetli (~$10-50/ay)
- Twelve Data (markets) free 800 calls/day, $29 Standard.
- DeepL Pro (i18n batch translate) Free 500K karakter/ay.
- MapTiler $25/ay Hobby (5M tile/ay).
- Sentry Developer free.

### Orta maliyetli (~$50-300/ay)
- AISStream WebSocket key (kişiye özel, gratis fakat throughput cap).
- Anthropic Claude API: pay-as-you-go. Prompt caching ile Pro user başına aylık ~$3-5 LLM cost.
- Stripe %2.9 + $0.30 işlem başı.

### Tahmini aylık operating cost (100 free + 50 pro user)
- LLM: ~$200 (caching ile)
- DB/Redis/host: ~$50 (Hetzner CX31)
- CDN/DNS: $20 (Cloudflare)
- **Toplam ~$270/ay** baseline; pro $9/ay × 50 = $450 gelir → break-even üstü.

### Gerekli env değişkenleri (full envanter)

```env
# Feeds
ACLED_API_KEY=
ACLED_EMAIL=
FIRMS_MAP_KEY=
NASA_API_KEY=
AISSTREAM_API_KEY=
FRED_API_KEY=
EIA_API_KEY=
TWELVE_DATA_API_KEY=
COINGECKO_API_KEY=         # opsiyonel, free tier yeterli
OPENWEATHER_API_KEY=

# AI
ANTHROPIC_API_KEY=
OPENAI_API_KEY=             # fallback için
OLLAMA_BASE_URL=            # local LLM opsiyonu

# Auth & Billing
JWT_SECRET=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_PRO=

# Infra
DB_PASSWORD=
REDIS_PASSWORD=
SENTRY_DSN=

# Translation
DEEPL_API_KEY=
```

---

## Risk & Mitigasyon Tablosu

| Risk                                           | Olasılık | Etki  | Mitigasyon                                                                  |
|------------------------------------------------|----------|-------|-----------------------------------------------------------------------------|
| 3rd-party feed TOS değişikliği (OpenSky vb.)   | Orta     | Yüksek| Multi-source per-domain, feed config DB'den (kapatılabilir)                |
| API key rate limit aşımı                       | Yüksek   | Orta  | Backend cache (Redis), feed-level TTL, exponential backoff                  |
| LLM cost patlaması                             | Orta     | Yüksek| Prompt caching, per-user quota, model fallback (Sonnet → Haiku)            |
| Refactor sırasında regresyon                   | Yüksek   | Orta  | Her faz sonu E2E verify harness, snapshot test                              |
| Aynı anda 65 polling → backend CPU spike       | Orta     | Orta  | Feed scheduling (stagger), connection pool, async non-blocking              |
| WebSocket scale (AISStream multi-user)         | Yüksek   | Yüksek| Backend tek connection, frontend'lere SSE fan-out                           |
| i18n CJK font 500KB+ bundle                    | Yüksek   | Düşük | Subset font dynamic load, only when locale active                           |
| Tauri code signing maliyeti                    | Orta     | Düşük | İlk launch self-signed warning kabul, gelir geldiğinde EV cert              |
| Kullanıcı verisi GDPR uyumu                    | Yüksek   | Yüksek| Encrypt at rest, data export endpoint, delete-account endpoint, log scrub  |
| Çakışan feed coğrafyaları (3D render kalabalık)| Orta     | Düşük | Marker clustering, zoom-level priority, layer-density meter                 |

---

## 📅 Toplam Süre Tahmini

| Faz                          | Oturum | Saat tahmini |
|------------------------------|--------|--------------|
| Faz 1 — Multi-Dashboard      | 1      | 8-10         |
| Faz 2 — Plugin System        | 2      | 16-20        |
| Faz 3 — World (+10 feed)     | 3      | 24-30        |
| Faz 4 — Finance              | 4      | 32-40        |
| Faz 5 — Commodity            | 3      | 24-30        |
| Faz 6 — Tech                 | 2      | 16-20        |
| Faz 7 — News Aggregator      | 2      | 16-20        |
| Faz 8 — Map Layers (50+)     | 2      | 16-20        |
| Faz 9 — i18n (20 dil)        | 2      | 16-20        |
| Faz 10 — AI Analyst + Auth   | 4      | 32-40        |
| Faz 11 — Desktop (Tauri)     | 2      | 16-20        |
| Faz 12 — Hardening + K8s     | 2      | 16-20        |
| **TOPLAM**                   | **29** | **232-290**  |

> Bu, Claude Code ile fokuslu pair-coding süresi. Manuel insan-çevirisi (Faz 9), API key başvuruları, Stripe doğrulama, code-signing sertifikası — bunlar **dışında**.

---

## 🚦 Bir Sonraki Adım

Bu roadmap onayını verirsen, **Faz 1**'i tek oturumda bitirebiliriz. Çıktı:
1. `core/dashboard/` iskeleti
2. `/world`, `/finance`, `/commodity`, `/tech` route'ları
3. Dashboard switcher UI
4. Mevcut globe `/world`'e taşınmış, tüm 7 katman çalışır
5. Finance/Commodity/Tech için "Coming soon" placeholder

Faz 1 sonunda **deploy edilebilir** durumda olur — kullanıcı `/world`'de mevcut deneyimi alır, diğer dashboard'lar görünür ama placeholder.

---

_Roadmap v1.0 — 2026-05-30 · Horus Eye_
