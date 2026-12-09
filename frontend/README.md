# Kampüs Etkinlikleri · Sprint 11

Ahmet Mert Bayraktar · 2321032070

## Kurulum

```sh
npm install
cp -n .env.example .env
npm run dev
```

`VITE_API_BASE_URL` backend adresini belirtir. Backend ayrıca çalışmalı; `CORS_ORIGIN` bu frontend’in origin adresiyle eşleşmelidir. Ortam dosyası değişirse Vite’ı yeniden başlat.

## Yapı ve davranış

- `src/api/client.ts`: Tek Axios istemcisi, ortam adresi, token interceptor’ı ve hata mesajları.
- `src/api/event-service.ts`: Liste, yaklaşanlar, detay, ekleme, güncelleme, silme; sorgular ve tarih dönüşümü.
- `src/api/auth-service.ts`: Kayıt, giriş ve mevcut kullanıcı.
- `src/context/AuthContext.tsx`: Kalıcı token, `/auth/me` ile oturum kurtarma, çıkış.
- `src/context/EventsContext.tsx`: API listesi, yükleniyor/hata, başarılı yazmalardan sonra ortak state güncellemesi.
- `src/components/auth/ProtectedRoute.tsx`: Yönetim, ekleme ve düzenleme için oturum kontrolü.
- `src/pages/`: Önceki sprintteki adresler ve form alanı kimlikleri korunmuştur.
- `src/utils/format-date.ts`: API ile tarih kutusu arasında dönüşüm.

Örnek frontend verisi kaldırıldı. Arama ve kategori backend’e parametre olarak gönderilir; ana sayfa yaklaşanları `/events/upcoming` üzerinden alır. Düzenleme ve silme yalnızca sahibine görünür. Hatalı istekler form içeriğini korur. Bekleyen form istekleri çift gönderilemez.

`npm run build`: TypeScript ve üretim derlemesi. `npm run lint`: kod kontrolü.

Şifre yenileme önceki sprintten kalan demo sayfasıdır; API’de karşılığı yoktur.

## Vercel

Birleşik frontend/API dağıtımı repo kökündeki `vercel.json` ile yapılır. Vercel Root Directory repo kökü, Framework Preset Other olmalıdır. Production’da `VITE_API_BASE_URL=/api` tanımlanır. Sunucu sırları ve diğer ayarlar için [ana README](../README.md#vercel).

`frontend/vercel.json` yalnızca frontend’in ayrı bir proje olarak yayımlandığı eski düzen içindir. Birleşik projede kök yapılandırma kullanılır. Üretim derlemesi API adresi eksikse durur.
