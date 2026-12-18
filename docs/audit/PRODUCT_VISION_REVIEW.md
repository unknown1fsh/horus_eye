# Horus Eye — Ürün Vizyonu Değerlendirmesi (Product Vision Review)

**Tarih:** 2026-12-16

---

## 1. Vizyonun mevcut ifadesi

`docs/ROADMAP_WORLDMONITOR_PARITY.md` ve `README.md`'den çıkan örtük vizyon:

> "Tek ekranda, 3D dünya küresi üzerinde, jeopolitik + finans + emtia + teknoloji sinyallerini birleştiren, çok panolu, çok dilli, AI destekli bir global durumsal farkındalık platformu."

Bu vizyon **coherent ve iddialı** — ancak bugünkü ürün ile arasında büyük mesafe var.

## 2. Product-Market Fit değerlendirmesi

| Soru | Cevap | Kanıt |
|---|---|---|
| Gerçek bir problemi çözüyor mu? | **Kısmen** — açık veriyi birleştirme ihtiyacı gerçek | World Monitor 2M+ kullanıcı; kategori canlı |
| Problem yeterince önemli mi? | Analist/trader için **evet**; geniş kitle için **hayır** | Rahip pazar daha dar |
| Hedef kitle doğru belirlenmiş mi? | **Hayır — tanımsız.** README genel "herkes" diyor | `README.md` |
| Alternatifler neler? | World Monitor (ücretsiz, AGPL), Liveuamap, Dataminr, Recorded Future, Seerist, Crisis24, Factal, Off-Nadir Delta | `COMPETITIVE_ANALYSIS.md` |
| Neden bu uygulama tercih edilir? | 3D küre deneyimi + TR odak + self-host | — |
| Neden rakip tercih edilir? | Rakip 1.395 kaynak, 63 katman, AI, MCP, free tier | — |
| Benzersiz değer önerisi? | **Şu an zayıf** — "World Monitor'ün daha az kaynaklı, TR'li versiyonu" gibi görünüyor | — |
| Özellikler vizyonla uyumlu mu? | **Kısmen** — bazı özellikler (Polymarket sahte kartı, hiç yazılmayan `feed_event`) vizyondan kopuk | DATA-06, BE-09 |
| Gerçek ödeme değeri üretiliyor mu? | **Hayır henüz** — veri güveni, hesap, export, alert yok | — |

## 3. Önerilen revize vizyon (Positioning)

> **"Horus Eye — Türkiye odaklı, self-hostable, güvenilir veri etiketli (asOf/stale) jeopolitik-finansal durumsal farkındalık panosu."**

Üç sütun:
1. **GÜVEN:** Her veri grubunun kaynağı, zamanı, tazelik durumu açıkça görünür; simüle veri ile canlı veri asla karışmaz.
2. **YEREL FARK:** Türkçe-first, BIST/TCMB/EVDS, TR makro ve yerel olay katmanları, KVKK uyumlu (üçüncü taraf trafiği yok).
3. **KURUMSAL:** Docker ile on-prem/değiştirilebilir kurulum, hafif kaynak profili, kendi verinizle çalıştırılabilir.

Bu konum, doğrudan World Monitor ile "daha fazla katman" yarışına girmez; **yoğunlaşmış bir niş + self-host + güven** farkını yaratır.

## 4. Feature değer önceliklendirme

| Özellik | Kullanıcı değeri | İş değeri | Kullanım sıklığı | Teknik karmaşıklık | Bakım maliyeti | Karar |
|---|---:|---:|---:|---:|---:|---|
| 3D küre + katmanlar | 5 | 5 | 5 | 4 | 4 | **KORU (core)** |
| Ülke/şehir arama | 4 | 4 | 5 | 2 | 2 | **KORU** |
| Finance panosu (canlı) | 4 | 5 | 5 | 4 | 4 | **KORU & GÜVENLİ YAP** |
| Getiri eğrisi + makro | 4 | 4 | 4 | 3 | 3 | **KORU** |
| Emtia panosu (statik) | 2 | 2 | 3 | 3 | 2 | **KALDIR veya canlıya bağla** |
| Tech/CVE panosu | 3 | 3 | 3 | 3 | 3 | **KORU (gerçek veriyle)** |
| "Siber saldırılar" (rastgele) | 1 | 1 | 3 | 1 | 1 | **KALDIR** (itibar riski) |
| Polymarket kartı (uydurma) | 1 | 1 | 2 | 1 | 1 | **KALDIR / Gamma API'ye bağla** |
| Çevirici | 2 | 2 | 3 | 2 | 2 | **TAMAMLA** (simetrik) |
| Kamera webcam katmanı (2.401) | 2 | 3 | 2 | 4 | 4 | **KÜÇÜLT** (kalite) |
| SSE realtime | 2 | 2 | 3 | 3 | 3 | **YA KULLAN YA KALDIR** |
| Feed proxy | 4 | 4 | 5 | 3 | 3 | **KORU & CACHE'LE** |
| i18n | 3 | 4 | 5 | 2 | 2 | **TAMAMLA** |
| Tema (dark/light) | 3 | 2 | 4 | 1 | 1 | **PANO GENELİNE YAY** |
| Auth / hesap | 4 | 5 | 5 | 3 | 3 | **EKLE (M5)** |
| Alert / bildirim | 4 | 5 | 4 | 3 | 4 | **EKLE (M4)** |
| Export (CSV/PDF) | 4 | 4 | 3 | 2 | 2 | **EKLE (M4)** |
| Watchlist / sembol seçimi | 4 | 4 | 4 | 2 | 2 | **EKLE (M4)** |
| MCP / API | 3 | 5 | 3 | 3 | 4 | **EKLE (M4)** |
| AI analyst | 3 | 4 | 3 | 4 | 5 | **ERTELE (M6)** |
| Desktop Tauri | 2 | 3 | 3 | 4 | 4 | **ERTELE (M7+)** |
| 50+ harita katmanı / 65+ feed | 3 | 3 | 2 | 5 | 5 | **ERTELE / kademeli** |

## 5. Kapsam dışı bırakılması gerekenler

- **Canlı sosyal medya akışı** (platform API maliyeti/ToS riski).
- **Siber saldırı coğrafyası simülasyonu** — sahte veriyle itibar yıkıcı.
- **Hava durumu simülasyonu** — gerçek API (Open-Meteo, ücretsiz) varken uydurmak anlamsız.
- **Kamera webcam'i tam katalog** — 2.401 kaynaktan kalite/düzenli bakım maliyeti > değer.
- **Kendi LLM'inizi eğitmek** — YAGNI.
- **Mikroservis / Kafka / K8s** — mevcut ölçek için gereksiz.

## 6. İlk 5 dakika / ilk gün / ilk hafta deneyimi

| Zaman | Şu anki deneyim | Sorun |
|---|---|---|
| İlk 10 sn | 3D küre yüklenir, döner | ⚠️ Güzel; ama şehir etiketi hesabı frame başına → düşük donanımda takılır |
| İlk 1 dk | Katmanları keşfeder | ⚠️ Katmanlar paneli mobilde yarı ekran; onboarding yok |
| İlk 5 dk | Finance/Commodity/Tech'e geçer | 🔴 30 sn'de bir poll hatası tüm panoyu hata ekranına çevirir (FE-03) — güven kaybı |
| İlk başarılı işlem | Ülke tıklar ve bilgi görür | ⚠️ Ülke bilgisi TR'de; İngilizce kullanıcı yarım çeviri görür |
| İlk gün | Geri döner | ⚠️ "canlı" dediği forex düz çizgi; emtia statik → güven sarsılır |
| İlk hafta | Alışkanlık | 🔴 Kotasız OpenSky + SSE limitsiz → servis yükü; hesap yok → retention ölçülemez |

## 7. Sonuç

Ürün **güçlü bir vizyona ve etkileyici bir görsel kabuğa** sahip, fakat **konumlandırma belirsiz, veri güveni zayıf ve ticari temel yok**. Bir sonraki adım genişlemek değil, **nişi seçmek + veri dürüstlüğünü sağlamak + kullanıcı hesabı eklemek** olmalı.
