# Horus Eye — Plan ve Paket Kurgusu (Free / Pro / Team)

**Tarih:** 2026-12-17 · **Durum:** Free canlıya hazırlanıyor; Pro/Team "bekleme listesi" modunda.
**Tek doğruluk kaynağı:** backend `GET /api/v1/plans` (bu tablo ile aynı tutulur).

## İlke

Kamuya açık veri (deprem, yangın, fırtına, ISS, haber, kamera) **herkese açık kalır**; para,
veriyi saklamaktan değil **zaman kazandıran güç özelliklerinden** alınır: uyarı, kişisel izleme,
geçmiş, dışa aktarma, API ve ticari kullanım. Böylece ücretsiz sürüm gerçekten değerli olur ve
ücretli sürüm "kilidi kaldır" değil "işini otomatikleştir" vaadi taşır.

## Paketler

| | **Explorer (Free)** | **Pro** | **Team** |
|---|---|---|---|
| Fiyat (öneri) | 0 ₺ — kayıt gerekmez | 199 ₺/ay · 1.990 ₺/yıl (≈ $7/ay global) | 1.490 ₺/ay · 5 koltuk (≈ $49/ay) |
| Hedef | Meraklı, öğrenci, gazeteci | Analist, trader, OSINT araştırmacısı | Risk/medya/güvenlik ekibi |

## Özellik matrisi

`✅` açık · `🔒` pakete özel · `⏳` henüz geliştirilmedi (bekleme listesi)

| Özellik anahtarı | Özellik | Free | Pro | Team | Bugün |
|---|---|---|---|---|---|
| `globe.core` | 3D küre, tüm kamuya açık katmanlar (deprem, yangın, fırtına, hava kalitesi, ISS, GDELT, şehirler) | ✅ | ✅ | ✅ | Canlı |
| `layer.aircraft` | Uçak trafiği | ✅ (60 sn yenileme) | ✅ (15 sn) | ✅ (15 sn) | Canlı* |
| `layer.cameras` | Canlı kamera katmanı | ✅ | ✅ | ✅ | Canlı |
| `dashboards.basic` | Finans / Emtia / Teknoloji panoları (günlük veri) | ✅ | ✅ | ✅ | Canlı |
| `country.intel` | Ülke kartı + arama | ✅ | ✅ | ✅ | Canlı |
| `watchlist.local` | Tarayıcıda 1 izleme listesi (10 sembol) | ✅ | — | — | ⏳ |
| `watchlist.sync` | Hesaba bağlı 20 izleme listesi | 🔒 | ✅ | ✅ sınırsız | ⏳ |
| `markets.realtime` | Equibles gerçek zamanlı fiyat ve sparkline | 🔒 | ✅ | ✅ | ⏳ (anahtar var) |
| `alerts` | Konum/eşik uyarıları (deprem büyüklüğü, ülke olayı, fiyat) e-posta + web push | 🔒 | ✅ 20 kural | ✅ 200 kural + webhook | ⏳ |
| `history` | Zaman çizelgesi / geçmiş oynatma | 24 saat | 90 gün | 1 yıl | ⏳ |
| `export` | CSV / JSON / PNG dışa aktarma | 🔒 | ✅ | ✅ | ⏳ |
| `briefing.ai` | Günlük AI durum brifingi (kaynak gösterimli) | 🔒 | ✅ | ✅ | ⏳ |
| `layouts` | Kayıtlı görünüm ve paylaşılabilir link | 1 (link) | 20 | Ortak çalışma alanı | ⏳ |
| `api` | REST API anahtarı | 🔒 | 1.000 istek/gün | 10.000 istek/gün | ⏳ |
| `license.commercial` | Ticari kullanım ve yeniden yayın hakkı | — | — | ✅ | ⏳ |
| `support` | Destek | Topluluk | E-posta (48 sa) | Öncelikli (24 sa) | — |

\* Uçak verisi (OpenSky) ticari olmayan kullanım şartlıdır; Pro/Team satışa çıkmadan önce
lisans veya alternatif sağlayıcı gerekir (aşağıda R-5).

## Bugün ne devreye alınabilir

| Kalem | Durum | Not |
|---|---|---|
| Explorer (Free), anonim | **Devreye alınabilir** | Bu çalışmada canlıya hazır hale getiriliyor (güvenlik başlıkları, hız sınırı, seed veri, sahte veri ayıklama, yeni arayüz) |
| Fiyatlandırma sayfası + bekleme listesi | **Devreye alınabilir** | E-posta + açık rıza; KVKK aydınlatma metni ile |
| Yasal sayfalar (gizlilik, kullanım şartları, KVKK, veri kaynakları) | **Taslak hazır** | Yayın öncesi hukukçu kontrolü önerilir |
| Yerel izleme listesi, PNG/CSV dışa aktarma (istemci) | Kod ile yapılabilir | Hesap gerektirmez; Free'ye eklenebilir |
| Pro/Team ücretli satış | **Bekliyor** | Aşağıdaki R-1…R-8 tamamlanmadan açılamaz |

## Ücretli sürümü açmak için gerekenler

| # | Gereksinim | Kim sağlar | Bizim tarafta iş |
|---|---|---|---|
| R-1 | **Kimlik doğrulama**: Google OAuth istemci kimliği ve/veya e-posta (magic link) | Sen: Google Cloud Console OAuth client | Spring Security + JWT, hesap tablosu, hesap silme (KVKK) |
| R-2 | **İşlem e-postası** (doğrulama, uyarı): Resend / Brevo / Amazon SES hesabı + alan adı DNS (SPF/DKIM) | Sen: hesap + alan adı | Mail servisi, şablonlar |
| R-3 | **Ödeme altyapısı**: TL için **iyzico** veya **PayTR** (şahıs/limited şirket, vergi levhası, IBAN gerekir); global için **Paddle** veya **Lemon Squeezy** (Merchant of Record, KDV'yi onlar yönetir) | Sen: şirket + sağlayıcı başvurusu | Abonelik, webhook, plan/kota kontrolü (`entitlements`) |
| R-4 | **Yasal yükümlülükler**: Mesafeli satış sözleşmesi, ön bilgilendirme formu, iade/cayma politikası, KVKK aydınlatma + açık rıza, çerez politikası, e-arşiv fatura, ETBİS kaydı | Sen (+ mali müşavir/hukukçu) | Metinlerin sayfalara bağlanması, onay kutuları |
| R-5 | **Veri lisansları**: OpenSky ticari lisans veya ücretli ADS-B sağlayıcı; Equibles ücretli kota; kamera akışlarının ToS kontrolü; emtia için ücretli/FRED kaynağı | Sen: sözleşme/abonelik | Sağlayıcı soyutlaması, kota yönetimi |
| R-6 | **AI brifing**: Anthropic API anahtarı ve aylık bütçe | Sen | Brifing servisi, maliyet tavanı, önbellek |
| R-7 | **Barındırma**: VPS (2 vCPU / 4 GB yeterli), alan adı, TLS (Let's Encrypt), yedekleme alanı | Sen | Compose prod profili, yedekleme cron'u, izleme |
| R-8 | **Destek kanalı**: destek@ adresi | Sen | İletişim sayfası |

## Önerilen sıra

1. **Şimdi:** Free canlı + bekleme listesi (talep ölçümü).
2. **Pro v1 (R-1, R-2, R-3, R-4):** hesap + uyarılar + senkron izleme listesi + dışa aktarma. Satış buradan başlar.
3. **Pro v2 (R-5, R-6):** gerçek zamanlı piyasa, AI brifing, 90 gün geçmiş.
4. **Team (R-5 tamam + API):** API anahtarı, webhook, ticari lisans, koltuk yönetimi.
