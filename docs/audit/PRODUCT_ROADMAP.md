# Horus Eye — Stratejik Ürün Yol Haritası (Product Roadmap)

**Tarih:** 2026-12-16 · **Kapasite varsayımı:** 1 geliştirici + AI destekli; haftada ~25–35 saat
**Milestone'lar:** M0–M7 (GitHub'da oluşturuldu) · **Tarihler değil, bağımlılık ve kapsam taahhüdü vardır**

---

## M0 — Critical Stabilization (1–1.5 hafta)

**Amaç:** Sistemin çökmesini/veri bozulmasını engelleyen P0'ları kapatmak.
**Kapsam:** A01–A10 (CI branch, .dockerignore, key rotasyon, dev akışı, strip-geojson, ülke seed migration, temel koruma [hız sınırı + SSE limiti + Swagger kapatma], simüle veri temizliği, küre render döngüsü, küre dispose).
**Bağımlılık:** Yok.
**Çıktı/DoD:** CI yeşil; temiz DB'den tam açılış; küre 10 dk stabil; sahte veri etiketli/kaldırılmış; secret context'te yok.
**Go/No-Go:** Yukarıdaki preview kriterleri karşılanınca private preview.
**Risk:** Ülke seed migration kapsamı (veri boyutu) — L efor.

## M1 — Technical Foundation (3–4 hafta)

**Amaç:** Veri güveni, performans, hata kontratı, altyapı ve test temeli.
**Kapsam:** B01–B17 (küre perf borcu, OnPush/clock, veri zarfı, feed proxy/cache/502, error codes, single-flight + scheduler, Equibles kenar durumları, feed veri doğruluğu + kota, güvenlik başlıkları/CORS/nginx, docker hardening, dependency/toolchain, QA Testcontainers + coverage, DB temizliği + repo hijyeni).
**Bağımlılık:** M0.
**DoD:** Tüm P1'ler kapalı; integration testleri CI'da; `asOf/stale` tüm panolarda; küre idle CPU belirgin düşük (ölçülür).
**Risk:** Scheduler refactor'u veri akışını bozabilir → önce test.

## M2 — Functional Excellence (3–4 hafta)

**Amaç:** Çekirdek üründe eksik fonksiyonlar.
**Kapsam:** C01 watchlist/sembol seçimi, C02 CSV/PDF export, C03 çevirici simetrisi + getiri eğrisi ekseni/FRED rozeti düzeltmeleri.
**Bağımlılık:** M1.
**DoD:** Kullanıcı kendi listesini oluşturabiliyor; temel rapor indirilebiliyor.

## M3 — User Experience (2–3 hafta)

**Amaç:** Mobil, erişilebilirlik, i18n ve tasarım sistemi.
**Kapsam:** D01 mobil düzen (UX-01/04), D02 erişilebilirlik (UX-03/12/13, focus trap, klavye), D03 i18n tamamlama + `lang` + sayı formatı, D04 design token + tema tüm panolar + paylaşılan bileşenler.
**Bağımlılık:** M1 (design token M2'den bağımsız).
**DoD:** 375px'te okunur; axe kritik 0; TR/EN eksiksiz; tema tüm panolarda.

## M4 — Competitive Features (3–4 hafta)

**Amaç:** Farklılaşma + tutundurma.
**Kapsam:** E01 Türkiye veri katmanı (BIST/TCMB/TR olay), E02 açıklanabilir uyarı motoru + e-posta/webhook, E03 MCP/REST API, E04 canlı emtia verisi.
**Bağımlılık:** M1 (veri zarfı altyapısı), M2 (watchlist alert hedefi).
**DoD:** En az 2 farklılaşma özelliği canlı; TR veri kartı çalışır; API anahtarı + kota.
**Risk:** Dış veri kaynağı erişim/ToS (E01) → önce Research/Spike.

## M5 — Commercial Readiness (4–6 hafta)

**Amaç:** Gelir altyapısı.
**Kapsam:** F01 auth + kullanıcı hesabı (Spring Security), F02 plan/ödeme/kullanım ölçümü (Stripe veya iyzico), F03 tenant şeması + RBAC, F04 yasal sayfalar (gizlilik, kullanım şartları, KVKK).
**Bağımlılık:** M4'teki Pro değeri (alert/export/watchlist).
**DoD:** Kayıt → ödeme → Pro özellik erişimi uçtan uca çalışır; hesap silme/export var.
**Risk:** Ödeme entegrasyonu hukuki/vergi; tek dev için en yüksek karmaşıklık.

## M6 — Innovation & AI (4–6 hafta)

**Amaç:** AI destekli özgün farklılaşma.
**Kapsam:** G01 anomali tespiti (AI'siz, istatistiksel), G02 AI brifing / analyst (RAG, cite-or-refuse, fallback).
**Bağımlılık:** M4 veri altyapısı; maliyet ölçümü.
**DoD:** Anomali uyarıları kaynak atıflı; AI çıktıları hallüsine edilmediğinde iddia etmiyor.

## M7 — Production & Growth (sürekli)

**Amaç:** Operasyon, güven, büyüme.
**Kapsam:** H01 gözlemlenebilirlik (metrik/log/alert + kaynak sağlık panosu), H02 backup/DR + restore testi, H03 Playwright E2E + temel yük testi, H04 Tauri desktop araştırması (P4).
**Bağımlılık:** M5.
**DoD:** Uptime/alert kurulu; geri yükleme test edilmiş; E2E CI'da.

---

## Bağımlılık haritası (özet)

```
M0 ──▶ M1 ──▶ M2 ──▶ M4 ──▶ M5 ──▶ M7
        │       └────────────▶ M6
        └──▶ M3
```

## İlk 7 / 30 / 60 / 90 gün

| Süre | Hedef | Çıktı |
|---|---|---|
| **7 gün** | M0 | CI çalışır, temiz DB açılışı, küre stabil, secret güvenli |
| **30 gün** | M1'in %70'i | Veri zarfı, feed proxy/cache, hata kodları, ilk integration testleri |
| **60 gün** | M1 bitiş + M2 + M3 başlangıcı | Public beta adayı; watchlist/export; mobil/i18n |
| **90 gün** | M3 bitiş + M4 başlangıcı | TR katmanı / alert tasarımı; ilk ticari hazırlık |
