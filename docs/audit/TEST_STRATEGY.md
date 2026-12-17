# Horus Eye — Test Stratejisi (Quality Assurance & Test Strategy)

**Rol:** QA Lead · **Tarih:** 2026-12-16

---

## 1. Mevcut durum

| Kategori | Mevcut | Hedef |
|---|---:|---:|
| Backend `@Test` | 14 (11 gerçek assertion, 3 println smoke) | 80+ |
| Frontend spec | 2 | 30+ bileşen/servis |
| Integration (`@SpringBootTest`/Testcontainers) | 0 | Kritik akışlar |
| E2E (Playwright) | 0 (elle `verify-output/*.mjs`) | Duman akışı CI'da |
| Migration testi | 0 | V1+V2 temiz DB |
| Security testi | 0 (audit elle) | Otomatik `npm audit` + bağımlılık; manuel OWASP |
| Yük testi | 0 | Temel kapasite profili |
| Kapsam ölçümü | 0 | JaCoCo + Karma |

**Kalite barı:** `EquiblesMarketServiceImplTest` (6 test, 23 assertion). Bu seviye tüm servisler için hedeftir.

## 2. Risk bazlı test öncelikleri

| Öncelik | Alan | Neden |
|---|---|---|
| P0 | Ülke senkronizasyonu / seed migration | Boş DB kırılması (DATA-01) + yarış koşulu |
| P0 | Feed proxy cache + hata davranışı | Upstream 200 mask, kota |
| P1 | Equibles entegrasyonu kenar durumları (kısmi başarı, rate-limit header) | Kota/veri kaybı |
| P1 | LiveMarket/LiveSecurity cache single-flight + timeout | Stampede |
| P1 | GlobalExceptionHandler hata kodu eşlemesi | 500 vs 404/400 |
| P1 | Küre katman durum makinesi (abort → loading=false) | UI takılması |
| P1 | EnterpriseDataService hata olduğunda eski veriyi koruma | FE-03 |
| P1 | i18n/tarih/sayı format | UX |
| P2 | Arama (kültür/escape/performans) | Güvenlik+perf |
| P2 | Antimeridian poligon | Görsel doğruluk |
| P2 | Migration V1/V2 temiz DB + upgrade | Şema |
| P2 | Auth/yetkisiz erişim (M5 sonrası) | Güvenlik |
| P2 | Tenant izolasyon (M5 sonrası) | Güvenlik |

## 3. Araçlar

| Katman | Araç |
|---|---|
| Backend unit | JUnit 5, Mockito, AssertJ |
| Backend entegrasyon | `@SpringBootTest` + Testcontainers (Postgres), MockMvc veya REST Assured, WireMock (dış API stub) |
| Mimari kurallar | ArchUnit (controller→service→repo bağımlılık) |
| Frontend unit | Jasmine/Karma (mevcut) veya Vitest; Angular Testing Library |
| Frontend E2E | Playwright (Chromium) — duman: aç→küre→pano→arama |
| Kapsam | JaCoCo (backend), Karma coverage (frontend); eşik: kritik servis %70 |
| Güvenlik | `npm audit`, OWASP Dependency-Check (backend), Dependabot |
| Yük (opsiyonel) | k6 veya Gatling — temel senaryo |

## 4. Test piramidi hedefi

```
        E2E (Playwright)         5-10 duman
      Integration/Contract      20-30 (Testcontainers + WireMock)
   Unit (backend+frontend)      100+ (hızlı, izole)
```

## 5. CI/CD kalite kapıları (önerilen)

1. `mvn -B verify` (unit + integration Testcontainers + JaCoCo)
2. `npm ci && npm run build && npm test` (Karma headless + coverage)
3. `npm audit --omit=dev --audit-level=high`
4. `docker build` (PR'lerde de)
5. E2E duman (Playwright headless, PR'da veya merge öncesi)
6. ArchUnit mimari kuralları
7. Migration testi (temiz Postgres container)

## 6. Kritik kabul senaryoları (örnekler)

### Ülke seed / DB
- Temiz DB'de uygulama ayağa kalkar, `/countries` 200 döner (DATA-01).
- `country` tablosu boşken `/countries` boş liste değil, seed verisi döner.
- Concurrent `/countries` çağrıları unique ihlali üretmez.
- Silinmiş (`deleted_at` dolu) ülke `/countries/code/{iso}` → 404.

### Feed proxy
- Cache hit → dış çağrı yapılmaz; cache miss → 1 çağrı.
- Upstream 500 → HTTP 502 (veya `stale` veri + uyarı), 200 değil.
- Redis erişilemez → fallback çalışır, servis 500 vermez, recovery probe devreye girer.

### Equibles
- Anahtar yok → dış çağrı 0.
- VIX başarısız, prices başarılı → prices dönmeli.
- `X-RateLimit-Reset` ms/absurd → clamp, exception yok.

### Frontend
- Poll hata → veri silinmez, banner gösterilir.
- Katman kapatılınca abort → loading false.
- Dil değişimi → `documentElement.lang` güncellenir, etiketler yenilenir.
- Ülke seçimi hata → önceki ülke bilgisi kalmaz.

### Güvenlik (M5)
- Auth'suz korumalı uç → 401/403.
- Tenant A, tenant B verisini göremez.
- SSE limit aşımı → 429.

## 7. Test yazım ilkeleri

- Assertion olmayan test kabul edilmez (mevcut 3 println smoke düzeltilecek).
- Dış API'ler testte **çevrimdışı** (WireMock/stub); gerçek API key/çağrı yok.
- Test deterministik, izole, tekrar edilebilir; tarih/saat enjekte edilir.
- Coverage yüzdesi hedef değil, **kritik iş kurallarının doğrulanması** hedeftir.

## 8. İlk işler (M1)

- [ ] CI'ı `master` ile çalıştır (testleri görünür kıl)
- [ ] `EnterpriseDashboardControllerTest` println testlerini assertion'la değiştir
- [ ] Testcontainers ile ilk integration test (countries seed/endpoint)
- [ ] WireMock ile Equibles kısmi başarı testi genişlet
- [ ] GlobalExceptionHandler 400/404/500 testleri
- [ ] Frontend: `EnterpriseDataService` ve feed servis abort testleri
- [ ] JaCoCo + Karma coverage raporunu CI'a ekle
- [ ] Playwright duman E2E: dashboard yüklenir, küre ve arama çalışır
