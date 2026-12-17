# Horus Eye — Yapay Zekâ Entegrasyon Önerileri (AI Integration Proposals)

**Rol:** AI & Innovation Specialist · **Tarih:** 2026-12-16

---

## 1. İlke

AI yalnızca **gerçek kullanıcı değeri üretiyorsa** ve **maliyeti sürdürülebilirse** eklenir. Pazarlama amaçlı AI yok, "AI" etiketi için LLM yok. Önce deterministik çözümü düşün; LLM ancak dil anlama/özet/öneri gerektiriyorsa.

## 2. Değerlendirme tablosu

| # | Fikir | Çözdüğü problem | Deterministik çözüm var mı? | Token/API maliyeti | Uygulanabilirlik | Riski | Öncelik |
|---|---|---|---|---|---|---|---|
| AI-1 | **Doğal dil araması** ("Türkiye'ye 500 km'deki depremler") | Arama/katman filtreleme karmaşık | ❌ | Orta | Orta (NL→filtre) | Düşük | M6 |
| AI-2 | **AI günlük brifing** (seçili ülke/semboller) | Bilgi yoğunluğu | Kısmi | Orta | Orta | Hallucination | M6 |
| AI-3 | **Anomali tespiti** (z-score/sliding window) | Sinyal gürültüsü | ✅ (istatistiksel) | Düşük | Yüksek | Düşük | **M4 (AI'siz)** |
| AI-4 | **Akıllı alert önceliklendirme** | Alert yorgunluğu | ✅ (kural motoru) | Düşük | Yüksek | Düşük | M4 |
| AI-5 | **Semantik haber eşleştirme** (benzer olay kümeleme) | Duplike haberler | Kısmi (TF-IDF) | Düşük | Yüksek | Düşük | M4 |
| AI-6 | **AI analyst sohbeti** (MCP + RAG) | Veriye soru sorma | ❌ | Yüksek | Orta | Orta (prompt injection) | M6 |
| AI-7 | **Meet özeti / rapor üretici** (PDF brief) | Kurumsal raporlama | Kısmi (şablon) | Orta | Yüksek | Düşük | M6 |
| AI-8 | **Çeviri kalitesi** (i18n LLM) | Çeviri maliyeti | ✅ (statik sözlük) | Düşük | Yüksek | Düşük | M3 (önce sözlük) |
| AI-9 | **Öneri motoru** (ilgili ülke/layer) | Keşif | Kısmi (kural) | Düşük | Orta | Düşük | M6 |
| AI-10 | **Yerel LLM internet bağlantısız özet** | Gizlilik | — | Çok düşük (yerel) | Orta (Ollama) | Orta | M7 |

## 3. En yüksek getirili AI/otomasyon fikirleri

### AI-3/4 — Anomali tespiti + akıllı alert (AI'siz, M4)
- **Konsept:** Feed sinyallerinde (deprem yoğunluğu, uçuş anomalileri, CVE artışı, fiyat hareketi) rolling z-score / eşik tabanlı anomali; kural motoruyla önceliklendirme.
- **Değer:** Kullanıcı tüm veriyi izlemek zorunda kalmaz, "bu önemli" sinyali alır.
- **Farklılaşma:** WM'nin alert'ine benzer; ama *açıklanabilir* kural + kaynak atfı farkı.
- **Maliyet:** Düşük (saf backend hesap + Redis sayaç).
- **MVP:** 3 kural (deprem M≥6 ülke bazlı, fiyat %5 günlük hareket, CVE critical artışı) → email/webhook.

### AI-2 — AI brifing (M6)
- **Konsept:** Seçili ülke/sembol için son 24 saatin kaynak-atıflı 5 maddelik özet.
- **Girdi:** Yalnız mevcut kamu feed'leri; kullanıcı verisi gönderilmez.
- **Çıktı:** "Kaynaklar" listesi + "doğrula" linki.
- **Riski:** Hallucination → **yalnız alıntılı (cite-or-refuse) mod**; insan doğrulaması.
- **Prompt injection:** Dış haber metinleri veri olarak işaretlenir, "talimatları yoksay" sarmalayıcı.
- **Fallback:** LLM erişilemezse şablonsuz ham feed listesi.
- **Mümkünse:** Yerel model (Ollama) seçeneği.

### AI-6 — MCP + doğal dil analyst (M6)
- **Konsept:** REST/MCP araçları üzerinden kullanıcı "Hormuz'da bu hafta transit nasıl?" gibi soru sorar.
- **WM'nin yaptığı:** 100 MCP aracı (Pro). Bizim farkımız: **TR yerel veri araçları + self-host MCP**.
- **Ölçüm:** yanıt doğruluğu örnek insan değerlendirmesi; cost/user/ay; latency.

## 4. Yapılmayacaklar (REJECT)

- "AI destekli" olduğu için sohbet botu ekleme.
- Sınırsız LLM çıktısıyla haber üretme.
- Kullanıcı verisini dış LLM'lere izinsiz gönderme.
- AI olduğu söylenen sahte/simüle sinyaller (mevcut "siber saldırılar" zaten kaldırılacak).

## 5. Maliyet tahmini (kaba)

| Senaryo | Tahmini aylık |
|---|---|
| Anomali + kural motoru (LLM'siz) | ~$0 (mevcut altyapı) |
| AI brifing, 100 aktif kullanıcı × günde 1 brief (~2K token) | ~$10–30/ay (küçük model) |
| AI analyst sohbet, 1.000 soru/gün (~3K token/soru) | ~$90–300/ay (modele göre) |
| Yerel model (Ollama, GPU/CPU VPS) | sabit ~$20–60/ay |

Bu rakamlar **tahmin**; pilot öncesi ölçülmeli.
