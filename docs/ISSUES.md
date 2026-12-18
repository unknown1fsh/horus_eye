# Horus Eye — Uçtan Uca Gözden Geçirme ve Issue Listesi

**Tarih:** 2026-11-09 · **Kapsam:** backend, frontend, veri kaynakları, güvenlik, altyapı/CI, test, UI/UX
**Commit tabanı:** `521ed0c` (Equibles entegrasyonu bu listenin hazırlandığı çalışmada eklendi)

## Nasıl okunur

| Önem | Anlamı |
|---|---|
| **P0** | Bir özellik bugün kırık veya güvenlik ağı hiç çalışmıyor; önce bunlar |
| **P1** | Yanlış veri, ciddi kusur veya canlıya çıkışı engelleyen eksik |
| **P2** | Bakım, performans veya kullanılabilirlik borcu |
| **P3** | Küçük iyileştirme |

**Doğrulama sütunu:** `Ç` = çalıştırılarak görüldü · `K` = kod okunarak tespit edildi · `T` = dış bilgiye dayalı tahmin, uygulamadan önce teyit edin

## Özet

| Alan | P0 | P1 | P2 | P3 | Toplam |
|---|---:|---:|---:|---:|---:|
| Veri doğruluğu ve kaynaklar (DATA) | 1 | 7 | 4 | 0 | 12 |
| Güvenlik (SEC) | 0 | 4 | 5 | 1 | 10 |
| Backend mimari ve hata yönetimi (BE) | 0 | 4 | 9 | 2 | 15 |
| Frontend mimari ve performans (FE) | 0 | 3 | 9 | 2 | 14 |
| UI/UX, erişilebilirlik, i18n (UX) | 0 | 4 | 10 | 3 | 17 |
| Altyapı ve CI/CD (OPS) | 1 | 3 | 7 | 2 | 13 |
| Test ve kalite (QA) | 0 | 2 | 3 | 0 | 5 |
| Equibles devam işleri (EQ) | 0 | 1 | 4 | 0 | 5 |
| **Toplam** | **2** | **28** | **51** | **10** | **91** |

**Önce bakılacak beş konu:** DATA-01 (boş veritabanında küre açılmıyor), OPS-01 (CI hiç tetiklenmiyor), DATA-02/03 (eski ve sahte veri gerçekmiş gibi görünüyor), UX-01 (mobilde finans kartları üst üste biniyor), FE-01 (küre tüm uygulamayı saniyede 60 kez yeniden değerlendiriyor).

---

## DATA — Veri doğruluğu ve kaynaklar

| ID | Önem | Sorun ve kanıt | Öneri | Doğr. |
|---|---|---|---|---|
| DATA-01 | **P0** | **REST Countries v3.1 kapatılmış.** `restcountries.com/v3.1/*` 301 ile eski dosyaya yönlendiriyor, o da "deprecated, migrate to v5" dönüyor. Boş veritabanında `/api/v1/countries` **502**, küre "Dış API servisine erişilemiyor: 301" hatası veriyor. Mevcut veritabanı dolu olan kurulumlar etkilenmez, yeni her kurulum etkilenir. `ExternalApiServiceImpl`, `application.properties` | Ülke verisi neredeyse statik: Flyway seed migration olarak repoya alın (önerilen) veya v5'e taşıyın. Çalışma anında dış API bağımlılığını kaldırın. | Ç |
| DATA-02 | P1 | **Eski statik değerler güncel gibi duruyor.** FED kartı %5.25 gösteriyordu, gerçek değer %3.88 (düzeltildi). ECB, CBRT, BOE, BOJ hâlâ statik ve `nextMeeting` tarihleri Temmuz–Ağustos 2026, yani geçmişte. TR makro verileri Mayıs 2026. `EnterpriseDashboardController.getFinanceData` | Kaynak bağlanana kadar veri tarihini ("as of") gösterin; geçmiş toplantı tarihlerini hiç göstermeyin. TCMB için EVDS, ECB için Data Portal kullanılabilir. | K |
| DATA-03 | P1 | **"Live Cybersecurity Attack Streams" başlığı altında rastgele üretilmiş saldırılar.** `new Random()` ile her 30 sn yeni "China → Japan Ransomware" satırı üretiliyor; tek uyarı 8px'lik `SIM` rozeti. Ülkeleri saldırgan gösteren sahte veri itibar riskidir. `getTechData` | Gerçek feed bağlayın (ör. abuse.ch, Cloudflare Radar) veya kartı kaldırın. Kalacaksa başlıktan "Live/Canlı" ifadesini çıkarıp belirgin "Simülasyon" etiketi koyun. | K |
| DATA-04 | P1 | **Forex `LIVE` rozetli ama değişim her zaman ▲0.00%, grafik düz çizgi.** Sağlayıcı günde bir güncelleniyor ve geçmiş vermiyor; düz çizgi spot fiyatın 11 kopyası. `LiveMarketService.addForexPair` | Rozeti "Günlük" yapın; değişim verisi yokken `0.00%` yerine "—" gösterin, sparkline'ı kaldırın ya da önceki günü saklayıp gerçek değişim hesaplayın. | Ç |
| DATA-05 | P1 | **Emtia panosunun tamamı statik:** altın 2320$, Brent 82$; yanında `change24h` yüzdeleri ve "2h ago" gibi göreli zamanlı uyarılar var. Sabit metinde "2 saat önce" her zaman yanlıştır. `getCommodityData` | Göreli zamanı kaldırın; statik yüzdeleri gizleyin; EIA, FRED emtia serileri veya ücretli kaynak bağlayın. Equibles'ta emtia spotu yok (EQ-03). | K |
| DATA-06 | P1 | **Polymarket verisi uydurma** ve yorum "no public API" diyor; Polymarket'in herkese açık Gamma API'si var. | Gamma API'yi bağlayın veya kartı kaldırın. | T |
| DATA-07 | P1 | **Sağlayıcı kesilince ekran bunu göstermiyor.** Eski önbellek veya boş liste dönerken `LIVE` rozeti yanmaya devam ediyor; yanıtta `fetchedAt`/`stale` alanı yok. | Her veri grubuna `asOf` ve `stale` ekleyin, rozeti bunlardan türetin. | K |
| DATA-08 | P1 | **OpenSky kotası hızla bitebilir.** Her istek küresel `states/all` (yanıt 1.17 MB), sunucu önbelleği yok, istemci 30 sn'de bir çağırıyor. Anonim kota yaklaşık 100 küresel çağrı/gün iken tek sekme 2.880 çağrı/gün yapar. | Sunucu tarafı önbellek (BE-01), bounding box, OAuth hesabı ve katman kapalıyken tamamen durdurma. | T |
| DATA-09 | P2 | CVE sorgusu 7 günlük aralıkta ilk 10 kaydı alıyor; NVD eskiden yeniye sıraladığı için "son" değil "en eski" kayıtlar gelebilir. Yorum "sorted by severity" diyor ama sıralama yok. `LiveSecurityService.fetchRecentCVEs` | `totalResults` ile son sayfayı isteyin, sonra skora göre sıralayın. | T |
| DATA-10 | P2 | Her CVE'ye `status: "active"` yazılıyor; kaynakta böyle bir bilgi yok. | Alanı kaldırın veya CISA KEV ile eşleştirin. | K |
| DATA-11 | P2 | Bulut durumu 12 kayıtta kesiliyor; GitHub bileşenleri listeyi doldurduğu için Cloudflare neredeyse hiç görünmüyor. | Sağlayıcı başına üst sınır koyun, önce sorunlu bileşenleri gösterin. | K |
| DATA-12 | P2 | GDELT v1 yanıtı 2 satır için 14.9 sn sürdü, zaman aşımı 20 sn; sorgu yalnızca `MILITARY`. | GDELT DOC 2.0'a geçin, arka planda ön yükleyin. | Ç |

## SEC — Güvenlik

| ID | Önem | Sorun ve kanıt | Öneri | Doğr. |
|---|---|---|---|---|
| SEC-01 | P1 | **Kimlik doğrulama ve hız sınırı yok.** Spring Security bağımlılığı bile yok; her uç nokta açık ve kotalı dış servisleri tetikliyor. İnternete açılırsa kotalar dışarıdan tüketilebilir. | Bucket4j veya gateway ile IP bazlı limit; yönetim uçları için Spring Security. | K |
| SEC-02 | P1 | **`npm audit`: 6 açık (4 yüksek, 2 orta)**; Angular sanitization bypass ve XSS danışmaları dahil. | `npm audit fix` ile Angular'ı yamalı 20.x sürümüne yükseltin, CI'a audit ekleyin. | Ç |
| SEC-03 | P1 | **Güvenlik başlığı yok:** nginx'te CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy` bulunmuyor. Uygulama binlerce üçüncü taraf akış yüklüyor. | CSP dahil başlıkları nginx'e ekleyin. | K |
| SEC-04 | P1 | **Doğrulanmamış `isoCode` dış API çağrısı tetikliyor.** `/countries/code/{herhangi}` her bilinmeyen değer için dışarı çıkıyor; negatif önbellek yok. `CountryServiceImpl.getByIsoCode` | `^[A-Za-z]{2}$` doğrulaması ve bilinmeyen kodda DB'den 404 (DATA-01 ile çözülür). | K |
| SEC-05 | P2 | CORS tekrarı: `CorsFilter` ve `FeedProxyController` aynı başlığı ekliyor; yanıtta **iki adet** `Access-Control-Allow-Origin` çıkıyor, tarayıcı çapraz istekte reddeder. | Controller'daki elle eklenen başlıkları silin. | Ç |
| SEC-06 | P2 | Dış hata metni istemciye gidiyor: `"Ülkeler senkronize edilirken hata: " + e.getMessage()`, ekranda "301 MOVED_PERMANENTLY" görünüyor. | Genel mesaj dönün, ayrıntıyı logda tutun. | Ç |
| SEC-07 | P2 | Swagger ve `/api-docs` üretimde açık. | Profil ile kapatın. | Ç |
| SEC-08 | P2 | Kamera verisi: 268 akış düz `http` (HTTPS'te mixed content), bazıları `nip.io` üzerinden ham IP; 13 kaydın `tos` değeri `unknown`. | HTTPS olmayanları eleyin; kaynak URL allowlist'i ve CSP `media-src` uygulayın. | Ç |
| SEC-09 | P2 | SSE'de bağlantı sınırı yok, `subscribers` sayısı herkese açık. | IP başına ve toplam üst sınır koyun, sayıyı yanıttan çıkarın. | K |
| SEC-10 | P3 | Kullanıcı girdisi loglara ham yazılıyor (`search`), `LIKE` joker karakterleri kaçırılmıyor, uzunluk sınırı yok. | Bean Validation ve log temizleme. | K |

## BE — Backend mimari ve hata yönetimi

| ID | Önem | Sorun ve kanıt | Öneri | Doğr. |
|---|---|---|---|---|
| BE-01 | P1 | **Feed proxy önbelleksiz.** `FeedCacheService` hazır ama hiçbir yerden çağrılmıyor. `Cache-Control: public` da işe yaramıyor, çünkü istemci `cache: 'no-store'` gönderiyor. | Proxy'yi `FeedCacheService` üzerinden geçirin, feed başına TTL tanımlayın. | K |
| BE-02 | P1 | **Upstream hatası HTTP 200 dönüyor.** `onErrorReturn("{\"error\":...}")` 200 ve `Cache-Control: public` ile gidiyor; hata önbelleklenebilir. `FeedProxyController.fetch` | 502 dönün; son iyi veriyi `stale` işaretiyle sunun. | K |
| BE-03 | P1 | **Hata kodları yanlış.** `/countries/abc` ve bilinmeyen yollar **500** dönüyor; `Exception` yakalayıcısı `NoResourceFoundException` ve tip uyuşmazlığını da yutuyor. | `ResponseEntityExceptionHandler` genişletin, 400/404 ayrımı yapın. | Ç |
| BE-04 | P1 | **GET içinde transaction'lı dış çağrı.** Boş DB'de `getAll` 2×30 sn'ye kadar HTTP bekleyip DB bağlantısı tutuyor; eşzamanlı istekler aynı anda senkronize olup unique ihlali üretir. | Senkronizasyonu istek yolundan çıkarın (DATA-01 ile kalkar). | K |
| BE-05 | P2 | Önbellek yarışı: `LiveMarketService` ve `LiveSecurityService` kontrol-sonra-çek yapıyor; eşzamanlı isteklerin hepsi dışarı çıkar. | Tek uçuş (single-flight), `EquiblesMarketServiceImpl` kalıbı kullanılabilir. | K |
| BE-06 | P2 | `/tech` en kötü durumda 60 sn Tomcat thread'i bloklar (NVD 2×20, status 2×10). | Zamanlanmış arka plan yenileme; istek yalnızca önbellekten okusun. | K |
| BE-07 | P2 | Controller'da iş verisi: `EnterpriseDashboardController` yüzlerce satır sabit veri ve `Map<String,Object>` içeriyor; DTO ve OpenAPI şeması yok. | Servis katmanına ve tipli DTO'lara taşıyın. | K |
| BE-08 | P2 | Katman tutarsızlığı: `LiveMarketService`/`LiveSecurityService` arayüzsüz; `new ObjectMapper()`; `FeedProxyController` kendi `WebClient`'ini kuruyor. | service/impl düzeni ve tek `WebClient` bean'i. | K |
| BE-09 | P2 | Ölü altyapı: `feed_event` tablosuna yazan kod yok; `publish()` çağrılmıyor, "realtime" kanal yalnızca heartbeat taşıyor; `FeedCacheService.probe()` çağrılmadığı için Redis bir kez düşerse önbellek kalıcı kapanır. | Kullanın veya kaldırın; probe'u zamanlayın. | K |
| BE-10 | P2 | Tek transaction içinde ülke başına `try/catch`: PostgreSQL'de tek hata tüm transaction'ı bozar, geri kalan kayıtlar da başarısız olur. | Toplu upsert veya kayıt başına transaction. | K |
| BE-11 | P2 | N+1: senkronizasyonda ülke başına `findByIsoCode`; mevcut ülkeler hiç güncellenmiyor. | Var olanları tek sorguda alın, upsert yapın. | K |
| BE-12 | P2 | JSON elle kuruluyor ve virgülle ayrıştırılıyor; tırnak veya virgül içeren dil adlarında bozulur. `mapToEntity`, `parseJsonArray` | Jackson veya `jsonb` kolon. | K |
| BE-13 | P2 | `findByIsoCode` silinmiş kayıtları da getiriyor (`deletedAt` filtresi yok), diğer sorgular filtreliyor. | Filtre ekleyin; senkronizasyon için ayrı sorgu. | K |
| BE-14 | P3 | Liste ucunda sayfalama yok, kıta filtresi bellekte uygulanıyor. | Sorguya taşıyın. | K |
| BE-15 | P3 | Dil karışımı: `ApiResponse.basarili`, Türkçe hata metinleri, İngilizce kod. | Tek dil ve hata kodu üzerinden i18n. | K |

## FE — Frontend mimari ve performans

| ID | Önem | Sorun ve kanıt | Öneri | Doğr. |
|---|---|---|---|---|
| FE-01 | P1 | **Render döngüsü Angular zone içinde.** Dosyada `runOutsideAngular` yok; `requestAnimationFrame` her karede uygulama geneli değişiklik algılaması tetikliyor. `OnPush` kullanan bileşen sayısı 0. Saniyelik 4 ayrı `setInterval` de buna ekleniyor. `globe-viewer.component.ts:863` | Döngüyü zone dışına alın; `OnPush` ve tek saat servisi. Etkisi en yüksek performans işi. | K |
| FE-02 | P1 | **Sayfa değişiminde sızıntı.** `resize` ve canvas `click` dinleyicileri isimsiz ve kaldırılmıyor; dönünce eski bileşen yok edilmiş renderer'ı kullanır. `OrbitControls`, dünya ve feed mesh'leri dispose edilmiyor. `:1427-1428`, `ngOnDestroy` | Dinleyicileri saklayıp kaldırın, sahnenin tamamını dispose edin. | K |
| FE-03 | P1 | **Geçici hata tüm panoyu siliyor.** Şablon `error` kontrolünü `data`'dan önce yapıyor; 30 sn'lik poll bir kez başarısız olursa dolu ekran hata ekranına dönüyor. Finans, emtia, teknoloji. | Veri varsa göstermeye devam edin, küçük "güncellenemedi" uyarısı verin. | K |
| FE-04 | P2 | `globe-viewer.component.ts` 2.227 satır, 30'dan fazla input; 9 katman tek sınıfta. | Katman başına renderer sınıfı (Roadmap Faz 2). | K |
| FE-05 | P2 | 8 feed servisi neredeyse birebir kopya. | Genel `PollingFeed<T>` taban sınıfı veya plugin sözleşmesi. | K |
| FE-06 | P2 | `EnterpriseDataService`: `any` sinyaller, üç kopya metot, `HttpClient` yerine `fetch`, iptal yok (geç gelen yanıt yenisini ezebilir). | Tipli modeller ve `HttpClient` + `switchMap`. | K |
| FE-07 | P2 | Sayfa görünmezken de polling sürüyor (`setInterval`, `visibilitychange` yok). | Gizli sekmede durdurun; kota ve pil kazancı. | K |
| FE-08 | P2 | `environment.apiUrl` hiçbir yerde kullanılmıyor, üretimde `localhost` yazıyor; `.env.example` içindeki `API_URL` de etkisiz. | Kaldırın veya interceptor ile gerçekten kullanın. | K |
| FE-09 | P2 | Üç sayfa bileşen stil bütçesini aşıyor (4.40, 4.76, 4.98 kB); Roadmap "warning'siz build" şartı koyuyor. | Ortak kart ve rozet stillerini paylaşılan dosyaya alın. | Ç |
| FE-10 | P2 | 500-600 satırlık sayfalar şablon, stil ve mantığı tek dosyada tutuyor; kart yapısı üç sayfada kopya. | `DashboardCard`, `Sparkline`, `SourceBadge` bileşenleri. | K |
| FE-11 | P2 | Yük: `countries-10m.geojson` 12.5 MB, `cities.json` 1.3 MB, `cameras.json` 1.3 MB; nginx'te sıkıştırma yok. | gzip/brotli, TopoJSON, Web Worker ile parse. | Ç |
| FE-12 | P2 | 2.401 kamera için ayrı hitbox nesnesi. | `InstancedMesh` veya kümeleme. | K |
| FE-13 | P3 | `(retry)="ngOnInit()"` yaşam döngüsünü elle çağırıyor; `close`, `select` output adları DOM olaylarını gölgeliyor. | `reload()` metodu; adları değiştirin. | K |
| FE-14 | P3 | Hardcoded ayarlar (`pollInterval: any`, tekrar eden 30000) ve `verify-output` scriptlerinin üretim koduyla karışık yerleşimi. | Sabitler ve `e2e/` klasörü. | K |

## UX — UI/UX, erişilebilirlik, i18n

> `ui-ux-pro-max` skill'i bu makinede kurulu değil; bu bölüm masaüstü (1440px) ve mobil (375px) ekran kontrolü ile WCAG 2.2 AA odaklı elle hazırlanmış kontrol listesine dayanır.

| ID | Önem | Sorun ve kanıt | Öneri | Doğr. |
|---|---|---|---|---|
| UX-01 | P1 | **Mobilde kartlar üst üste biniyor.** 375px'te Forex üç satırda kesiliyor ve Hisseler üstüne biniyor, sonra Polymarket Hisseleri örtüyor. Neden: `.dashboard-grid { flex: 1; min-height: 0 }` ve `.col { min-height: 0 }` kolonları sıkıştırıyor. Emtia ve teknoloji aynı kalıbı kullanıyor. | Dar ekranda `min-height: 0`/`flex: 1` kaldırın, `.list` iç kaydırmasını kapatın. | Ç |
| UX-02 | P1 | **Yanlış "DISCONNECTED" durumu.** SSE yalnızca World sayfasında başlıyor; doğrudan `/finance` açılınca üst barda kırmızı bağlantı kesildi gösteriliyor, veri normal akarken. | Servisi shell'de başlatın veya göstergeyi yalnızca World'de gösterin. | Ç |
| UX-03 | P1 | **Klavye ve ekran okuyucu.** Çeviricide 3 form alanının hiçbirinin etiketi yok; `outline: none` yerine odak stili yok; `role="dialog"` popup'larda odak yönetimi ve focus trap yok, `aria-modal` tutarsız. | Label, `:focus-visible`, CDK `FocusTrap`, Esc ile kapanma. | Ç |
| UX-04 | P1 | **Mobilde bilgi kaybı ve taşma.** `≤820px`'te sağ panel (Intel Feed, metrikler) alternatifsiz gizleniyor; üst bar taşıp bağlantı göstergesini kesiyor; Katmanlar paneli açık gelip ekranın yarısını kaplıyor; hata kartı arama çubuğunun altında kalıyor. | Alt sayfa/sekme düzeni; panel mobilde kapalı başlasın. | Ç |
| UX-05 | P2 | **`lang="tr"` sabit**, arayüz İngilizce olsa da değişmiyor. Bunun görünen sonucu: `text-transform: uppercase` İngilizce metinde `i → İ` yapıyor ("EQUİTİES", "MATRİX", "OPACİTY"). Ekran okuyucular da yanlış telaffuz eder. | `LocaleService` içinde `document.documentElement.lang` güncelleyin. | Ç |
| UX-06 | P2 | i18n parçalı: sayfalarda `isEn() ? :` satır içi, sabit "Next", "Vol", "Yes", "LIVE", "REF"; backend verisi yalnızca İngilizce, hata mesajları yalnızca Türkçe (İngilizce arayüzde Türkçe hata görüldü). | Tümünü sözlüğe taşıyın; backend hata kodu dönsün. | Ç |
| UX-07 | P2 | Sayılar her dilde `1,234.56`: `LOCALE_ID` verilmiyor, TR formatı yok. | `registerLocaleData(tr)` ve dile bağlı locale. | K |
| UX-08 | P2 | Tema yalnızca World'de çalışır: finans, emtia, teknoloji sayfalarında renkler sabit (`#05070f`, `var(--` kullanımı 0-1). | Tasarım token'larına geçin. | K |
| UX-09 | P2 | Okunabilirlik: 8-10px metinler yaygın; `#64748b` koyu zeminde yaklaşık 4:1, küçük metinde AA'yı (4.5:1) geçmiyor. | En az 12px, ikincil metin için daha açık ton. | K |
| UX-10 | P2 | Mobil dokunma hedefleri: World'de 91 kontrolün 25'i 44px altında. | Minimum 44×44px. | Ç |
| UX-11 | P2 | Hata mesajı teknik: kullanıcı "301 MOVED_PERMANENTLY" görüyor, Retry sonucu değiştirmiyor. | Anlaşılır metin ve gerçekten işe yarayan eylem. | Ç |
| UX-12 | P2 | Grafiklerin metin karşılığı yok: sparkline'lar, emoji başlıklar (`aria-hidden` yok). Yeni getiri eğrisine `aria-label` eklendi, diğerleri bekliyor. | `role="img"` ve özet; dekoratif emojiye `aria-hidden`. | K |
| UX-13 | P2 | `prefers-reduced-motion` yalnızca 3 bileşende; finans `livePulse`, küre dönüşü ve popup animasyonları kapsam dışı. | Global kural ve küre dönüşünü kapatma. | K |
| UX-14 | P2 | Çevirici tek yönlü ve sınırlı: TRY/EUR kaynak olarak seçilemiyor, ETH/SOL hedef olamıyor; "Exchange Rate" ile kripto karışık. | Simetrik liste ve "yer değiştir" düğmesi. | K |
| UX-15 | P3 | `height: 100vh` mobil tarayıcı çubuklarında kayıyor. | `100dvh`. | K |
| UX-16 | P3 | Google Fonts render-blocking, `preconnect` yok; KVKK/GDPR açısından üçüncü taraf istek. | Fontu self-host edin. | K |
| UX-17 | P3 | `meta description`/OG etiketleri yok; `SIM`/`REF`/`EOD` rozetlerinin açıklaması yok. | Meta etiketleri ve rozet tooltip'i. | K |

## OPS — Altyapı ve CI/CD

| ID | Önem | Sorun ve kanıt | Öneri | Doğr. |
|---|---|---|---|---|
| OPS-01 | **P0** | **CI push'ta hiç çalışmıyor.** Üç workflow da `branches: [main]` dinliyor, repo dalı `master`. Docker imajı `master`'dan asla yayımlanmaz, `latest` etiketi de `main`'e bağlı. | `master` yapın veya dalı `main`'e taşıyın. | K |
| OPS-02 | P1 | **Sessizce atlanan kalite adımları.** Lint scripti yok, CI "skipping" deyip geçiyor; kapı var gibi görünüyor. | ESLint ekleyin, koşullu atlamayı kaldırın. | K |
| OPS-03 | P1 | **Container'lar root çalışıyor**, backend imajında `-DskipTests`, 8080 dışarı açık ve nginx'i atlıyor, Postgres `postgres` süper kullanıcısı. | `USER` ekleyin, yalnızca nginx'i yayınlayın, uygulama için ayrı DB rolü. | K |
| OPS-04 | P1 | **nginx SSE'yi desteklemiyor:** `proxy_buffering off` ve uzun `proxy_read_timeout` yok; olaylar tamponda bekler, statüs yanlış görünür. | `/api/v1/stream` için ayrı location. | K |
| OPS-05 | P2 | nginx'te gzip ve hash'li dosyalar için uzun önbellek yok. | `gzip on`, `Cache-Control: immutable`. | K |
| OPS-06 | P2 | Java sürümü tutarsız: `pom.xml` 17, Docker ve CI 21. | 21'e sabitleyin. | K |
| OPS-07 | P2 | Spring Boot 3.4.4'ün açık kaynak destek süresi dolmuş olmalı. | Desteklenen 3.x sürümüne yükseltin. | T |
| OPS-08 | P2 | `ALLOWED_ORIGIN` compose'da sabit; TLS yok; ortam ayrımı (profil) yok. | Ortam değişkeni ve `prod` profili. | K |
| OPS-09 | P2 | Preflight yalnızca port kontrol ediyor: Postgres açık ama `DB_PASSWORD` yokken "ok" diyor, backend sonra SCRAM hatasıyla düşüyor. | Gerekli env'leri de doğrulayın. | Ç |
| OPS-10 | P2 | `baseline-on-migrate=true` ve `baseline-version=1`: yarım şemada V1 sessizce atlanır. `database/create-scripts.txt` V1'den ayrışmış (98 satır fark). | Baseline'ı kapatın, scripti silin. | K |
| OPS-11 | P2 | Gözlemlenebilirlik yok: metrik, feed SLO'su, korelasyon ID'si yok; feed sağlığı görünmüyor. | Micrometer/Prometheus ve feed metrikleri. | K |
| OPS-12 | P3 | Repo temizliği: boş `backend/backend.err` takip ediliyor; `LICENSE` yok. | Silin, lisans seçin. | Ç |
| OPS-13 | P3 | Otomatik bağımlılık güncellemesi yok. | Dependabot veya Renovate. | K |

## QA — Test ve kalite

| ID | Önem | Sorun ve kanıt | Öneri | Doğr. |
|---|---|---|---|---|
| QA-01 | P1 | **Frontend'de yalnızca 2 spec**, 2 test; küre, feed servisleri, sayfalar testsiz. | Önce feed parser'ları ve `yieldChart` gibi saf mantık. | Ç |
| QA-02 | P1 | **Backend'de entegrasyon testi yok.** DATA-01 gibi bir kırılma hiçbir testte görünmedi; Flyway migration'ları da test edilmiyor. | Testcontainers ve dış API sözleşme testleri. | Ç |
| QA-03 | P2 | `EnterpriseDashboardControllerTest`'teki eski 3 test `println` yapıp yalnızca istisna yakalıyor, doğrulama yok. | Gerçek assertion. | K |
| QA-04 | P2 | Coverage ölçümü ve eşiği yok. | JaCoCo ve karma-coverage. | K |
| QA-05 | P2 | E2E akışları `verify-output/*.mjs` içinde elle çalışıyor, CI'da değil. | Playwright, CI'da duman testi. | K |

## EQ — Equibles devam işleri

Yapılan entegrasyon: ABD hisse ve VIX gün sonu fiyatları, FRED makro göstergeleri, gerçek getiri eğrisi, FED efektif faizi. Anahtar yalnızca sunucuda, `.env` içinde ve `Authorization` başlığında.

**Plan gerçeği (canlı test):** Free plan 100 istek/gün, MCP ile ortak, sıfırlanma 00:00 UTC. `/v1/quotes` 403 döner; gün içi veri Plus (15 dk gecikmeli) veya Pro ister. Bir yenileme 4 istek, 6 saatlik önbellekle yaklaşık 16 istek/gün.

| ID | Önem | Sorun ve kanıt | Öneri | Doğr. |
|---|---|---|---|---|
| EQ-01 | P1 | Anahtar sohbet geçmişinde düz metin olarak bulunuyor. | Canlıya çıkmadan Equibles panelinden yenileyip `.env`'ye yazın. | K |
| EQ-02 | P2 | Önbellek bellekte: her yeniden başlatma 4 istek harcar; geliştirme döngüsünde kota erir. İlk istek en kötü 60 sn bekler. | `FeedCacheService`/Redis ile kalıcı önbellek; başlangıçta arka planda yenileme. | K |
| EQ-03 | P2 | Emtia spotu yok, TR/BIST kapsamı doğrulanmadı. GLD/USO gibi ETF'ler vekil olabilir ama spot fiyat değildir. | Emtia için ayrı kaynak; BIST için `/v1/markets` kontrolü. | K |
| EQ-04 | P2 | Ticker listesi yapılandırmada sabit, kullanıcı seçemiyor; tek istekte 25 sembol sınırı var. | Watchlist; `/prices/latest` en fazla 25'lik gruplar. | K |
| EQ-05 | P2 | Planın sunduğu ek değerler kullanılmıyor: içeriden işlemler, SEC dosyaları, kongre işlemleri, kazanç çağrıları, 13F. | Şirket detay paneli (Roadmap Faz 4); istek bütçesi hesaplanarak. | K |

---

## Önerilen sıra

1. **Hemen (yarım gün):** OPS-01, DATA-01, SEC-02, FE-03, UX-01, UX-02, UX-05
2. **Veri güveni:** DATA-02…07, EQ-01, BE-02, BE-03
3. **Performans ve kararlılık:** FE-01, FE-02, BE-01, DATA-08, BE-05, BE-06, FE-07
4. **Canlıya hazırlık:** SEC-01, SEC-03, OPS-03, OPS-04, OPS-05, OPS-08, QA-02
5. **Yapısal borç:** BE-07, FE-04, FE-05, FE-06, FE-10, UX-03, UX-06, UX-08

## Bu çalışmada yapılan doğrulamalar

| Kontrol | Sonuç |
|---|---|
| Backend `mvn test` (son kodla) | 14 test, 0 hata |
| Frontend üretim build'i | Başarılı, 3 stil bütçesi uyarısı |
| Frontend `ng test` | 2/2 başarılı |
| `npm audit --omit=dev` | 6 açık |
| Backend + geçici boş PostgreSQL + canlı Equibles | `/finance` 200, 11 fiyat, 5 getiri noktası; loglarda anahtar yok |
| Tarayıcı (1440px ve 375px) | Finans ve World ekranları incelendi |

**Doğrulanmayanlar:** Docker imaj build'i ve compose ile tam çalıştırma, yük testi, açık tema görsel kontrolü, gerçek ekran okuyucu testi, kullanıcının kendi veritabanıyla çalıştırma (`DB_PASSWORD` bu çalışmada yoktu).
