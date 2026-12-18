# Horus Eye — Veritabanı ve Veri Mimarisi İncelemesi (Database Review)

**Rol:** Database Architect · **Tarih:** 2026-12-16

---

## 1. Mevcut şema

```
continent (id, code UNIQUE, name, created_at?)
country (id, iso_code UNIQUE, name, native_name, capital, region, subregion,
         population, area, currency_code, currency_name, flag_url, lat, lng,
         timezones JSON?, languages JSON?, borders JSON?, continent_id FK, deleted_at, ...)
feed_event (id, ..., fetched_at TIMESTAMPTZ)   ← hiçbir yere yazılmıyor
```

Migration: `V1__init.sql` (idempotent: `IF NOT EXISTS` / `ON CONFLICT`), `V2__add_feed_events.sql` (çıplak `CREATE TABLE`).

## 2. Bulgular

| # | Bulgu | Kanıt | Önem |
|---|---|---|---|
| D1 | **REST Countries v3.1 deprecated → yeni kurulumda country tablosu boş kalıyor.** Veri statik olduğu için runtime dış API bağımlılığı gereksiz | `application.properties` URL, DATA-01 | P0 |
| D2 | **Concurrent sync yarışı → `iso_code UNIQUE` ihlali → 500** | `CountryServiceImpl:39-44`, `ExternalApiServiceImpl:180` | Yüksek |
| D3 | **Mevcut ülkeler hiç güncellenmiyor** (sync yalnız insert) | `ExternalApiServiceImpl:180` | Orta |
| D4 | **Soft-delete tutarsız:** `findByIsoCode` `deleted_at` filtresi yok | `CountryRepository:15-16` | Orta |
| D5 | **Elle JSON üretme/ayrıştırma** (languages/borders) — virgül/tırnak bozar | `ExternalApiServiceImpl:216-224`, `CountryServiceImpl:157-167` | Orta |
| D6 | **Her listede `SELECT COUNT(*)`** + kıta filtresi bellekte + sayfalama yok | `CountryServiceImpl:39,51-58` | Orta |
| D7 | **Leading-wildcard `LOWER(x) LIKE '%..%'`** → index kullanılamıyor (mevcut `idx_countries_name` işe yaramıyor) | `CountryRepository:25-28` | Düşük-Orta |
| D8 | **UNIQUE kolonda gereksiz duplicate index** (`continents.code` + `idx_continents_code`; `countries.iso_code` + `idx_countries_iso_code`) | `V1__init.sql:20,48` | Düşük |
| D9 | **V2 migration `IF NOT EXISTS`'siz + `baseline-on-migrate=true`** → önceden kurulmuş `feed_event`'te startup başarısız | `V2__add_feed_events.sql:13`, `application.properties` | Orta |
| D10 | **Timestamp türü tutarsızlığı:** V2 `TIMESTAMPTZ`, V1 `TIMESTAMP` (tz'sız) | migration'lar | Düşük |
| D11 | **Hikari pool yapılandırması yok** (varsayılan 10) + `DB_PASSWORD` boş default → fail-fast yok | `application.properties:9-12` | Orta |
| D12 | **Audit trail yok:** kim/ne zaman değiştirdi izi yok; feed_event tablosu ölü | BE-09 | Orta |
| D13 | **Backup/DR/PITR stratejisi tanımlı değil** | infra review | Orta |
| D14 | **Veri yaşam döngüsü:** eski feed/olay için retention/arşiv yok | — | Düşük |
| D15 | **Multi-tenant izolasyonu:** N/A (tenant yok) | — | — |

## 3. PostgreSQL özgü değerlendirme

- **İyi:** `ddl-auto=validate`, Flyway, Flyway PostgreSQL modülü, parametreli JPA sorguları, `open-in-view=false`.
- **Eksik:** `pg_trgm` ile arama index'i; partial index (`WHERE deleted_at IS NULL`); CHECK constraint yok (ör. lat/lng aralığı, population >= 0); `jsonb` yerine elle TEXT JSON; bağlantı pool ayarı; statement timeout; slow query log.
- **Execution plan ölçümü:** Yapılmadı (production verisi yok; ~250 satır). Ölçüm için `EXPLAIN (ANALYZE, BUFFERS)` ve `pg_stat_statements` gerekli.

## 4. Öneriler

```sql
-- 1) Duplicate index temizliği
DROP INDEX IF EXISTS idx_continents_code;
DROP INDEX IF EXISTS idx_countries_iso_code;

-- 2) Soft-delete'a duyarlı kısmi index
CREATE INDEX idx_countries_active_name ON country (lower(name)) WHERE deleted_at IS NULL;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_countries_name_trgm ON country USING gin (lower(name) gin_trgm_ops);

-- 3) CHECK constraint örneği
ALTER TABLE country ADD CONSTRAINT chk_country_population CHECK (population IS NULL OR population >= 0);
```

- **Ülke verisini Flyway seed migration'a al** (DATA-01): runtime restcountries bağımlılığı kalkar, boş DB sorunu biter, veri git'te sürümlenir.
- **`V2`'yi idempotent yap** (`CREATE TABLE IF NOT EXISTS`) veya baseline'ı devre dışı bırak.
- **Hikari pool:** `spring.datasource.hikari.maximum-pool-size=${DB_POOL_MAX:10}`, `minimum-idle`, `connection-timeout` explicit.
- **Fail-fast:** `DB_PASSWORD` boşsa başlamayı reddet (`@ConfigurationProperties` + `@NotBlank`).
- **Audit:** `feed_event`'i ya gerçekten kullan (feed önbelleği/olay logu) ya kaldır (BE-09).
- **Backup:** pg_dump cron + haftalık harici kopya + restore testi (M7).

## 5. Sonuç

Veri katmanı **küçük ve temiz**, ama **runtime dış API'ye bağımlı**, sync'i yarış koşullu ve kısıt/index disiplini zayıf. En yüksek değerli hamle: **ülke verisini seed migration'a taşımak** — tek hamlede DATA-01, BE-04, BE-10, BE-11, D2, D3 çözülür. Veritabanı puanı: **5/10**.
