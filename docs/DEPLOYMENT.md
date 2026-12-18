# Horus Eye — Tek VPS kurulum ve dağıtım rehberi

Bu rehber Free sürümü `docker compose` ile tek bir Linux VPS üzerinde (2 vCPU / 4 GB RAM yeterli)
yayına almayı anlatır. Caddy internete 80 ve 443 portlarından hizmet verir ve trafiği
`127.0.0.1:8088` üzerindeki nginx'e iletir. Nginx yalnızca loopback'e bağlı olduğu için uzaktan
doğrudan erişilemez. Backend, PostgreSQL ve Redis Compose ağı içinde kalır. Backend ve nginx
ayrıcalıksız kullanıcılarla çalışır.

## 1. Ön koşullar

- Docker Engine 28.0 veya üstü, Docker Compose v2 ve host üzerinde Caddy. Eski Docker sürümlerinde
  loopback'e yayımlanan portlara aynı yerel ağdan erişilebilir. [Docker port yayımlama belgeleri](https://docs.docker.com/engine/network/port-publishing/).
- Alan adı (A kaydı VPS IP'sine yönlendirilmiş)
- VPS'te 80 ve 443 portları açık
- `git` (veya imajları çekmek için GHCR erişimi)

## 2. Ortam değişkenleri

Repo kökünde `.env` dosyasını `.env.example`'dan kopyalayın ve doldurun:

```bash
cp .env.example .env
chmod 600 .env
```

| Değişken | Zorunlu | Açıklama |
|---|---|---|
| `DB_PASSWORD` | Evet | PostgreSQL yönetici şifresi (güçlü, rastgele). |
| `DB_USER` | Hayır | Backend veritabanı rolü (varsayılan `postgres`). Üretimde aşağıdaki ayrı rolü kullanın. |
| `DB_APP_PASSWORD` | Hayır | Backend veritabanı rolünün parolası. Boşsa `DB_PASSWORD` kullanılır. |
| `ALLOWED_ORIGIN` | Evet | Tarayıcı CORS kaynağı; prod'da `https://alanadi.com` olmalı. |
| `HTTP_PORT` | Hayır | Host loopback portu (varsayılan `8088`). Değişirse Caddy hedefindeki portu da değiştirin. |
| `EQUIBLES_API_KEY` | Hayır | Boşsa ABD hisse/FRED verileri kapalıdır, istek atılmaz. |
| `EQUIBLES_CACHE_TTL_MINUTES` | Hayır | Equibles önbellek süresi (varsayılan 360 dk). |
| `RATE_LIMIT_ENABLED` | Hayır | Hız sınırı açık/kapalı (varsayılan `true`). |
| `RATE_LIMIT_DEFAULT_PER_MINUTE` | Hayır | `/api/**` için IP başına dakikalık istek (varsayılan `120`). |
| `RATE_LIMIT_WAITLIST_PER_HOUR` | Hayır | `POST /api/v1/waitlist` için IP başına saatlik istek (varsayılan `5`). |
| `RATE_LIMIT_TRUST_FORWARDED` | Hayır | Güvenilen proxy zincirinde `X-Forwarded-For` kullanımı (prod varsayılanı `true`). |
| `RATE_LIMIT_TRUSTED_PROXY_HOPS` | Hayır | Backend ile istemci arasındaki güvenilen proxy sayısı (prod Compose varsayılanı `2`). |
| `STREAM_MAX_CONNECTIONS_PER_IP` | Hayır | SSE için IP başına eşzamanlı bağlantı (varsayılan `3`). |
| `STREAM_MAX_CONNECTIONS` | Hayır | SSE toplam eşzamanlı bağlantı (varsayılan `500`). |

> `.env` asla git'e commit edilmez ve `.dockerignore` sayesinde imaj build context'ine girmez.

## 3. İlk kurulum

Üretimde ayrı bir veritabanı rolü kullanmak için aşağıdaki rol kurulumunu uygulamayı başlatmadan önce yapın.

```bash
git clone <repo-url> /opt/horus-eye
cd /opt/horus-eye
cp .env.example .env
# .env içindeki DB_PASSWORD, ALLOWED_ORIGIN değerlerini düzenleyin
docker compose --env-file .env -f docker/docker-compose.yml up -d --build
```

Backend, `SPRING_PROFILES_ACTIVE=prod` ile başlar:

- Flyway migration'ları çalışır (`V1` şema, `V2` feed_event, `V3` ülke seed'i, `V4` waitlist).
  Ülke verisi artık çalışma zamanında dış API'den çekilmez; boş veritabanında da küre dolu gelir.
- Swagger / OpenAPI (`/api-docs`, `/swagger-ui.html`) kapalıdır.
- Actuator yalnızca `/actuator/health` ve `/actuator/info` açar; hata yanıtlarında stacktrace yoktur.
- Healthcheck `GET /actuator/health` üzerinden `UP` bekler.

Durum kontrolü:

```bash
docker compose --env-file .env -f docker/docker-compose.yml ps
curl -fsS http://127.0.0.1:8088/api/v1/plans
```

> `/actuator/health` nginx üzerinden dışarı açılmaz; backend durumunu compose healthcheck'i
> (`docker compose -f docker/docker-compose.yml ps`) veya
> `docker compose -f docker/docker-compose.yml exec backend wget -qO- http://localhost:8080/actuator/health` gösterir.

Yeniden deploy:

```bash
git pull
docker compose --env-file .env -f docker/docker-compose.yml up -d --build
```

### Eski kurulumlarda Flyway baseline

Flyway öncesinden kalan ve `flyway_schema_history` tablosu bulunmayan bir veritabanında
önce yedek alın. Şemanın `V1__init.sql` ile aynı durumda olduğunu doğrulayıp uygulamanın
kullanacağı veritabanı rolüyle aşağıdaki komutu bir kez çalıştırın. Parolayı Flyway CLI'ya
`FLYWAY_PASSWORD` üzerinden verin.

```bash
flyway -url="$DATABASE_URL" -user="$DB_USER" -baselineVersion=1 baseline
```

Komuttan sonra uygulama açılışta `V2` ve sonraki migration'ları uygular. Boş veritabanında
Flyway `V1` ile başlar. Mevcut bir Flyway geçmişi varsa normal deploy adımlarını kullanın.
[Flyway baseline belgeleri](https://documentation.red-gate.com/flyway/reference/commands/baseline).

### PostgreSQL uygulama rolü

İlk kurulumda `docker compose --env-file .env -f docker/docker-compose.yml up -d --wait postgres`
ile yalnızca PostgreSQL servisini başlatın. Mevcut bir kurulumda rolü değiştirirken backend'i durdurun.

```bash
docker compose --env-file .env -f docker/docker-compose.yml exec postgres psql -U postgres -d horus_eye
```

```sql
CREATE ROLE horus_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
\password horus_app
GRANT CONNECT ON DATABASE horus_eye TO horus_app;
GRANT USAGE, CREATE ON SCHEMA public TO horus_app;

-- Daha önce yönetici rolüyle oluşturulmuş uygulama tabloları varsa:
ALTER TABLE IF EXISTS public.continents OWNER TO horus_app;
ALTER TABLE IF EXISTS public.countries OWNER TO horus_app;
ALTER TABLE IF EXISTS public.feed_event OWNER TO horus_app;
ALTER TABLE IF EXISTS public.waitlist_signup OWNER TO horus_app;
ALTER TABLE IF EXISTS public.flyway_schema_history OWNER TO horus_app;
```

Ortam dosyasında `DB_USER=horus_app` ve `DB_APP_PASSWORD` değerini ayarlayıp backend'i
yeniden oluşturun. `DB_PASSWORD` PostgreSQL yönetici parolası olarak kalır.

## 4. Geliştirme (port publish)

Prod compose dosyası DB/Redis portlarını dışarı açmaz. Yerel geliştirmede ayrı override dosyasını bindirin:

```bash
docker compose --env-file .env \
  -f docker/docker-compose.yml \
  -f docker/docker-compose.dev.yml \
  up -d --wait postgres redis
```

Bu override `5432` (Postgres), `6379` (Redis) ve `8080` (backend) portlarını yalnızca geliştirme için host'a açar.
Geliştirmede dev profiliyle Swagger'ı açmak isterseniz `SPRING_PROFILES_ACTIVE=dev` verebilirsiniz; prod'da profili değiştirmeyin.

## 5. TLS (HTTPS)

Host üzerindeki Caddy'nin `Caddyfile` dosyasına alan adınızı ve loopback hedefini ekleyin.
[Caddy otomatik HTTPS belgeleri](https://caddyserver.com/docs/automatic-https).

```caddyfile
alanadi.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:8088
    header Strict-Transport-Security "max-age=31536000; includeSubDomains"
}
```

Caddy, 80 numaralı portta HTTP isteklerini HTTPS'ye yönlendirir ve TLS'yi 443 numaralı portta sonlandırır.
Yapılandırmayı `caddy validate --config /etc/caddy/Caddyfile` ile kontrol edin ve
`sudo systemctl reload caddy` ile yükleyin. Yönlendirmeyi `curl -I http://alanadi.com` ve
uygulamayı `curl -fsS https://alanadi.com/api/v1/plans` ile kontrol edin.

Caddy istemciden gelen `X-Forwarded-For` değerlerinin yerine gördüğü istemci adresini yazar.
Nginx zincire Caddy'nin adresini ekler. Backend, sağdan ikinci adresi seçmek için
`RATE_LIMIT_TRUSTED_PROXY_HOPS=2` kullanır. Yalnızca nginx içeren bir zincirde değer `1` olur.
[Caddy reverse proxy belgeleri](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).

Nginx genel erişim kaydı IP ve URL içermez. Bekleme listesi uç noktasında nginx erişim ve hata kaydı kapalıdır.
Caddy örneğinde erişim kaydı etkin değildir.

## 6. Yedekleme (pg_dump + cron)

Günlük yedek için host crontab'ına ekleyin (`crontab -e`):

```cron
# Her gün 03:15'te sıkıştırılmış yedek al, 14 günden eskiyi sil
15 3 * * * cd /opt/horus-eye && docker compose -f docker/docker-compose.yml exec -T postgres sh -c 'pg_dump -U postgres -d horus_eye' | gzip > /var/backups/horus-eye/horus_eye_$(date +\%F).sql.gz && find /var/backups/horus-eye -name '*.sql.gz' -mtime +14 -delete
```

- `/var/backups/horus-eye` dizinini oluşturmayı ve yedekleri VPS dışına (S3/SFTP vb.) kopyalamayı ihmal etmeyin.
- Geri yükleme testi:
  ```bash
  gunzip -c /var/backups/horus-eye/horus_eye_YYYY-MM-DD.sql.gz | \
    docker compose -f docker/docker-compose.yml exec -T postgres psql -U postgres -d horus_eye
  ```
- `pgdata` volume'u tek başına yedek değildir; düzenli `pg_dump` ve restore testi gerekir.

## 7. Hız sınırı ve SSE ayarları

Değerler `application.properties` içinde `app.rate-limit.*` ve `app.stream.*` olarak tanımlıdır ve
ortam değişkenleriyle ezilebilir:

```properties
app.rate-limit.enabled=true
app.rate-limit.default-requests-per-minute=120
app.rate-limit.waitlist-requests-per-hour=5
app.rate-limit.trust-forwarded=false   # prod profilinde true
app.rate-limit.trusted-proxy-hops=1    # prod Compose bu değeri varsayılan olarak 2 yapar
app.stream.max-connections-per-ip=3
app.stream.max-connections=500
```

- Limit aşımında **429** + `Retry-After` başlığı ve `ErrorCode = RATE_LIMITED` içeren `ErrorResponse` döner.
- `/actuator/health` ve `/api/` dışı yollar sınırlamadan muaftır; CORS preflight (`OPTIONS`) sayılmaz.
- SSE bağlantı limiti aşımında endpoint yine 429 + `Retry-After` döner.
- Bucket'lar bellek içindedir (Caffeine ile süresi dolan IP kayıtları temizlenir); çok instance'lı kurulumda
  her instance kendi limitini uygular — tek VPS kurulumu için tasarlanmıştır.
- Proxy arkasında `RATE_LIMIT_TRUST_FORWARDED=true` olmadan tüm istekler proxy IP'si olarak görünür ve
  limit yanlış uygulanır. Yalnızca güvendiğiniz proxy (nginx/Caddy) arkasında açın.

## 8. Ülke verisi kaynağı ve lisansı

`backend/src/main/resources/db/migration/V3__seed_countries.sql` dosyası
`scripts/generate-country-seed.mjs` betiğiyle üretilmiştir:

- Kaynak: `https://raw.githubusercontent.com/mledoze/countries/master/countries.json`
  (https://github.com/mledoze/countries)
- Lisans: **ODbL 1.0** (Open Database License) — atıf: mledoze/countries
- Yeniden üretme: `node scripts/generate-country-seed.mjs`
- REST Countries v3.1 kapandığı için çalışma zamanında dış ülke API'si çağrılmaz; backend yalnızca
  veritabanından okur. `/api/v1/countries/code/{isoCode}` yalnızca `^[A-Za-z]{2}$` biçimini kabul eder
  (yanlışsa 400), bulunamazsa 404 döner.
- Kaynak veride bulunmayan `population`, `timezone` ve `flag_url` alanları uydurulmadan `NULL`
  bırakılmıştır; ileride başka bir açık kaynak eklenirse bu alanlar doldurulabilir.
