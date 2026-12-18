# Horus Eye — Rakip Analizi (Competitive Analysis)

**Tarih:** 2026-12-16 (kaynaklar 2026-12-02/16 itibarıyla)
**Araştırma kaynakları:** worldmonitor.app (ana sayfa + `/compare/best-geopolitical-risk-dashboards/`), earthianai.com, g2.com, recordedfuture.com, underdefense.com, worldmetrics.org, AWS Marketplace listeleri

> Not: Rakip fiyatları/özellikleri kamuya açık kaynaklardan 2026-12-02 tarihinde doğrulanmıştır. İç mimarileri hakkında kesin iddia yoktur; sahada doğrulanmamış hücreler "yayımlanmamış" olarak işaretlidir.

---

## 1. Pazar kategorisi tanımı

**Kategori:** "Geopolitical risk intelligence / global situational awareness dashboard" — kamuya açık veri kaynaklarını birleştirip harita/panel üzerinde sunan ve karar desteği veren platformlar.

## 2. Rakip haritası (8 nitelikli platform)

### 2.1 Doğrudan & en tehlikeli rakip: World Monitor (`worldmonitor.app`)
- **Konum:** Ücretsiz, kayıt gerektirmeyen, AGPL-3.0 açık kaynak (GitHub), 2M+ kullanıcı, WIRED/Atlantic/El País basını.
- **Ölçek:** 63 harita katmanı, 990 haber/OSINT feed, 1.395 atfedilmiş sağlayıcı, 13 chokepoint AIS, 98 denizaltı kablosu, 159 boru hattı/LNG, 469 AI data center, 31 canlı istikrar endeksi, 170 dayanıklılık sıralaması, 100 MCP aracı, 630 komut (⌘K), 28 dil.
- **Özellikler:** Country Instability Index, correlation engine, AI analyst (Pro), scenario engine, scheduled digest (Slack/Teams/Discord/Telegram/email/webhook), Route Explorer, orbital watch (SGP4), GPS jamming, floating AI analyst, Tauri desktop uygulama.
- **Pricing:** Free $0 (kayıt yok), Pro $39.99/ay (birey), Pro Business $49.99/ay (ticari + CSV/JSON/PDF export), API Starter $99.99/ay (REST + SDK, 1.000 req/gün, 60/min), API Business $299.99/ay (redistribution, 10.000 req/gün), Enterprise (sales-led).
- **Güçlü:** Ücretsiz dashboard, açık kaynak (self-host mümkün), MCP/API, çok geniş veri, basın etkisi, yayımlanmış self-serve fiyat.
- **Zayıf:** Analist masası yok, SLA yok, seyahat güvenliği/evacuation yok, ACLED yok (UCDP+GDELT kullanıyor), Resilience katmanı sadece Pro.

### 2.2 Dataminr
- **Konum:** Kurumsal real-time alerting, proprietary public+social veri.
- **Pricing:** Liste yok; AWS Marketplace Pulse Team tier $65.000/12 ay (Corporate/Brand/Cyber ayrı); Vendr medyan $22.000/yıl (aralık $15k–$62,5k).
- **Güçlü:** Gerçek zamanlı alert, %99 aylık SLA sözleşmesi, REST API enterprise'da.
- **Zayıf:** Free tier yok, self-serve yok, fiyat şeffaf değil, MCP doğrulanmamış.

### 2.3 Recorded Future
- **Konum:** Kurumsal tehdit istihbaratı — siber + fiziksel + jeopolitik + seyahat.
- **Pricing:** Liste yok; Vendr medyan $72.703/yıl (48 alım); G-Cloud 15: Jeopolitik modül £135.000/yıl (5 kullanıcı), ek kullanıcı £21.600.
- **Güçlü:** Derin tehdit istihbaratı, REST API + hosted MCP (Eylül 2026'dan), free browser extension, G-Cloud sandbox.
- **Zayıf:** Pahalı, enterprise satış döngüsü, kaynaklar tek tek listelenmiyor.

### 2.4 Seerist
- **Konum:** Analist ekipleri için jeopolitik/güvenlik risk analizi.
- **Pricing:** AWS Marketplace $75.000/yıl (5 named user, min).
- **Güçlü:** Sabit marketplace fiyatı/km kullanıcı; REST + SSE dokümante.
- **Zayıf:** 5 kullanıcı min, free tier yok, tek analist için erişilemez, latency/source/kaynak derinliği yayımlanmamış.

### 2.5 Crisis24
- **Konum:** Seyahat risk + duty-of-care assistance (24/7 analist masası + sahada müdahale).
- **Pricing:** Yok (enterprise-negotiated).
- **Güçlü:** 24/7 analist + saha assistance, REST API developer portal.
- **Zayıf:** Fiyat şeffaf değil, free trial yok, açık kaynak değil, MCP doğrulanmamış.

### 2.6 Factal
- **Konum:** Haber odaları ve NGO'lar için canlı olay verisi, takım başına flat ücret (sınırsız kullanıcı).
- **Pricing:** Yayımlanmamış; 30 gün free trial, uygun hayat-kurtaran NGO'lara ücretsiz; tarihsel veri 2018'e kadar.
- **Güçlü:** Flat fee = sınırsız kullanıcı, NGO free, derin tarih.
- **Zayıf:** Fiyat yayımlanmamış, kaynak listesi/latency yayımlanmamış, çok-alanlı pano yok.

### 2.7 Liveuamap
- **Konum:** Çatışma/olay odaklı canlı haber haritası (Protesto, afet, hava dahil).
- **Pricing:** Free (reklamlı, kayıt yok), PRO $7/ay, reklamsız $9.54/6 ay, API Pro $150/ay (200 req/gün), Enterprise $1.000/ay'dan (1.500 req/gün).
- **Güçlü:** En ucuz ücretli katman, tanınmış bölgesel harita varyantları, self-serve API.
- **Zayıf:** Çatışma-odaklı, AIS/havacılık/piyasa/altyapı katmanı yok, API/$ daha düşük değer.

### 2.8 Off-Nadir Delta
- **Konum:** Uydu kanıtı bağlı coğrafi-olay istihbaratı (Sentinel-1/2, NISAR, VIIRS).
- **Pricing:** Free $0 (200 token/ay, ticari değil), Starter $19/ay (1.000 token), Pro $59/ay (10.000 token, ticari), Business $199/ay (3 koltuk, ek $49/ay).
- **Güçlü:** Tüm planlarda REST API + hosted MCP (free dahil), kaynak listesi açık, uydu elimizde.
- **Zayıf:** Free/Starter kişisel/ticari değil; çok-alanlı pano değil.

---

## 3. Competitive Feature Matrix

| Feature | Horus Eye | Rakipler | Sektör standardı | User value | Biz. value | Teknik uygulanabilirlik | Efor | Op. maliyet | Risk | Öncelik | Karar |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 3D küre deneyimi | ✅ Güçlü | Çoğu 2D harita | 2D harita + 3D bazıları | 5 | 4 | Yüksek | S | Düşük | Orta (perf) | P1 | **INNOVATE** (kaliteyi koru) |
| Çok panolu dashboard | ✅ 4 pano | WM 6, diğer 1-2 | 3-6 pano | 4 | 4 | Yüksek | S | Düşük | Düşük | P2 | **ADOPT** |
| Ülke istikrar/risk endeksi | ❌ | WM (31 canlı), RF, Dataminr | Var | 5 | 5 | Orta | L | Orta | Orta | P2 | **ADAPT** (kendi metodolojin) |
| Deniz koridoru / chokepoint AIS | ❌ | WM (13), bazıları | Var | 5 | 5 | Orta | L | Orta (AISStream) | Orta | P3 | **DEFER** |
| Hava trafiği (OpenSky) | ✅ | WM, bazıları | Var | 4 | 4 | Yüksek | S | Düşük | Kota | P1 | **ADOPT** (cache'le) |
| Uydu takibi / orbital | ❌ (sadece ISS) | WM orbital watch | Kısmi | 3 | 3 | Orta | M | Düşük | Düşük | P3 | **DEFER** |
| Deprem/afet | ✅ | WM, herkes | Var | 4 | 3 | Yüksek | S | Düşük | Düşük | P1 | **ADOPT** |
| Tema (dark/light) | 🟡 kısmi | WM (var) | Var | 3 | 2 | Yüksek | S | Düşük | Düşük | P2 | **ADOPT** |
| Çoklu dil (i18n) | 🟡 2 dil kısmi | WM 28 dil | 3-10 | 4 | 4 | Yüksek | M | Düşük | Düşük | P1 | **ADOPT** |
| TR/yerel veri (BIST/TCMB) | ❌ | Yok | Yok | 5 | 5 | Yüksek | M | Düşük | Düşük | P1 | **INNOVATE** (farklılaşma) |
| Finans/makro panosu | ✅ (Equibles) | WM markets, RF | Var | 5 | 5 | Yüksek | M | Orta (Equibles 100/gün) | Kota | P1 | **ADOPT** |
| Emtia canlı | ❌ (statik) | WM (oil/gold/grains) | Var | 4 | 4 | Orta | M | Orta | Orta | P2 | **ADAPT** (ayrı kaynak) |
| Tech/CVE + bulut durumu | 🟡 | WM cyber, RF | Var | 4 | 4 | Yüksek | S | Düşük | Düşük | P2 | **ADOPT** |
| AI analyst / brief | ❌ | WM Pro, RF | Yükselen | 4 | 5 | Orta | L | Orta (token) | Hallucination | P3 | **DEFER** (M6) |
| MCP server / REST API | ❌ | WM (100 MCP), Off-Nadir (her plan) | Yeni standart | 4 | 5 | Orta | M | Düşük | Orta | P2 | **ADAPT** (M4) |
| Scheduled digest / alert | ❌ | WM (Slack/Teams/email/webhook) | Var | 5 | 5 | Orta | M | Düşük | Düşük | P2 | **ADAPT** (M4) |
| Export (CSV/PDF) | ❌ | WM Pro Business, RF | Var | 4 | 4 | Yüksek | S | Düşük | Düşük | P2 | **ADOPT** (M4) |
| Watchlist / özelleştirme | ❌ | WM (watchlists) | Var | 4 | 4 | Yüksek | S | Düşük | Düşük | P2 | **ADOPT** (M4) |
| Auth + plan + ödeme | ❌ | Hepsi var | Zorunlu | 4 | 5 | Yüksek | L | Düşük | Orta | P1 | **ADOPT** (M5) |
| Self-host / on-prem | ✅ (Docker) | WM AGPL self-host | Kısmi | 4 | 5 | Yüksek | S | Düşük | Düşük | P1 | **INNOVATE** (kurumsal satış kolu) |
| Mobil uygulama | ❌ | WM (desktop/TV), bazıları | Kısmi | 3 | 3 | Orta | L | Orta | Yüksek | P4 | **DEFER** |
| Desktop (Tauri) | 📋 | WM (Tauri) | Kısmi | 2 | 3 | Orta | L | Düşük | Orta | P4 | **DEFER** (M7+) |
| 63+ katman / 1.395 kaynak | ❌ | WM | WM lider | 3 | 3 | Düşük (ölçek) | XL | Yüksek | Bakım | P4 | **REJECT** (birebir yarışma) |
| 24/7 analist masası | ❌ | Dataminr, Crisis24 | Enterprise | 3 | 5 | Düşük | XL | Yüksek | — | P4 | **REJECT** |
| GPS jamming / denizaltı kablo | ❌ | WM | Kısmi | 3 | 3 | Orta | M | Orta | Düşük | P3 | **DEFER** |

**Karar dağılımı:** ADOPT 12 · ADAPT 8 · INNOVATE 3 · DEFER 6 · REJECT 2

---

## 4. Rakiplerin başarısız olduğu alanlar → farklılaşma fırsatları

1. **Veri güveni/şeffaflığı zayıf:** Rakiplerin çoğu (özellikle WM dışındakiler) kaynak atfını tek tek göstermiyor. **Horus Eye "her veri noktasında asOf + kaynak linki + stale flag" standardını ürünün imzası yapabilir.**
2. **Türkiye / yerel veri yokluğu:** Hiçbir rakip TR finans (BIST/TCMB/EVDS) ve yerel olayları kapsamıyor. **TR-first konum eksik, burada sahipsiz pazar var.**
3. **Self-host kurumsal sadeleşme:** WM AGPL açık ama 1.395 kaynakla devasa; on-prem kurumsal kullanıcı için hafif, denetlenebilir, "kendi verinizle" çalışan bir paket yok.
4. **3D küre deneyimi:** Rakiplerin neredeyse hepsi 2D düz harita; 3D, görsel etki ve sunum/wall-display kullanımında farklılaşır.
5. **Fiyat** şeffaflığı + niş: Dataminr/RF/Seerist fiyat yayımlamıyor; kübik self-serve niş paket çekici.
6. **Kurumsal SLA/analist yokluğu** WM'nin açık zayıflığı; ancak bu Horus Eye için de aynı anda ulaşılamaz — yakın vadede hedef değil.

## 5. Araştırma kaynakları

| Kaynak | URL | Erişim |
|---|---|---|
| World Monitor ana sayfa | https://www.worldmonitor.app/ | 2026-12-16 |
| World Monitor kıyaslama (8 platform, fiyatlar) | https://www.worldmonitor.app/compare/best-geopolitical-risk-dashboards/ | 2026-12-16 (yayın fiyat kontrolü 2026-12-02) |
| Liveuamap planlar/API | worldmonitor.app karşılaştırmasında atıflı | 2026-12-16 |
| Recorded Future pricing | https://www.recordedfuture.com/pricing | arama 2026-12-16 |
| Recorded Future fiyat rehberi (üçüncü taraf) | https://underdefense.com/blog/recorded-future-pricing-guide/ | arama 2026-12-16 |
| Dataminr alternatifleri (G2) | https://www.g2.com/products/dataminr/competitors/alternatives | arama 2026-12-16 |
| Geopolitical risk platformaları 2026 | https://www.earthianai.com/blog/articles/2026-11-06/best-geopolitical-events-intelligence-platforms-in-2026 | arama 2026-12-16 |

## 6. Sonuç

Horus Eye, World Monitor'ün ücretsiz + açık kaynak + 1.395 kaynaklı üstünlüğü nedeniyle **genişlik savaşını kazanılamaz**. Kazanılabilir alan: **Türkiye-odaklı niş + self-host kurumsal + veri güveni/şeffaflığı imzası + 3D deneyim**. Roadmap bu yöne revize edilmelidir.
