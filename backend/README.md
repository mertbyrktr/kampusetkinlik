# Kampüs Etkinlikleri API · Sprint 11

Ahmet Mert Bayraktar · **2321032070**

Express API kullanıcıları ve etkinlikleri MongoDB’de saklar. Kayıt sırasında parola bcrypt ile hash’lenir. Giriş, etkinlik yazma işlemlerinde kullanılacak bir JWT verir.

## Kurulum

Node.js 22 veya üzeri gerekir. Repo kökünden çalıştır:

```sh
cd backend
npm install
cp -n .env.example .env
```

Yerel MongoDB için örnek `MONGODB_URI` değerini kullanabilirsin. Atlas kullanıyorsan kendi bağlantı adresini ve veritabanı yolunu `backend/.env` dosyasına yaz. JWT anahtarını üretmek için aşağıdaki komutu çalıştır ve çıktıyı `.env` dosyasında `JWT_SECRET` olarak ayarla. `.env` Git tarafından yok sayılır.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Sunucu, `JWT_SECRET` boşsa veya örnek değerle bırakılmışsa başlamaz. `JWT_EXPIRES_IN` varsayılan olarak `1h` değerini kullanır.

İlk kurulumda örnek veriyi yükle, ardından sunucuyu başlat:

```sh
npm run seed
npm run dev
```

**Seed, hedef veritabanındaki etkinlikleri ve kullanıcıları silip bir örnek kullanıcı ve ona ait altı örnek etkinlik yükler.** Şemayı denemek için ayrı bir geliştirme veya test veritabanı kullan. Normal sunucu başlangıcı seed çalıştırmaz.

API varsayılan olarak `http://localhost:3000` adresinde çalışır. `PORT` değeri `.env` üzerinden ayarlanabilir. Dosya izleme olmadan başlatmak için `npm start` kullan.

## API

| Yöntem | Adres | Beklenen yanıt |
| --- | --- | --- |
| GET | `/health` | 200, `status`, ISO zaman ve `student: "2321032070"` |
| POST | `/auth/register` | `name`, `email`, `password` ile kayıt. 201 ve `{_id, name, email}`. Eksik alan ve geçersiz parola 400, tekrar eden e-posta 409 |
| POST | `/auth/login` | `email`, `password` ile giriş. 200 ve `{token, user}`. Yanlış parola ve kayıtlı olmayan e-posta için aynı 401 mesajı |
| GET | `/auth/me` | Geçerli Bearer token ile 200 ve `{_id, name, email}`. Eksik veya geçersiz token için 401 |
| GET | `/events` | 200, tarihe göre artan sırada etkinlik dizisi |
| GET | `/events?search=atölye&category=Atölye` | 200, başlıkta harf büyüklüğünden bağımsız arama ve tam kategori eşleşmesi. İki filtre ayrı ayrı da kullanılabilir |
| GET | `/events/upcoming` | 200, UTC ile bugün ve sonrasındaki etkinlikler, önce tarihe sonra saate göre artan sırada |
| GET | `/events/:id` | 200, etkinlik. Geçersiz ve bulunamayan `_id` için 404 |
| POST | `/events` | 201, sahibi giriş yapan kullanıcı olan yeni etkinlik. Doğrulama hatası 400, geçersiz veya eksik token 401 |
| PATCH | `/events/:id` | Sahibi için 200. Geçersiz gövde veya korunan alan 400, geçersiz veya eksik token 401, başka kullanıcı 403, bulunamayan etkinlik 404 |
| DELETE | `/events/:id` | Sahibi için 204 ve boş gövde. Geçersiz veya eksik token 401, başka kullanıcı 403, bulunamayan etkinlik 404 |

Etkinlik GET istekleri herkese açıktır. POST, PATCH ve DELETE isteklerinde `Authorization: Bearer <token>` gönder. POST, `owner` alanını JWT’deki kullanıcı kimliğinden alır. PATCH sadece gönderilen alanları günceller ve `owner`, `_id`, `createdAt`, `updatedAt` ile `__v` alanlarını korur. Sprint 9’dan kalan sahipsiz kayıtlar okunabilir ve yazma denemesinde 403 döner.

Etkinlik tarihi API’de `GG-AA-YYYY` biçimindedir ve MongoDB’de Date olarak saklanır.

POST gövdesi örneği:

```json
{
  "title": "Git Atölyesi",
  "category": "Atölye",
  "capacity": 30,
  "date": "01-12-2026",
  "time": "14:00",
  "location": "Bilgisayar Laboratuvarı 1",
  "description": "Git ve GitHub ile ilk adımlar."
}
```

`title` (3–100 karakter), `category` ve `date` zorunludur. Kategoriler Seminer, Atölye, Söyleşi ve Yarışma'dır. `capacity` en az 0 olur ve varsayılanı 0'dır. Açıklama en fazla 500 karakter olabilir. Hatalar `{"error":{"message":"…"}}` biçiminde döner.

## Doğrulama

Yerel MongoDB çalışırken `npm test` komutunu kullan. MongoDB farklı bir yerel porttaysa örneğin `MONGODB_TEST_URI=mongodb://127.0.0.1:27018 npm test` komutunu çalıştır. Testler kendi geçici veritabanlarını oluşturup temizler.

Postman’de [Sprint 10 koleksiyonunu](requests/kampus-api.json) içe aktar. Seed yüklenmiş test veritabanında API çalışırken **Run collection** ile 37 isteği sırayla çalıştır. Koleksiyon her çalıştırmada iki ayrı kullanıcı açar, JWT’leri değişkenlerde tutar ve oluşturduğu etkinliği siler. Newman komutunu `backend/` içinde çalıştır.

```sh
npx newman run requests/kampus-api.json
```

## Sprint 11 · CORS

`backend/.env` içinde `CORS_ORIGIN` frontend origin adresi olmalıdır. Örnek: `http://localhost:5173`. Sonunda `/` kullanma. Eşleşmeyen origin için CORS izni verilmez; ayar eksikse de izin kapalıdır. Postman ve sunucudan yapılan isteklerde tarayıcı CORS kontrolü uygulanmaz.

## Vercel API

Repo kökündeki `api/index.js`, `src/deployment-app.js` uygulamasını dışa aktarır. Canlı uçlar `/api` öneki kullanır; yerel `npm start` yolları değişmez. `src/config/api-runtime.js` MongoDB ve kullanıcı indekslerini ilk istekte hazırlar; eşzamanlı istekler aynı başlangıç işlemini bekler. Başlangıç hatası genel bir 503 yanıtı üretir ve sonraki istekte yeniden denenir. Kök README’deki ortam değişkenleri ve Vercel Root Directory ayarları gereklidir.
