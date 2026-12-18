# Horus Eye — İnovasyon ve Farklılaşma Önerileri (Innovation Proposals)

**Rol:** AI & Innovation Specialist · **Tarih:** 2026-12-16

> Her fikir somut bir problem veya ürün fırsatına bağlıdır. Gerçek kullanıcı değeri üretmeyenler backlog'a alınmadı.

---

## 1. Fikir tablosu

| # | Konsept | Çözdüğü problem | Hedef kullanıcı | Farklılaşma | Ticari potansiyel | Teknik uygulama | Efor | Op. maliyet | MVP kapsamı | Başarı metriği | Risk |
|---|---|---|---|---|---|---|---|---|---|---|---|
| I-1 | **Veri Güveni Damgası** — her veri noktasında kaynak + asOf + stale + "doğrula" linki; global güven skoru | Kaynağı belirsiz veriye güvenilmez; rakipler atfı kısmi verir | Analist, kurumsal | **Yüksek** — imza özellik | Orta (güven → dönüşüm) | Yüksek | M | Düşük | Tüm panolara zarf + kart rozeti + kaynak linki | Kullanıcıların %'si kaynak linkine tıklıyor; trust anketi | Düşük |
| I-2 | **Türkiye İstihbarat Katmanı** — BIST, TCMB/EVDS makro, TÜİK verileri, TR yerel olay/haberler, TR odaklı ülke ilişkileri | Hiçbir rakip TR'yi kapsamıyor | TR analist/trader/kurumsal | **Yüksek** — sahipsiz pazar | **Yüksek** | Yüksek | L | Düşük-Orta | 3 TR veri kaynağı + TR finans kartı + TR ülke paneli | TR aktif kullanıcı, dönüşüm | Veri kaynağı erişim/ToS |
| I-3 | **3D Küre "situation room" modu** — duvar ekranı, tam ekran, otomatik tur, klavye kontrolü | Mevcut 2D/3D haritalar etkileşimli ama sunum için değil | Kurumsal, medya, GSOC | **Yüksek** — deneyim | Orta-Yüksek (enterprise) | Yüksek | M | Düşük | Tam ekran + preset kameraya dönüş + otomatik döndürme | Demo/satış görüşmesi sayısı | Düşük |
| I-4 | **Açıklanabilir uyarı motoru** — kural + eşik + değişim (AI'siz); "neden uyarı?" paneli | Alert yorgunluğu; rakipler "kara kutu" AI | Trader, GSOC | Yüksek | Yüksek | Yüksek | M | Düşük | 3 kural + email/webhook + açıklama | Uyarı tıklama oranı, yanlış pozitif | Düşük |
| I-5 | **Self-host "kendi verinizle" kiti** — tek komut docker; kendi veri kaynağını ekleme (plugin) | Kurumsal veri dışarı çıkmaz; WM devasa | Kurumsal güvenlik/IT | **Yüksek** | **Yüksek** (on-prem lisans) | Orta | M | Düşük | Docker compose + plugin dosyası + rehber | On-prem kurulum sayısı | Orta (destek) |
| I-6 | **MCP + TR veri araçları** — AI ajanları için TR finans/olay araçları (self-host MCP) | AI ajanı dünyayı görmek ister; TR verisi yok | Geliştirici, AI kullanıcı | Orta-Yüksek | Orta-Yüksek | Orta | M | Düşük | 5 MCP aracı (ülke, deprem, TR makro, BIST, fiyat) | MCP çağrı/gün, API geliri | Orta (upstream) |
| I-7 | **Zaman çizelgesi (timeline) modu** — seçili ülke/bölge için olay geçmişi | "Ne zaman oldu?" sorusu cevapsız | Analist | Orta | Orta | Orta | M | Orta | 30 gün geriye deprem/uçuş/haber/timeline | Zaman çizelgesi kullanımı | Düşük |
| I-8 | **Karşılaştırma (compare) modu** — iki ülke/layer yan yana | Analiz sürtünmesi | Analist | Orta | Orta | Orta | S | Düşük | İki ülke kartı yan yana | Kullanım | Düşük |
| I-9 | **Veri kaynağı sağlık panosu (status page)** — feed sağlığı, son başarılı zaman, gecikme | Kesinti sessizce yutuluyor | Tüm kullanıcı | Orta | Orta | Yüksek | S | Düşük | 10 feed için sağlık tablosu | MTTD | Düşük |
| I-10 | **Tema/preset paylaşımı** — kullanıcı kendi pano düzenini kaydedip paylaşır | Kişiselleştirme yok | Aktif kullanıcı | Orta | Orta | Orta | M | Düşük | localStorage → kullanıcı hesabı preset | Paylaşılan preset sayısı | Düşük |
| I-11 | **"Game mode" sayaç/etkinlik widget'ı** — 90'lar oyun kültürü teması? (niş, opsiyonel) | Hedef kitle ayrımı; ürün odağını saptırabilir | Hobi | Düşük | Düşük | Düşük | S | Düşük | — | — | Odağı dağıtır → **REJECT** |
| I-12 | **AI'siz semantik haber kümeleme** — benzer haberleri grupla | Duplike haber gürültüsü | Analist | Orta | Orta | Yüksek | M | Düşük | TF-IDF/embedding kümeleme | Küme doğruluğu | Düşük |

## 2. Öncelikli ilk 3 (MVP önerisi)

1. **I-1 Veri Güveni Damgası** — en düşük maliyet, en yüksek güven etkisi, tüm panolara dokunur.
2. **I-2 Türkiye İstihbarat Katmanı** — sahipsiz pazar, farklılaşma, fiyatlama gücü.
3. **I-4 Açıklanabilir uyarı motoru** — retention + Pro plan değer önerisi.

## 3. Backlog'a alınmayanlar

I-11 (game mode), "63 katman parite", "28 dil" gibi vizyonu genişleten ama odak dışı bırakanlar backlog'a alınmadı; I-1/I-2 for Research/Spike issue olarak ayrıca planlandı.
