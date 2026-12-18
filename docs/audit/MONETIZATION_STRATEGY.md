# Horus Eye — Para Kazanma Stratejisi (Monetization Strategy)

**Rol:** SaaS Product Consultant · **Tarih:** 2026-12-16

---

## 1. Mevcut durum

Gelir modeli **yok**: auth yok, plan yok, ödeme yok, kullanım ölçümü yok. Ürün bugün bir portföy/açık kaynak projesi olarak değerlendirilmeli.

## 2. Pazar referansları (kamuya açık, 2026-12-02)

| Ürün | Free | Giriş ücretli | API | Not |
|---|---|---|---|---|
| World Monitor | Var ($0, kayıt yok) | Pro $39.99/ay, Pro Business $49.99/ay | API Starter $99.99/ay (1.000 req/gün), API Business $299.99/ay | AGPL-3.0 self-host |
| Liveuamap | Var (reklamlı) | PRO $7/ay | API Pro $150/ay (200 req/gün) | Çatışma odaklı |
| Off-Nadir Delta | Var ($0, ticari değil) | Starter $19/ay, Pro $59/ay (ticari) | Tüm planlarda MCP | Uydu olay |
| Dataminr | Yok | Enterprise (Vendr medyan $22k/yıl) | Enterprise | Kurumsal |
| Recorded Future | Browser ext. | Enterprise (Vendr medyan ~$72.7k/yıl) | Enterprise | Kurumsal |
| Seerist | Yok | $75.000/yıl (5 kullanıcı) | Var | Kurumsal |
| Factal | NGO free / 30 gün | Takım başına flat, yayımlanmamış | Var | Haber/NGO |

## 3. Önerilen gelir modeli: freemium + self-host + API

| Plan | Fiyat (öneri) | Kapsam |
|---|---|---|
| **Community (self-host)** | $0, OSS | Tüm pano + katmanlar; kendi altyapınızda; topluluk desteği |
| **Cloud Free** | $0 | Sınırlı pano/katman, reklamsız değil veya kullanım sınırlı; kişisel |
| **Pro** | **$9–19/ay** (birey) veya **$39/ay** (WM ile hizalanmak isterseniz) | Watchlist, alert, export, uzun geçmiş, daha yüksek API/MCP |
| **Business / API** | **$99–299/ay** | Organizasyon, ticari lisans, webhook, yüksek limit |
| **On-prem Enterprise** | Yıllık teklif | Kurumsal kurulum, destek, özelleştirme |
| **White-label** | Teklif | Kurumsal yeniden markalama |

**Fiyat stratejisi gerekçesi:** Tr fiyat hassasiyeti + tek dev için düşük destek yükü. WM'nin $39.99 Pro'su ile birebir fiyat yarışına girme; **TR niş + self-host** ile ayrı fiyatlandırma kullan.

## 4. Gelir modeli karşılaştırması

| Model | Hedef müşteri | Fiyat aralığı | Gelir potansiyeli | Geliştirme maliyeti | Op. maliyet | Risk |
|---|---|---|---|---|---|---|
| Bireysel abonelik (Pro) | Analist, trader, meraklı | $9–19/ay | Orta | Orta (auth+ödeme+metering) | Düşük | Düşük dönüşüm |
| Ekip aboneliği | Küçük analiz/risk ekipleri | $49–99/ay | Orta-Yüksek | Orta | Düşük | Satış çabası |
| API/MCP abonelik | Geliştirici, AI ajanı | $99–299/ay | Orta | Orta-Yüksek | Orta (upstream kota) | Upstream ToS/kota |
| Self-host Enterprise lisans | Kurumsal güvenlik/istihbarat | Yıllık teklif | Yüksek | Yüksek (destek) | Orta | Satış döngüsü |
| White-label | Medya/ajans | Teklif | Yüksek (nokta) | Yüksek | Orta | Bakım |
| Reklam | — | — | Düşük | Düşük | — | Marka/UX zararı → **REJECT** |
| Tek seferlik sahiplik | — | — | Düşük | Düşük | Düşük | Sürdürülemez → **REJECT** |
| Marketplace komisyon | — | — | Yok | — | — | Uygunsuz → **REJECT** |

## 5. Metrik planı

| Metrik | Tanım | Hedef (ilk 6 ay) |
|---|---|---|
| Activation | Kayıt → ilk dashboard görüntüleme + 1 katman açma | %40 |
| Time to Value | Kayıttan ilk değerli eyleme | <3 dk |
| Conversion (Free→Pro) | Ödeme / aktif kullanıcı | %2–5 |
| Churn | Aylık iptal | <%5 |
| MRR/ARR | Aylık/yıllık tekrarlayan gelir | — |
| ARPU | Ortalama gelir/kullanıcı | — |
| CAC | Edinim maliyeti | — |
| LTV | Yaşam boyu değer | — |
| Gross Margin | Brüt marj (upstream maliyet sonrası) | >%70 |
| Retention (D30) | 30. gün dönen | >%25 |

## 6. Finansal senaryolar (kaba, varsayımsal)

Varsayım: Pro $15/ay (net ~$13, platform ücreti sonrası), aylık işletim maliyeti $30–100.

| Ödeme yapan müşteri | Aylık brüt | Aylık net (yaklaşık $40 maliyet) | Yıllık |
|---:|---:|---:|---:|
| 10 | $150 | ~$110 | ~$1.300/yıl |
| 100 | $1.500 | ~$1.460 | ~$17.500/yıl |
| 1.000 | $15.000 | ~$14.960 | ~$179.500/yıl |
| 10.000 | $150.000 | ~$149.960 | ~$1.8M/yıl |

**Uyarı:** Bu tablolar garanti değil; upstream API kota maliyetleri, destek yükü ve dönüşüm oranları gerçekleşmeye göre değişir. 1.000+ kullanıcıda Equibles ($/kota) ve OpenSky kotaları için ücretli plan gerekebilir.

## 7. Free/Pro özellik dağılımı (etik ve anlaşılır)

| Özellik | Free | Pro | Business |
|---|---|---|---|
| Tüm temel panolar | ✅ (sınırlı katman) | ✅ | ✅ |
| Watchlist | 1 liste | 20 liste | Sınırsız |
| Alert | — | Var | Var + webhook |
| Export | — | CSV/PDF | CSV/JSON/PDF |
| API/MCP | 5 istek/gün | 500/gün | 5.000/gün |
| Geçmiş | 7 gün | 90 gün | 1 yıl |
| Katman | 5 temel | Tümü | Tümü |
| Destek | Topluluk | E-posta | Öncelikli |
| Self-host | ✅ (OSS) | — | On-prem lisans |

## 8. İlk ödeme yapan müşteriye giden yol (gereklilik listesi)

1. **Auth + hesap** (email/OAuth), 2. **Stripe/Paddle/iyzico** ödeme + webhook, 3. **Plan/kota** kontrolü, 4. **Onboarding**, 5. **En az bir "Pro değeri"** (alert veya export veya watchlist), 6. **Kullanım şartları + gizlilik**, 7. **Basit destek kanalı** (e-posta veya GitHub).

## 9. Tavsiye

En hızlı yol: **self-host OSS görünürlüğü + Cloud Pro (alert + watchlist + export) ile küçük bir niş (TR analist/trader)**. Fiyat yarışına girmeden TR niş ve veri güveni farkıyla konumlan.
