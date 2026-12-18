# Horus Eye — UI/UX İncelemesi (UI/UX Review)

**Rol:** UI/UX Specialist · **Tarih:** 2026-12-16 · **Kaynak:** statik kod + önceki 1440px/375px ekran kontrolleri (ISSUES.md UX bölümü)

---

## 1. Genel izlenim

Görsel dil (koyu tema, HUD hissi, 3D küre, panel kartları) **ürün vizyonuyla tutarlı ve etkileyici**. Zayıflık **mesajlaşma, erişilebilirlik, mobil ve i18n tutarlılığında**.

## 2. Öncelikli UX bulguları

### 🔴 P0/P1

| ID | Bulgu | Ekran | Öneri | Kabul kriteri |
|---|---|---|---|---|
| UX-01 | 375px'te finans kartları üst üste biniyor | Finance/Commodity/Tech | `min-height:0`/`flex:1` kaldır; kartlar dikey akış | 375px'te tüm kartlar okunur, taşma yok |
| UX-02 | World dışı sayfada "DISCONNECTED" yanlış | Tüm panolar (top bar) | Stream'i shell'de başlat | `/finance` direkt açılışta "Connected" |
| UX-03 | Klavye/SR: form etiketleri yok, focus-visible yok, popup focus trap yok | Tümü | `label`, `:focus-visible`, CDK FocusTrap, Esc | Klavye ile tüm işlevlere erişim, axe 0 kritik |
| UX-04 | Mobilde sağ panel alternatifsiz gizleniyor, üst bar taşıyor | World | Alt sayfa/sekme, panel mobilde kapalı başla | ≤820px'te bilgi kaybı yok |
| FE-03 | Tek poll hatası tüm dolu panoyu hata ekranına çeviriyor | Finance/Commodity/Tech | Veri varsa banner uyarı | Geçici hata eski veriyi silmez |

### 🟡 P2

| ID | Bulgu | Öneri |
|---|---|---|
| UX-05 | `lang="tr"` sabit → büyük harf `İ` hatası, SR yanlış okur | `LocaleService` `document.documentElement.lang` günceller |
| UX-06 | i18n parçalı: panel/feed etiketleri TR hardcoded, backend hataları TR | Tümü sözlükte; backend hata kodu |
| UX-07 | Sayı formatı dile bağlı değil | `registerLocaleData(tr)` |
| UX-08 | Tema sadece World'de | Tasarım token'ları |
| UX-09 | 8-10px metin, düşük kontrast | ≥12px, AA kontrast |
| UX-10 | Mobil dokunma hedefi 25 kontrol <44px | ≥44px |
| UX-11 | Teknik hata metinleri ("301 MOVED_PERMANENTLY") | Anlaşılır metin + çalışan Retry |
| UX-12 | Grafiklerin metin karşılığı yok | `role="img"` + özet; dekoratif emoji `aria-hidden` |
| UX-13 | `prefers-reduced-motion` kısmi | Global kural + küre dönüşü kapat |
| UX-14 | Çevirici tek yönlü | Simetrik liste + swap düğmesi |
| UX-15 | `100vh` mobilde kayıyor | `100dvh` |
| UX-16 | Google Fonts render-blocking + 3. taraf | Self-host font |
| UX-17 | meta/OG eksik, rozet açıklamaları yok | Meta + tooltip |
| Yeni | Popup'larda focus trap/Esc yok | CDK Dialog |

## 3. İlk 5 dakika / ilk gün (deneyim akışı)

1. **İlk 10 sn:** Küre gelir; ancak per-frame şehir hesabı → düşük donanımda takılma.
2. **İlk 1 dk:** Katman panelini aç — mobilde yarı ekran; onboarding ipucu yok.
3. **İlk 5 dk:** Finance'e geç — ilk 30 sn poll hatasında tüm pano hata ekranı (FE-03) → **en yüksek bırakma riski**.
4. **İlk gün:** Forex düz çizgi "LIVE", emtia statik ("2h ago") → güven kaybı.
5. **İlk hafta:** Hesap/alert yok → geri gelme nedeni dışsal.

## 4. Ekran bazlı öneriler

### World (küre)
- Küre çevresinde minimal legend + katman hızlı erişim barı.
- Sağ panel mobilde alt sayfa.
- Ülke seçiminde "ülke kartı" sabit 320px, kapatma düğmesi belirgin.
- Klavye: `Tab` ile küreye fokus, ok tuşlarıyla döndürme desteği (opsiyonel).

### Finance
- Veri zarfı rozeti her kartta (`EQUIBLES · 2 saat önce`).
- Hata durumunda kart içi muted banner, kırmızı tüm ekran yok.
- Getiri eğrisi: vade süresine göre x-ekseni, erişilebilir metin özeti.
- Çevirici: her iki yönde, swap düğmesi, eksik kurda "—".

### Commodity / Tech
- Statik/simüle veri işareti (belirgin, ihmal edilemez).
- "Live" başlığı altında rastgele üretim yasak.

### Onboarding (öneri)
- Üç adımlı kısa tanıtım: `1) Küreyi keşfet 2) Panoları değiştir 3) Katmanları aç` — atlanabilir.
- Boş durumlar için anlamlı illüstrasyon + tek CTA.

## 5. Erişilebilirlik kontrol listesi (WCAG 2.2 AA hedefi)

| Kriter | Durum |
|---|---|
| Semantik başlıklar | 🟡 kısmi |
| Form etiketleri | 🔴 eksik (çevirici) |
| Focus görünürlüğü | 🔴 `outline:none` |
| Kontrast | 🔴 küçük ikincil metin 4.5:1 altı |
| Klavye erişimi | 🟡 popup focus trap yok |
| Ekran okuyucu | 🟡 `lang`, grafik alt metni eksik |
| Reduced motion | 🟡 kısmi |
| Dokunma hedefi | 🔴 25 kontrol <44px |

## 6. Design system önerisi

- Token dosyası: renk, aralık, tipografi, z-index, gölge.
- Çekirdek bileşenler: `DashboardCard`, `SourceBadge` (source+asOf+stale), `Sparkline`, `StatTile`, `EmptyState`, `ErrorBanner`, `ConfirmDialog`.
- Üç sayfada kopyalanan kart yapısı bu bileşenlere taşınmalı (FE-10).
