# API sözleşmesi — Paketler, yetkiler, bekleme listesi, veri kalitesi

Backend ve frontend bu sözleşmeye birebir uyar. Tüm yanıtlar mevcut `ApiResponse<T>` zarfını kullanır:
`{ "success": boolean, "message": string|null, "data": T }`. Hatalar mevcut `ErrorResponse` biçimindedir.

Geriye dönük uyumluluk için `/api/v1/enterprise/*` uçları `ApiResponse` zarfı olmadan ham nesne döndürür. Frontend `_meta` alanını kök nesneden okur.

Paket kimlikleri: `FREE`, `PRO`, `TEAM`. Özellik anahtarları `docs/PLANS.md` matrisindekilerle aynıdır:
`globe.core, layer.aircraft, layer.cameras, dashboards.basic, country.intel, watchlist.local, watchlist.sync,
markets.realtime, alerts, history, export, briefing.ai, layouts, api, license.commercial, support`.

## 1. `GET /api/v1/plans`

```json
{
  "success": true, "message": null,
  "data": {
    "currency": "TRY",
    "plans": [
      { "id": "FREE", "priceMonthly": 0,    "priceYearly": 0,     "purchasable": true,  "highlighted": false, "status": "LIVE" },
      { "id": "PRO",  "priceMonthly": 199,  "priceYearly": 1990,  "purchasable": false, "highlighted": true,  "status": "WAITLIST" },
      { "id": "TEAM", "priceMonthly": 1490, "priceYearly": 14900, "purchasable": false, "highlighted": false, "status": "WAITLIST", "seats": 5 }
    ],
    "features": [
      {
        "key": "alerts",
        "status": "COMING_SOON",
        "tiers": {
          "FREE": { "included": false, "limit": null },
          "PRO":  { "included": true,  "limit": "20" },
          "TEAM": { "included": true,  "limit": "200" }
        }
      }
    ]
  }
}
```

- `status` (plan): `LIVE` | `WAITLIST`. `status` (özellik): `LIVE` | `COMING_SOON`.
- `limit` serbest kısa metindir (`"20"`, `"90d"`, `"24h"`, `"1000/day"`, `"60s"`) veya `null`.
- Görünen metinler (ad, açıklama) **frontend i18n sözlüğündedir**; backend yalnızca anahtar ve değer döner.

## 2. `GET /api/v1/me/entitlements`

Hesap sistemi gelene kadar herkes anonim `FREE` kullanıcıdır.

```json
{ "success": true, "message": null,
  "data": { "plan": "FREE", "anonymous": true,
            "features": { "globe.core": true, "alerts": false, "export": false },
            "limits": { "aircraftRefreshSeconds": 60, "historyHours": 24, "watchlistSymbols": 10 } } }
```

## 3. `POST /api/v1/waitlist`

İstek: `{ "email": "a@b.com", "plan": "PRO", "locale": "tr", "consent": true }`

- `email`: zorunlu, geçerli e-posta, en fazla 254 karakter, küçük harfe çevrilip saklanır.
- `plan`: `PRO` | `TEAM`. `locale`: `tr` | `en`. `consent`: `true` olmak zorunda (KVKK açık rıza).
- Başarılı: **202** `{ "success": true, "message": "WAITLIST_ACCEPTED", "data": { "accepted": true } }`.
  Aynı e-posta + plan tekrar gönderilirse yine 202 döner (e-postanın kayıtlı olup olmadığı sızdırılmaz).
- Doğrulama hatası: **400** `ErrorResponse`. Hız sınırı: **429** `ErrorResponse` (`Retry-After` başlığı ile).
- IP adresi saklanmaz.

## 4. Veri kalitesi meta alanı (`/api/v1/enterprise/finance|commodity|tech`)

Bu üç yanıtın kök nesnesine `_meta` eklenir. Anahtarlar yanıttaki bölüm anahtarlarıdır:

```json
"_meta": {
  "forex":       { "source": "open.er-api.com", "asOf": "2026-12-17T00:00:00Z", "quality": "DAILY" },
  "centralBanks":{ "source": "Static reference", "asOf": "2026-11-09", "quality": "STATIC" }
}
```

`quality`: `LIVE` (dakikalar içinde güncel) | `DAILY` | `STATIC` (elle girilmiş referans) | `SIMULATED`
| `STALE` (sağlayıcıya ulaşılamadı, önbellek gösteriliyor). `asOf` ISO-8601 tarih/zaman veya `null`.
Frontend `_meta` yoksa rozet göstermez; `LIVE` rozetini yalnızca `quality = LIVE` iken yakar.
Rastgele üretilmiş veri (siber saldırı akışı, Polymarket) **kaldırılır**; geçmişte kalmış toplantı tarihleri `null` olur.
