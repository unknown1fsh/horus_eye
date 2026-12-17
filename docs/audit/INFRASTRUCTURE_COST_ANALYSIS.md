# Horus Eye — Altyapı ve Maliyet Analizi (Infrastructure & Cost Analysis)

**Rol:** DevOps & Infrastructure Specialist · **Tarih:** 2026-12-16

> Hosting fiyatları 2026-12-16 itibarıyla tahmini aralıklardır; bağımsız olarak her sağlayıcının resmî fiyat sayfasından teyit edilmelidir. Ücretsiz planlar production güvenilirliği için otomatik kabul edilmedi.

---

## 1. Mevcut altyapı envanteri

| Bileşen | Lokasyon | Sorun |
|---|---|---|
| Docker Compose (4 servis) | `docker/docker-compose.yml` | Postgres/Redis host portu yok; env iletimi eksik; resource limit yok; root container |
| Dockerfile (backend/frontend) | `docker/` | Floating tag'ler, Maven cache katmanı yok, `-DskipTests` |
| nginx | `docker/nginx.conf` | SSE ayarı yok, gzip yok, güvenlik başlığı yok, `server_tokens` yok |
| GitHub Actions (3 workflow) | `.github/workflows/` | `main` dinliyor, dal `master` → hiç çalışmadı |
| Preflight script | `scripts/preflight.mjs` | Windows'a kilitli (`net start postgresql-x64-18`), env kontrolü yok |
| Dev DB | host Postgres/Memurai | Docker ile host akışı çelişkili |
| `.dockerignore` | yok | Secret sızma vektörü |

## 2. Bulgular (infra)

1. **CI hiç çalışmadı** (OPS-01) — en yüksek öncelikli tek satırlık düzeltme.
2. **Dev akışı kırık:** compose Postgres/Redis portu publish etmiyor, host dev bekliyor.
3. **Env iletimi eksik:** `EQUIBLES_CACHE_TTL_MINUTES`, `FEED_CACHE_TTL`, `DB_NAME`, `DB_USER` inert.
4. **Resource limit yok:** `MaxRAMPercentage` cgroup limiti olmadan anlamsız.
5. **Base image'ler floating tag**; Maven cache katmanı yok.
6. **nginx:** SSE buffering/timeout, gzip, güvenlik başlıkları, `X-Forwarded-*`, `server_tokens off` yok.
7. **Root container'lar**, 8080 host'a açık, Postgres `postgres` süper kullanıcı.
8. **Observability yok:** metrik, trace, alerting.
9. **Backup/DR yok** (pg_dump cron/restore testi).
10. **Preflight Windows'a özel**, port dışı env doğrulaması yok.
11. **`strip-geojson.mjs` idempotent değil**, `build_cities_db.py` eski path'e yazıyor.
12. **PR'lerde docker build tetiklenmiyor.**

## 3. Hedef ortam: "tek VPS + compose" (önerilen ilk production)

```
[Cloudflare / ücretsiz TLS] → [VPS: nginx (80/443) → Angular static + backend:8080]
                                        └→ Postgres (iç ağ) + Redis (iç ağ)
Backup: günlük pg_dump → S3-uyumlu depolama (ör. Cloudflare R2 / Hetzner Storage Box)
```

**Neden:** Tek geliştirici için en düşük operasyon yükü. Yatay ölçek gerekirse LB + ikinci/replika backend eklenebilir.

## 4. Hosting karşılaştırması (nitel)

| Sağlayıcı | Artı | Eksi | Kullanım senaryosu |
|---|---|---|---|
| Oracle Cloud Free | ARM 4 vCPU/24GB ücretsiz tier | Tier kısıtları, hesap kapatma riski | Deneme / hobi |
| Hetzner | Fiyat/performans iyi, AB | AB dışından gecikme | $5–20/ay VPS |
| DigitalOcean | Basit, iyi döküman | Fiyat biraz yüksek | $6–24/ay droplet |
| Fly.io | Edge deploy, kolay | Fiyat/ölçek öngörüsü | Küçük uygulama |
| Railway / Render | En kolay deploy | Sleep/limited free; veri dışarıda | Prototip |
| AWS / Azure / GCP | Kurumsal, geniş | Maliyet karmaşık, ops yükü | Kurumsal müşteri |
| Cloudflare (Pages/Workers/R2) | Ücretsiz CDN/TLS/objektif depolama | Backend için Workers sınırı | Frontend CDN + R2 backup |
| Supabase | Postgres + auth hazır | Vendor lock-in | Hızlı MVP (auth) |
| Self-host VPS | Tam kontrol, KVKK dostu | Bakım sizin | **Önerilen** |

## 5. Bütçe senaryoları

| Aylık bütçe | Kurulum | Kaynak limitleri | Production uygunluğu |
|---:|---|---|---|
| **$0** | Oracle Free ARM + Cloudflare TLS + R2(10GB) backup | RAM/CPU sınırı, tier riski | ⚠️ Geliştirme/deneme; SLA yok |
| **$5–10** | Hetzner CX22/CPX11 ~2vCPU/4GB + Cloudflare | ~4GB RAM, 1-2 servis | ✅ küçük trafik (10–50 kullanıcı) |
| **$20–50** | Hetzner CPX21/31 (4-8GB) + managed/backup | 4 vCPU/8GB, replika yok | ✅ 100–300 kullanıcı (tahmini) |
| **$100+** | 2× VPS + LB + managed Postgres + Redis + monitoring | Yatay ölçek | ✅ 1.000+ kullanıcı (tahmini) |

**Gizli maliyetler:** egress, object storage, domain (~$10/yıl), TLS (ücretsiz Let's Encrypt), upstream API ücretli planlar (Equibles, OpenSky OAuth).

## 6. Production hardening kontrol listesi

- [ ] `USER app` non-root container
- [ ] Yalnız 80/443 dışa açık; backend/Postgres/Redis iç ağda
- [ ] nginx: TLS (Let's Encrypt/certbot), HSTS, CSP, gzip, SSE location
- [ ] Compose `mem_limit`/`cpus`
- [ ] Secret'lar `.env` (dosya izni 600) veya secret manager; repo'ya asla
- [ ] Günlük `pg_dump` + haftalık offsite + restore testi
- [ ] Healthcheck + uptime monitoring (UptimeRobot/BetterStack)
- [ ] Metrik: Micrometer + Prometheus (veya basit `/actuator/prometheus`)
- [ ] Log rotasyonu + merkezi log (opsiyonel)
- [ ] CI: build+test+audit+image push (master)
- [ ] Rollback: imaj tag ile önceki sürüme dönüş prosedürü
- [ ] Domain + KVKK aydınlatma/gizlilik sayfası (M5)

## 7. Öneri

İlk production için **$5–20/ay Hetzner/DO VPS + Cloudflare + R2 backup + compose**, tek geliştirici için en düşük operasyon yükü. Kubernetes/mikroservis gereksiz; önce M0–M1 hardening.
