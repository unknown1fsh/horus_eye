# Horus Eye — Önceliklendirilmiş Backlog

**Tarih:** 2026-12-16 · **Puanlama modeli:**
`Priority Score = ((User Impact×3) + (Business Value×2) + (Technical Risk Reduction×3) + (Strategic Value×2)) × (Confidence/5) ÷ Development Effort`
(UI/BV/TRR/SV/C/E: 1–5; kritik güvenlik/veri kaybı/blocker'lar puanlamadan bağımsız P0)

Her madde bir GitHub issue'suna karşılık gelir. ID'ler `GITHUB_ISSUE_REGISTRY.md` ile eşleşir.

---

## M0 — Critical Stabilization (P0)

| ID | Başlık | Tür | Alan | Efor | UI | BV | TRR | SV | C | Puan | Kaynak |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| A01 | CI workflow'ları `master` dalına bağla | Bug | devops | XS | 3 | 3 | 5 | 3 | 5 | 52.1 | OPS-01 |
| A02 | Repo köküne `.dockerignore` ekle (secret sızmasını engelle) | Security | infrastructure | XS | 2 | 2 | 5 | 3 | 5 | 46.3 | infra yeni |
| A03 | Equibles API anahtarını rotate et | Security | security | XS | 2 | 2 | 5 | 4 | 5 | 49.2 | EQ-01 |
| A04 | Dev akışını düzelt: Postgres/Redis portlarını publish et | Bug | infrastructure | XS | 4 | 3 | 5 | 3 | 5 | 54.6 | infra yeni |
| A05 | `strip-geojson.mjs` idempotent yap + `build_cities_db.py` yolu düzelt | Bug | infrastructure | S | 2 | 2 | 5 | 2 | 5 | 25.4 | infra yeni |
| A06 | Ülke verisini Flyway seed migration'a taşı (REST Countries v3.1 emekli) | Bug | database | L | 5 | 4 | 5 | 4 | 4 | 17.5 | DATA-01 |
| A07 | Temel koruma: hız sınırı + SSE bağlantı limiti + Swagger kapat | Security | security | M | 4 | 3 | 5 | 4 | 5 | 23.0 | SEC-01/09/07 |
| A08 | Simüle/sahte veriyi kaldır veya belirgin "simülasyon" olarak ayır | Bug | business-logic | M | 4 | 4 | 4 | 5 | 4 | 18.2 | DATA-03/05/06 |
| A09 | Küre render döngüsünü zone dışına al + frame başına şehir sıralamayı kaldır | Bug | performance | M | 5 | 3 | 4 | 3 | 4 | 16.3 | FE-01+yeni |
| A10 | Küre destroy'da listener + sahne/texture dispose | Bug | performance | S | 4 | 3 | 4 | 2 | 5 | 36.3 | FE-02 |

## M1 — Technical Foundation (P1)

| ID | Başlık | Tür | Alan | Efor | UI | BV | TRR | SV | C | Puan | Kaynak |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| B01 | `updateLod` geometry churn'ü kaldır (unit geometry + scale) | Performance | performance | M | 4 | 2 | 3 | 2 | 4 | 12.3 | frontend yeni |
| B02 | Kamera katmanı: kapalıyken mesh kurma, opacity'de rebuild etme | Performance | performance | M | 3 | 3 | 3 | 2 | 4 | 12.3 | frontend yeni |
| B03 | 10m LOD'u ana thread dışına al / önbellekle | Performance | performance | M | 4 | 3 | 3 | 2 | 3 | 9.5 | FE-11 |
| B04 | City label texture sızıntısı + çift `cities.json` yüklemesi | Bug | performance | M | 3 | 2 | 4 | 2 | 4 | 13.2 | frontend yeni |
| B05 | OnPush + tek saat servisi + saf t-pipe | Performance | frontend | M | 3 | 2 | 4 | 2 | 4 | 13.2 | FE-01 |
| B06 | `PollingFeed<T>` taban sınıfı + abort'te loading stuck düzelt | Refactor | frontend | M | 3 | 2 | 4 | 3 | 5 | 17.3 | FE-05 |
| B07 | EnterpriseDataService: hata eski veriyi silmesin + tipli + iptal | Bug | frontend | S | 5 | 3 | 3 | 2 | 5 | 44.2 | FE-03/06 |
| B08 | Ülke detay hatasında önceki veriyi temizle + re-entrancy guard | Bug | frontend | S | 4 | 2 | 3 | 1 | 5 | 33.1 | frontend yeni |
| B09 | SSE stream sahipliğini shell'e taşı (yanlış DISCONNECTED) | Bug | frontend | S | 4 | 2 | 3 | 2 | 5 | 36.3 | UX-02 |
| B10 | Feed proxy: Redis cache + 502 + `probe()` + `FeedCacheService` kullan | Bug | backend | M | 5 | 4 | 5 | 3 | 5 | 25.3 | BE-01/02/09 |
| B11 | Hata kodu eşlemesi 400/404/500 + hata kodu sözleşmesi | Bug | backend | S | 4 | 3 | 4 | 2 | 5 | 44.2 | BE-03/15 |
| B12 | Single-flight cache + scheduler'lı arka plan yenileme | Technical Debt | backend | L | 4 | 3 | 5 | 4 | 4 | 15.2 | BE-05/06/EQ-02 |
| B13 | Equibles kenar durumları: rate-limit clamp, kısmi başarı, satır doğrulama, TTL env | Bug | backend | S | 4 | 3 | 4 | 2 | 5 | 44.2 | diff review |
| B14 | Tüm veri yanıtlarına `asOf/stale/source` zarfı | Enhancement | backend | M | 5 | 4 | 4 | 4 | 4 | 20.5 | DATA-07 |
| B15 | Veri doğruluğu: forex LIVE rozeti, CVE sıralama, bulut truncation, GDELT 2.0 | Bug | backend | M | 4 | 4 | 3 | 3 | 4 | 16.5 | DATA-04/09/11/12 |
| B16 | OpenSky kotası: sunucu cache, bbox, OAuth, katman kapalıyken durdur | Performance | backend | M | 4 | 4 | 4 | 3 | 4 | 19.7 | DATA-08 |
| B17 | nginx güvenlik başlıkları + gzip + SSE location + CORS duplicate kaldır | Security | infrastructure | S | 4 | 3 | 5 | 4 | 5 | 52.1 | SEC-03/05, OPS-04/05 |
| B18 | Docker hardening: non-root, port, resource limit, env iletimi, pinned image | Security | infrastructure | M | 3 | 2 | 5 | 3 | 5 | 22.0 | OPS-03 + infra |
| B19 | Toolchain: Java 21, Spring Boot 3.5, npm audit fix, ESLint CI kapısı | Technical Debt | devops | S | 3 | 2 | 5 | 3 | 5 | 46.3 | OPS-06/07/02, SEC-02 |
| B20 | Test altyapısı: Testcontainers integration, println testlerini düzelt, coverage | Testing | testing | M | 2 | 2 | 5 | 4 | 5 | 21.3 | QA-02/03/04 |
| B21 | DB hijyeni: V2 idempotent, duplicate index, Hikari, fail-fast, soft-delete, Jackson JSON | Technical Debt | database | M | 2 | 2 | 4 | 2 | 5 | 15.2 | D4/5/8/9/11 |
| B22 | Repo hijyeni: LICENSE, backend.err, README drift, Dependabot | Documentation | devops | XS | 1 | 1 | 2 | 3 | 5 | 16.0 | OPS-12/13 |

## M2 — Functional Excellence (P1/P2)

| ID | Başlık | Tür | Alan | Efor | UI | BV | TRR | SV | C | Puan | Kaynak |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| C01 | Watchlist / kullanıcı sembol seçimi | Feature | frontend | M | 5 | 5 | 2 | 4 | 4 | 17.3 | EQ-04 |
| C02 | CSV/PDF export | Feature | reporting | M | 4 | 4 | 2 | 4 | 4 | 14.4 | feature gap |
| C03 | Finans çevirici simetri + getiri eğrisi ekseni/etiket/FRED rozeti | Bug | business-logic | S | 3 | 2 | 2 | 1 | 5 | 26.1 | UX-14 + diff |
| C04 | Arama performansı: normalize index + Map lookup | Enhancement | performance | S | 3 | 1 | 3 | 1 | 5 | 26.1 | frontend yeni |

## M3 — User Experience (P1/P2)

| ID | Başlık | Tür | Alan | Efor | UI | BV | TRR | SV | C | Puan | Kaynak |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| D01 | Mobil düzen: kart üst üste binme, panel gizlenmesi | Bug | ui-ux | M | 5 | 3 | 3 | 3 | 5 | 23.0 | UX-01/04 |
| D02 | Erişilebilirlik: etiket, focus-visible, focus trap, aria, dokunma hedefi | Enhancement | ui-ux | M | 4 | 2 | 3 | 2 | 4 | 12.3 | UX-03/10/12 |
| D03 | i18n tamamlama + `lang` güncelleme + locale sayı formatı | Bug | ui-ux | M | 4 | 3 | 3 | 3 | 4 | 14.4 | UX-05/06/07 |
| D04 | Design token + tema tüm panolarda + paylaşılan kart bileşenleri | Refactor | ui-ux | M | 3 | 2 | 3 | 2 | 4 | 12.3 | UX-08, FE-10 |
| D05 | UX cila: hata metinleri, reduced-motion, font self-host, meta/OG | Enhancement | ui-ux | M | 3 | 2 | 2 | 2 | 4 | 9.5 | UX-09..17 |

## M4 — Competitive Features

| ID | Başlık | Tür | Alan | Efor | UI | BV | TRR | SV | C | Puan | Kaynak |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| E01 | Türkiye veri katmanı (BIST/TCMB/EVDS + TR olayları) — Spike + uygulama | Feature | integrations | L | 5 | 5 | 2 | 5 | 3 | 9.9 | inovasyon I-2 |
| E02 | Açıklanabilir uyarı motoru + e-posta/webhook | Feature | business-logic | L | 5 | 5 | 3 | 4 | 3 | 10.9 | inovasyon I-4 |
| E03 | REST/MCP API + anahtar yönetimi + kota | Feature | integrations | L | 4 | 5 | 2 | 4 | 3 | 9.3 | feature gap |
| E04 | Canlı emtia verisi | Feature | integrations | M | 4 | 4 | 2 | 3 | 3 | 9.5 | DATA-05/EQ-03 |
| E05 | GlobeViewer'ı katman renderer'larına böl + sayfa şablonlarını ayır | Refactor | architecture | XL | 2 | 2 | 4 | 3 | 4 | 6.5 | FE-04 |
| E06 | Kamera manifesti: HTTPS/kalite filtresi + allowlist | Bug | security | M | 3 | 2 | 3 | 2 | 4 | 12.3 | SEC-08 |

## M5 — Commercial Readiness

| ID | Başlık | Tür | Alan | Efor | UI | BV | TRR | SV | C | Puan | Kaynak |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| F01 | Kimlik doğrulama + kullanıcı hesabı (Spring Security) | Feature | authentication | L | 4 | 5 | 4 | 5 | 4 | 12.2 | SaaS gap |
| F02 | Plan/abonelik/ödeme + kullanım ölçümü | Feature | business-logic | L | 4 | 5 | 3 | 5 | 3 | 10.2 | monetization |
| F03 | Tenant şeması (RLS) + RBAC | Feature | multi-tenancy | L | 3 | 4 | 4 | 4 | 3 | 8.7 | SaaS gap |
| F04 | Yasal sayfalar: gizlilik, kullanım şartları, KVKK aydınlatma | Documentation | business-logic | S | 2 | 2 | 2 | 3 | 5 | 26.1 | legal |

## M6 — Innovation & AI

| ID | Başlık | Tür | Alan | Efor | UI | BV | TRR | SV | C | Puan | Kaynak |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| G01 | Anomali tespiti + akıllı alert (AI'siz, istatistiksel) | Feature | ai | M | 4 | 4 | 2 | 4 | 4 | 14.4 | inovasyon I-4/AI-3 |
| G02 | AI brifing / analyst (cite-or-refuse + fallback) | Feature | ai | L | 4 | 5 | 1 | 5 | 3 | 8.1 | AI-2/6 |

## M7 — Production & Growth

| ID | Başlık | Tür | Alan | Efor | UI | BV | TRR | SV | C | Puan | Kaynak |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| H01 | Gözlemlenebilirlik: metrik, yapılandırılmış log, alert, kaynak sağlık panosu | Infrastructure | devops | M | 2 | 3 | 4 | 4 | 4 | 15.2 | OPS-11 |
| H02 | Backup/DR: pg_dump cron + offsite + restore testi | Infrastructure | devops | S | 2 | 2 | 5 | 4 | 5 | 52.1 | D13 |
| H03 | Playwright E2E duman + temel yük testi | Testing | testing | M | 2 | 2 | 4 | 3 | 4 | 12.3 | QA-05 |
| H04 | Tauri masaüstü araştırması (Spike) | Research | architecture | M | 2 | 3 | 1 | 3 | 3 | 4.2 | roadmap Faz 11 |

---

## Özet istatistik

| Milestone | Issue sayısı | Toplam efor |
|---|---:|---|
| M0 | 10 | ~3.5 hafta |
| M1 | 22 | ~8 hafta |
| M2 | 4 | ~1.5 hafta |
| M3 | 5 | ~2 hafta |
| M4 | 6 | ~5 hafta |
| M5 | 4 | ~4 hafta |
| M6 | 2 | ~1.5 hafta |
| M7 | 4 | ~2 hafta |
| **Toplam** | **57** | **~28 hafta (tek dev, kabaca 7 ay)** |
