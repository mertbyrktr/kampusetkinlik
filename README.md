# Kampüs Etkinlikleri · Sprint 11

Ahmet Mert Bayraktar · 2321032070

[Canlı Vercel adresi](https://ahmetmertbayraktar-frontend.vercel.app)

React, TypeScript ve Vite uygulaması `frontend/` klasöründedir. Sprint 6 kapsamında React Router ile 10 route, ortak EventsContext, etkinlik yönetimi ve form doğrulama tamamlanmıştır.

## Sprint 10 · Kayıt, giriş ve JWT

`backend/` altındaki Express API kayıt ve JWT ile giriş sağlar. Kullanıcılar kendi etkinliklerini düzenleyebilir ve silebilir. Etkinlik listeleme, arama, filtreleme ve detay rotaları herkese açıktır.

### Backend kurulumu

Node.js 22 veya üzeriyle repo kökünden çalıştır.

```sh
cd backend
npm install
cp -n .env.example .env
```

`backend/.env` içindeki `JWT_SECRET` alanına rastgele bir değer yaz ve `MONGODB_URI` değerini geliştirme veritabanına göre ayarla. Yerel MongoDB için örnek adresi kullanabilirsin. [Backend kurulum kılavuzunda](backend/README.md#kurulum) anahtar üretme komutu yer alır.

```sh
npm run seed
npm run dev
```

API varsayılan olarak `http://localhost:3000` adresinde çalışır.

### Seed ve Postman kontrolü

**Seed, hedef veritabanındaki etkinlikleri ve kullanıcıları siler.** Ayrı bir test veritabanı kullan. Seed, bir örnek kullanıcı ve o kullanıcıya ait altı etkinlik ekler.

Kayıt, giriş, JWT, sahiplik ve Sprint 9 okuma sorgularını Postman’de **Run collection** ile veya Newman’la çalıştırabilirsin. [Sprint 10 koleksiyonu](backend/requests/kampus-api.json)

| İstek | API sözleşmesi |
| --- | --- |
| `GET /health` | 200, öğrenci numarası ve sunucu zamanı |
| `POST /auth/register` | 201, herkese açık kullanıcı alanları |
| `POST /auth/login` | 200, `{token, user}` |
| `GET /auth/me` | 200, Bearer token sahibinin bilgileri |
| `GET /events` | 200, tarih sıralı liste |
| `GET /events?search=atölye&category=Atölye` | 200, başlık araması ve kategori filtresi |
| `GET /events/upcoming` | 200, UTC ile bugünden itibaren tarih ve saat sıralı liste |
| `GET /events/:id` | 200, etkinlik detayı veya 404 |
| `POST /events` | 201, Bearer token sahibine ait yeni etkinlik |
| `PATCH /events/:id` | 200, etkinlik sahibi için güncelleme |
| `DELETE /events/:id` | 204, etkinlik sahibi için silme |

Etkinlik tarihleri `GG-AA-YYYY` biçimindedir. API yanıt kodları, otomatik testler ve Newman komutu için [backend README](backend/README.md).

## Frontend kurulumu

```sh
cd frontend
npm install
npm run dev
```

Üretim derlemesi: `npm run build`. Derlemeyi yerelde açmak için `npm run preview`, kod kontrolü için `npm run lint`.

## Route listesi

| Adres | Sayfa |
| --- | --- |
| `/` | HomePage — Yaklaşan iki etkinlik |
| `/events` | EventsPage — Arama ve kategori filtresi |
| `/events/:id` | EventDetailPage — Etkinlik ayrıntısı |
| `/admin` | AdminPage — Liste, düzenleme ve onaylı silme |
| `/admin/new` | AddEventPage — Yeni etkinlik |
| `/admin/:id/edit` | EditEventPage — Etkinlik güncelleme |
| `/login` | LoginPage — Giriş formu |
| `/register` | RegisterPage — Kayıt formu |
| `/forgot-password` | ForgotPasswordPage — Şifre yenileme formu |
| `*` | NotFoundPage — Bilinmeyen adres veya etkinlik |

## Sprint 11 · Frontend ve API bağlantısı

Tüm frontend istekleri `src/api/client.ts` içindeki ortak Axios istemcisinden geçer. API adresi yalnızca `VITE_API_BASE_URL` ile ayarlanır; Bearer token istek interceptor’ında eklenir. `src/data` kaldırılmıştır.

Frontend'i başlatmadan önce `cd frontend` ve `cp -n .env.example .env` çalıştır. `VITE_API_BASE_URL` backend adresi olmalı. Backend `.env` dosyasında `CORS_ORIGIN` frontend adresiyle harfi harfine eşleşmelidir (yerelde `http://localhost:5173`). İki sunucuyu da çalıştır. `.env` dosyaları repoya eklenmez.

- Liste ve detay API’den gelir; yükleniyor, hata, boş ve bulunamadı mesajları vardır.
- Ana sayfa `/events/upcoming` kullanır. Arama ve kategori `/events` sorgu parametreleriyle backend’de uygulanır.
- Kayıt gerçek kullanıcı oluşturur; ardından giriş sayfası açılır. Aynı e-posta ve yanlış şifre hataları formda gösterilir.
- Giriş token’ı localStorage’a kaydedilir; yenilemede `/auth/me` oturumu doğrular. Menüde ad ve Çıkış görünür. Çıkış token’ı siler.
- Yönetim, ekleme ve düzenleme giriş gerektirir. Düzenle/Sil yalnızca sahibine görünür; doğrudan düzenleme adresinde de sahiplik denetlenir.
- Ekleme, güncelleme ve silme önce API’yi bekler, ardından ortak listeyi günceller. Formlar istek sırasında kilitlenir; aynı anda çift gönderim önlenir.
- API tarihleri `GG-AA-YYYY`, tarih kutuları `YYYY-AA-GG` kullanır; dönüşüm servis ve düzenleme formunda yapılır.
- Backend CORS yalnızca `CORS_ORIGIN` ile eşleşen tarayıcı origin’ine izin verir.

Kontrol: `frontend` içinde `npm ci`, `npm run build`, `npm run lint`; ayrı test MongoDB’si çalışırken `backend` içinde `npm test`. Sprint 11’in GitHub sürümünde 18 backend testi ve gerçek tarayıcı kontrolleri geçti. Vercel giriş noktası için repo kökünde `npm run test:deployment` çalıştırılır. Yeni Vercel dağıtımı ayrıca canlı API üzerinden kontrol edilmelidir.

Şifre yenileme sayfası önceki sprintin demosudur; backend şifre yenileme endpoint’i sağlamaz.

## Vercel

Frontend ve API aynı Vercel projesinde yayımlanır. Dashboard’daki **Root Directory** repo kökü olmalı: önceki `frontend` değerini kaldır. Framework Preset **Other** olmalı. Kök `vercel.json`, iki klasörün bağımlılıklarını kurar, frontend’i derler ve `frontend/dist` dosyalarını yayımlar. Dashboard’da eski build/output override’ları varsa kaldır.

Production ortam değişkenleri:

| Anahtar | Değer |
| --- | --- |
| `VITE_API_BASE_URL` | `/api` |
| `MONGODB_URI` | Atlas bağlantı adresi; yalnızca sunucuda saklanır |
| `JWT_SECRET` | Güçlü rastgele anahtar; yalnızca sunucuda saklanır |
| `JWT_EXPIRES_IN` | `1h` |
| `CORS_ORIGIN` | `https://ahmetmertbayraktar-frontend.vercel.app` |
| `NODEJS_HELPERS` | `0` — HTTP gövdesini Express ayrıştırır |

Ortam değişkenlerini ayarladıktan sonra yeniden deploy et. `VITE_API_BASE_URL` derleme sırasında zorunludur; API adresi eksik bir build yayımlanmaz. Secret değerlerini `VITE_` önekiyle tanımlama ve repoya ekleme.

`api/index.js`, mevcut Express API’sini `/api` altında çalıştırır. Örneğin canlı health adresi `/api/health`, etkinlikler `/api/events` olur. SPA yönlendirmesi `/api` yollarını yutmaz. MongoDB bağlantısı aynı sunucu örneğindeki istekler arasında paylaşılır; başarısız başlangıç sonraki istekte tekrar denenir. Yerelde `backend` API yolları `/health`, `/events`, `/auth` olarak kalır.

Atlas erişim kuralları Vercel sunucularından bağlantıya izin vermelidir. Üretimde otomatik seed çalışmaz; mevcut veri silinmez.

Önceki sprintler `sprint1/`, `sprint2/` ve `sprint3/` klasörlerinde korunmuştur. Güncel dosya yapısı için [frontend README](frontend/README.md).
