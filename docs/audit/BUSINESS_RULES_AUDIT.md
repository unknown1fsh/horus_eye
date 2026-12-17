# Horus Eye — İş Kuralları ve Fonksiyonel Davranış Denetimi (Business Rules Audit)

**Rol:** Business Analyst · **Tarih:** 2026-12-16

---

## 1. Domain tespiti

Horus Eye bir **veri görselleştirme + canlı izleme** platformudur; finansal işlem, sipariş, ödeme, abonelik gibi transactional iş mantığı **yoktur**. Bu nedenle "negatif bakiye / çift kayıt / iptal-iade" gibi klasik iş kuralları uygulanmaz (N/A). Uygulanabilir iş kuralları: **veri tazeliği, kaynak etiketleme, ülke/veri tutarlılığı, feed yaşam döngüsü, kullanıcı gözlem sınırları**.

## 2. Mevcut iş kuralları ve zayıf noktaları

| Kural | Mevcut davranış | Problem | Öneri |
|---|---|---|---|
| BR-01 Veri kaynağı etiketlenmeli | Rozetler `LIVE/EOD/SIM/REF` var ama elle string | Kaynağı kod belirliyor; kesinti durumunda rozet yanlış kalıyor | Yanıta `source`, `fetchedAt`, `stale` alanları; UI buradan türetir (DATA-07) |
| BR-02 Simüle veri açıkça ayrılmalı | Tech panosunda rastgele saldırılar "Live" başlığında; 8px `SIM` rozeti; emtia "2h ago" göreli | Sahte veri gerçekmiş gibi; itibar riski | Simülasyonu ayrı bölüm + belirgin etiket; göreli zamanı kaldır (DATA-03/05) |
| BR-03 Ülke kodu geçerli olmalı | `isoCode` doğrulanmadan dış API'ye | Geçersiz girdi 502 üretiyor | `^[A-Za-z]{2}$` + bilinmeyen → 404 (SEC-04) |
| BR-04 Ülke senkronizasyonu idempotent | Boş DB'de iki eşzamanlı istek → unique ihlali 500 | Yarış koşulu | Seed migration veya upsert + lock (DATA-01, D2) |
| BR-05 Silinmiş kayıt görünmemeli | `findByIsoCode` soft-delete görmüyor | Silinen ülke erişilebilir | `deletedAt IS NULL` filtresi (BE-13) |
| BR-06 Veri güncel tutulmalı | Sync yalnız insert; mevcut kayıtlar güncellenmez | Bayat nüfus/para birimi | Upsert (BE-11) |
| BR-07 Kota korunmalı | OpenSky her istemci 30sn; sunucu cache yok; Equibles cache bellek içi | Kota tükenmesi | Sunucu cache + scheduler + proaktif rate-limit backoff |
| BR-08 Dış servis hatası kullanıcıya yansımalı | Proxy 200 döner; Equibles sessiz boş; REST 502 | Tutarsız | Tek hata kontratı: 502/503 + `stale` veri |
| BR-09 Feed durumu tutarlı olmalı | Abort sonrası `loading` sonsuza dek true kalıyor (6 servis) | UI takılır | Abort/error'da her durumda loading=false |
| BR-10 Arama deterministik olmalı | Kültür-duyarsız case, index yok, wc escape yok | Yanlış sonuç/güvenlik | Normalize + escape + index |
| BR-11 Eşzamanlı istekler idempotent olmalı | Cache miss'lerinde stampede; OAuth/token yok | Upstream 429 | Single-flight lock (Equibles kalıbı) |
| BR-12 Veri yaşam döngüsü | Feed/olay saklanmıyor; `feed_event` ölü | Geçmiş yok, audit yok | Ya bağla ya kaldır (BE-09) |
| BR-13 Kullanıcı sınırı | SSE abone limiti yok; hız sınırı yok | DoS | Limit + rate limit (SEC-01/09) |
| BR-14 Zaman dilimi | `TIMESTAMPTZ` vs `TIMESTAMP` karışık; TR/EN format yok | Tutarsız zaman | Tek tür + ISO-8601 UTC yanıt; UI lokalize |
| BR-15 Çevirici simetrisi | TRY/EUR kaynak yok; ETH/SOL hedef yok; eksik kurda eski sonuç kalıyor | Kullanıcı yanlış sonuç görür | Simetrik liste + eksikte `—` (FE-32) |

## 3. Kritik akış senaryoları (olması gereken)

### 3.1 Finans panosu yükleme
| Senaryo | Beklenen |
|---|---|
| Happy path | Equibles cache dolu → 200, `source: equibles`, `fetchedAt`, `stale:false` |
| Alternatif | Equibles anahtarı yok → 200, `equibles.enabled=false`, boş kartlar + "veri yok" |
| Validation failure | Geçersiz sembol → hata değil, o sembol atlanır |
| Exception | VIX alt isteği 500, prices OK → **fiyatlar dönmeli**, macro `stale:true` |
| Edge case | `X-RateLimit-Reset` ms cinsinden → clamp edilmeli, servis donmamalı |
| Concurrent | 20 eşzamanlı istek → tek dış yenileme (single-flight) |
| Retry | 429/503 → exponential backoff, son iyi veriyi `stale:true` ile dön |
| Duplicate | Aynı ticker iki kez gelirse tekilleştir |
| Unauthorized | Yetkisiz kullanıcı → 401 (M5) |
| Recovery | Dış servis düzelince bir sonraki poll otomatik tazelenir |

### 3.2 Ülke arama & seçim
| Senaryo | Beklenen |
|---|---|
| Happy path | Arama sonuçları + ülke detayı gelir |
| Alternatif | Arama boş → "sonuç yok" durumu |
| Hata | Ülke detayı fetch hata → **önceki ülke verisi kalmamalı**, hata gösterilmeli |
| Concurrent | Hızlı ardışık tıklama → son tıklama kazanır (re-entrancy guard) |
| Edge | `iso` yoksa -> 404, arama 0 karakter -> tüm liste |

### 3.3 SSE akışı
| Senaryo | Beklenen |
|---|---|
| Happy path | Bağlan, heartbeat al, durum "Connected" |
| Limit | N aboneden sonra 429 |
| Kopma | Yeniden bağlanma + stale tespiti |
| Sahipsiz | World dışı sayfa → shell seviyesinde başlatılır |

## 4. Eksik iş kuralları (önerilen yeni kurallar)

1. **BR-16 — Tüm veri yanıtlarında zarf:** `{ items, source, fetchedAt, stale, error? }`. UI rozeti buradan.
2. **BR-17 — Simülasyon kilidi:** `simulated:true` alanı yoksa simüle veri gösterilemez; simüle içerik "canlı" başlık altında olamaz.
3. **BR-18 — Kota bütçesi:** Dış API bazında günlük sayısal bütçe; %80'de uyarı, %100'de cache-only.
4. **BR-19 — Graceful degradation:** Bir alt feed hata verse diğerleri etkilenmez (dataset başına try/catch).
5. **BR-20 — Tek durum makinesi:** Feed durumu `idle → loading → ready/error/stale`; `loading` kalıcı olamaz.

## 5. Finansal precision notu

Kullanıcı parası/kaydı işlenmiyor → ondalık hesaplama/rounding/audit trail gereksinimi **yok**. Ancak **getiri eğrisi/fiyat gösterimi** için:
- Fiyatlar `BigDecimal`/string olarak taşınmalı, UI'da locale-aware formatlanmalı (şu an JS float; kabul edilebilir ama yüzde/çevirici hesaplarında yuvarlama belirtilmeli).
- Çevirici sonucu eksik kurdan hesaplanmamalı (BR-15).
