# Horus Eye — Production Readiness Değerlendirmesi

**Tarih:** 2026-12-16 · **Sonuç:** 🔴 **NOT READY** — 9 P0 blocker mevcut

---

## 1. Alan bazlı readiness tablosu

| Alan | Durum | Gerekçe |
|---|---|---|
| Kritik işlevlerin tamamlanması | 🔴 NOT READY | REST Countries kırık → boş DB'de küre yok; emtia/siber sahte |
| Güvenlik | 🔴 NOT READY | Auth yok, hız sınırı yok, güvenlik başlığı yok, npm audit açık |
| Veri bütünlüğü | 🟡 PARTIALLY READY | Flyway+validate var; sync yarışı, soft-delete, runtime dış API |
| Error handling | 🟡 PARTIALLY READY | GlobalExceptionHandler var; 500/404 karışık, upstream 200 mask |
| Monitoring | 🔴 NOT READY | Metrik/alert yok |
| Logging | 🟡 PARTIALLY READY | Konsol log var; yapılandırılmış log/korelasyon yok |
| Alerting | 🔴 NOT READY | Yok |
| Backup | 🔴 NOT READY | Strateji yok |
| Restore | 🔴 NOT READY | Test edilmemiş |
| Disaster recovery | 🔴 NOT READY | Tanımsız |
| Deployment | 🟡 PARTIALLY READY | Compose var; CI kırık, dev akışı kırık |
| Rollback | 🔴 NOT READY | Prosedür yok |
| Performance | 🔴 NOT READY | Küre per-frame işi + blocking çağrılar |
| Accessibility | 🔴 NOT READY | Klavye/focus/kontrast/dokunma hedefi eksik |
| Privacy | 🟡 PARTIALLY READY | Kullanıcı verisi yok; 3. taraf font/akış, politika yok |
| Legal requirements | 🔴 NOT READY | Lisans dosyası yok, gizlilik/KVKK metni yok |
| Customer support | 🔴 NOT READY | Kanal yok |
| Documentation | 🟡 PARTIALLY READY | README + ISSUES + ROADMAP var; bu denetimle zenginleşti; README drift |
| Incident management | 🔴 NOT READY | Yok |
| Data export | 🔴 NOT READY | Yok |
| Account deletion | 🟠 NOT APPLICABLE (henüz hesap yok) | M5'te gerekli |
| Operational costs | 🟡 UNVERIFIED | VPS tahmini $5–20/ay; ölçüm yok |

## 2. Production blocker listesi (P0)

1. CI hiç çalışmıyor (OPS-01)
2. Boş DB'de ülke verisi yok (DATA-01)
3. Auth/hız sınırı yok (SEC-01)
4. Küre render döngüsü zone içi + frame başına iş (FE-01+yeni)
5. Küre destroy sızıntısı (FE-02)
6. `.dockerignore` yok → secret context'e sızıyor
7. Equibles anahtarı ifşa (rotasyon)
8. Dev akışı kırık (compose ports)
9. `strip-geojson.mjs` veri bozuyor
10. Sahte/simüle veri canlı yüzeyde (DATA-03/05/06)

## 3. P1 "hazır olmadan önce kesin"

- Veri zarfı (`asOf/stale/source`) ve bayat/statik veri düzeltmeleri (DATA-02/04/07/08)
- Feed proxy cache + 502, error code düzeltmeleri
- Single-flight cache + scheduler'lı arka plan yenileme
- Güvenlik başlıkları, CORS duplicate, npm audit, non-root container
- Küre performans borcu (updateLod, LOD parse, OnPush)
- FE-03 (hata panoyu silmesi), UX-01/02/03/05
- Test altyapısı: Testcontainers + println testlerinin düzeltilmesi + CI kapıları

## 4. Go / No-Go kriterleri (M0 sonrası ilk "preview" yayını)

- [ ] CI master'da yeşil; `mvn verify` + `npm build/test` + audit geçiyor
- [ ] Temiz DB'den ayağa kalkışta tüm panolar veri gösteriyor (seed migration)
- [ ] Dış uçlarda en az IP bazlı hız sınırı + SSE limiti var
- [ ] Küre 10 dakika açık kaldığında bellek stabil (listener/sahne dispose)
- [ ] Simüle veri belirgin etiketli veya kaldırılmış
- [ ] Secret'lar build context'ine girmiyor; anahtar rotasyonu yapılmış

## 5. Sonuç

Bugün **gerçek kullanıcılarla production'da çalıştırılmamalı**. M0 (~1–1.5 hafta tek dev) tamamlanınca sınırlı bir **private preview** mümkün; M1 sonrası **public beta**; M5 sonrası **ödeme alınabilir**.
