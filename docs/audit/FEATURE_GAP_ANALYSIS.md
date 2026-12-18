# Horus Eye — Özellik Boşluğu Analizi (Feature Gap Analysis)

**Tarih:** 2026-12-16 · **Kaynak:** kod envanteri + rakip matrisi (`COMPETITIVE_ANALYSIS.md`) + roadmap

---

## 1. Bugünkü özellik seti (çekirdek)

| Alan | Var olan | Durum |
|---|---|---|
| 3D küre | Katmanlar: deprem, uçak, fırtına, yangın, ISS, GDELT, hava kalitesi, kamera, ülke işaretleri | 🟡 Kısmen çalışır (perf borç) |
| Pano | World (küre) | 🟢 |
| Pano | Finance (forex, kripto, hisse, getiri eğrisi, makro, FED, çevirici) | 🟡 |
| Pano | Commodity (statik) | 🔴 |
| Pano | Tech (CVE, bulut durumu, siber) | 🟡/🔴 |
| Arama | Ülke + şehir | 🟡 |
| i18n | TR/EN | 🟡 |
| Tema | dark/light (sadece World) | 🟡 |
| Altyapı | Docker Compose, Flyway, CI (kırık) | 🟡/🔴 |

## 2. Rakip/standart karşısında boşluklar

### 2.1 Kritik boşluklar (ürünün "eksik omurgası")
| Boşluk | Niye kritik | Karar |
|---|---|---|
| **Veri güveni zarfları** (`asOf/stale/source`) | Güven olmadan tüm canlı izleme değersiz | **P1 / ADOPT** |
| **Kimlik doğrulama + kullanıcı hesabı** | Gelir, retention, kişiselleştirme ön koşulu | **P1 / ADOPT** |
| **Simüle verinin kaldırılması/etiketlenmesi** | İtibar riski | **P0 / ADOPT** |
| **Alert / bildirim** | Kullanıcıyı geri getiren tek şey | **P1 / ADAPT** |
| **Watchlist / kişiselleştirme** | Retention | **P2 / ADOPT** |
| **Export (CSV/PDF)** | Kurumsal kullanım | **P2 / ADOPT** |
| **Kota koruması (cache/rate-limit)** | Ürün çökmeden çalışabilsin | **P0/P1** |
| **On-prem/self-host paketi** | Farklılaşma + kurumsal satış | **P1 / INNOVATE** |

### 2.2 Orta öncelikli boşluklar
| Boşluk | Karar |
|---|---|
| Ülke istikrar/risk endeksi (kendi metodolojin) | P2 / ADAPT |
| Emtia canlı verisi | P2 / ADAPT |
| TR yerel veri (BIST, TCMB/EVDS, yerel olaylar) | **P1 / INNOVATE** |
| MCP server / REST API | P2 / ADAPT (M4) |
| Deniz koridoru / AIS | P3 / DEFER |
| Grafik geçmişi / zaman serisi | P2 / ADAPT |
| Tek saat servisi / OnPush / mobil | P1/P2 (teknik) |
| Prompt/analyst AI | P3 / DEFER (M6) |

### 2.3 Bilinçli olarak yapılmayacaklar (REJECT)
| Boşluk | Gerekçe |
|---|---|
| 63 katman / 1.395 kaynak ölçeği | Tek dev için bakım maliyeti yüksek, WM ile yarışılamaz |
| 24/7 analist masası | Organizasyon gerektirir |
| 28 dil | Niş değil; 2-3 dil yeterli |
| Mobil native (şimdilik) | Web responsive öncelik |
| Kendi LLM eğitimi | YAGNI, maliyet |

## 3. Özellik olgunluk ızgarası

| Özellik | Tamamlanma | Kalite | Test | Öncelik |
|---|---|---|---|---|
| 3D küre | %85 | 🟡 | ❌ | P1 (perf) |
| Katmanlar | %80 | 🟡 | ❌ | P1 |
| Finance | %70 | 🟡 | 🟡 | P1 |
| Tech | %50 | 🔴 | ❌ | P2 |
| Commodity | %20 | 🔴 | ❌ | P2 |
| Arama | %85 | 🟡 | 🟡 | P2 |
| i18n | %60 | 🟡 | ❌ | P1 |
| Tema | %50 | 🟡 | ❌ | P2 |
| Auth | %0 | — | — | P1 |
| Alert | %0 | — | — | P1 |
| Export | %0 | — | — | P2 |
| API/MCP | %0 | — | — | P2 |

## 4. Roadmap ile uyum

`ROADMAP_WORLDMONITOR_PARITY.md` vizyonu parite hedefliyor ve **12 faz** içeriyor (multi-dashboard, plugin feed, 10 yeni feed, finance/commodity/tech, 500 RSS, 50+ katman, 20+ dil, AI analyst, Tauri, prod hardening). Bu denetim çerçevesinde önerilen revizyon:

- **Faz 1-4 (shell, plugin feed, finance, commodity):** zaten kısmen yapılmış → önce **kapat/doğrula**.
- **Faz 5-8 (50+ katman, 500 RSS, 20+ dil):** ertelenmeli / nişe göre seçici.
- **Faz 10 (AI Analyst):** M6'ya ertelenmeli.
- **Faz 11 (Tauri):** M7+.
- **Faz 12 (Prod hardening):** **şimdi M0/M1'e çekilmeli** — roadmap bu fazı sona koymuş ama önce gelmeli.

## 5. Net öneri

Ürün boşluk analizinin özü: **yeni özellikten çok, mevcut özelliklerin dürüstlüğü ve güveni eksik.** Kısa vadede özellik eklemek yerine: (1) veri zarfı, (2) simülasyon temizliği, (3) kota/cache, (4) auth, (5) TR niş verisi.
