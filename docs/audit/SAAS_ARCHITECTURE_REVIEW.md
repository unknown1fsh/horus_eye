# Horus Eye — SaaS / Çoklu Kiracı Mimari Değerlendirmesi

**Tarih:** 2026-12-16

---

## 1. Durum tespiti

Horus Eye bugün **SaaS değildir** ve **multi-tenant değildir**: kullanıcı hesabı, oturum, rol, abonelik, ödeme yok. Tek kullanıcı / kurulum başına tek veri kümesi modeli çalışıyor. Bu nedenle bu rapor "mevcut SaaS mimarisini değerlendirmek" değil, **SaaS'a dönüşüm için gerçekçi minimum yol** öneriyor.

Kural: **Kullanıcı ihtiyacı doğrulanmadan multi-tenant mimari kurma.** (YAGNI)

## 2. Ticari hedef önerisi: "SaaS-lite + self-host OSS"

| Katman | Model | Ne içerir |
|---|---|---|
| Community/Self-host | OSS + Docker | Tüm dashboard, katmanlar; kendi verinizle; lisans (AGPL/MIT seçimi) |
| Cloud Free | Hosted | Sınırlı pano, kişisel kullanım, reklamsız değilse bile basit |
| Cloud Pro | Abonelik | Watchlist, alert, export, daha uzun geçmiş, daha yüksek API limiti |
| Business / API | Abonelik | Takım/org, API + MCP, ticari lisans, webhook, SLA |
| On-prem Enterprise | Yıllık lisans | Kurumsal kurulum, destek, özelleştirme |

## 3. Tenancy modeli önerisi

| Model | Ne zaman | Karar |
|---|---|---|
| Single-tenant (kurulum başına bir veri) | Self-host / on-prem | **Şimdi bu** |
| Shared DB + `tenant_id` (Row-Level Security) | Cloud SaaS küçük/orta ölçek | **Önerilen ilk SaaS hedefi** |
| Schema per tenant | Orta-enterprise | DEFER |
| DB per tenant | Enterprise | DEFER |

**Gerekçe:** Tek geliştirici + küçük veri hacmi + düşük operasyon maliyeti. PostgreSQL RLS ile `tenant_id` izolasyonu yeterli; ayrı schema/DB operasyonel yüktür.

## 4. SaaS için gerekli yetenekler (boşluk listesi)

| Yetenek | Durum | Öncelik |
|---|---|---|
| Tenant kimliği / context propagation | ❌ | M5 |
| Kullanıcı modeli + auth (email/OAuth) | ❌ | M5 |
| Rol / yetki (RBAC: owner, member, viewer) | ❌ | M5 |
| Organizasyon + davet | ❌ | M5 |
| Plan / abonelik / ödeme (Stripe veya TR: iyzico/Paddle) | ❌ | M5 |
| Kullanım ölçümü (feed call, API call, MCP call) | ❌ | M5 |
| Kota yönetimi | ❌ | M5 |
| Feature flag'ler | ❌ | M4/M5 |
| Tenant-bazlı cache | ❌ | M5 (Redis key prefix) |
| Tenant-bazlı arka plan işleri | ❌ | M5 |
| Tenant veri export / silme (KVKK) | ❌ | M5 |
| White-label / branding | ❌ | M7 |
| Billing portal / fatura | ❌ | M5 |
| Audit log (kim ne yaptı) | ❌ | M5 |

## 5. SaaS'a minimal geçiş adımları

1. **Auth temel:** Spring Security + JWT/oturum cookie; kullanıcı tablosu; email doğrulama.
2. **Tenant şeması:** `users`, `organizations`, `memberships`, `subscriptions`, `usage_events`. RLS politikaları.
3. **Planlar & kota:** Free/Pro/API limitleri; feed ve API sayaçları Redis'te.
4. **Ödeme:** Stripe Checkout + webhook (TR için iyzico alternatif); imzalı webhook doğrulaması gerekli.
5. **Self-serve onboarding:** kayıt → kısa sihirbaz → ilk pano.
6. **Self-host koruması:** OSS dağıtımı ile cloud SaaS farkını lisans/sözleşme ile net ayır.

## 6. Tenant izolasyon testleri (gelecekte)

- Her API çağrısı `tenant_id = current()` filtresine tabi; RLS bypass yok.
- `GET /items` bir tenant başka tenant verisini göremez (negatif test).
- Cache key'i tenant prefixli; yetkisiz cache erişimi imkânsız.
- Arka plan job'ları tenant context'ini taşır.
- Export/silme yalnız yetkili kullanıcı ve audit'li.

## 7. Multi-tenant'a GEREK OLMAYABİLECEK durum

Tek geliştirici için önce **kullanıcı-hesabı + local subscription** bile yeterli ilk gelir için. Multi-tenant şema M5'te "gerçek cloud hedefi" kesinleşince eklenmeli; şimdi eklenirse sadece operasyonel borç getirir.

## 8. Karar

SaaS dönüşümü **değerli ama zamanı gelmemiş**; önce M0–M2 (stabilite, veri güveni) bitmeli. M5 için yukarıdaki boşluk listesi backlog'a alındı (bkz. `PRIORITIZED_BACKLOG.md`).
