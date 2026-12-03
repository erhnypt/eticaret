# API Sözleşmesi ve Standartlar (REST API)

Tüm istemciler (iOS, Android, Web) aynı RESTful API üzerinden haberleşir. Base URL: `/api/v1`

## 1. Standart Yanıt Formatı
### Başarılı Yanıt (200, 201)
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 145,
    "totalPages": 8
  }
}
```

### Hata Yanıtı (400, 401, 403, 404, 500)
```json
{
  "success": false,
  "error": {
    "code": "OUT_OF_STOCK",
    "message": "Seçilen ürün varyantı stokta kalmadı.",
    "details": []
  }
}
```

## 2. Kimlik Doğrulama (Authentication)
- Header: `Authorization: Bearer <access_token>`
- Misafir Sepet Desteği: İsteklerde opsiyonel `X-Guest-Session-Id: <uuid>` header'ı gönderilir. Kullanıcı giriş yaptığında `/auth/merge-cart` veya login servisi otomatik olarak misafir sepetini kullanıcı hesabıyla birleştirir.

## 3. Temel Endpoint Listesi

### Auth (`/api/v1/auth`)
- `POST /register` - E-posta/şifre ile kayıt
- `POST /login` - Giriş (Access & Refresh token döner)
- `POST /oauth/apple` - iOS Apple Sign-In doğrulaması
- `POST /oauth/google` - Google Sign-In doğrulaması
- `POST /refresh` - Yeni Access Token alma
- `POST /device-token` - Mobil Push Bildirim token kaydı (`{ token, platform }`)

### Katalog (`/api/v1/products` & `/categories`)
- `GET /categories` - Ağaç yapısında kategori listesi
- `GET /products` - Filtreleme (`category`, `minPrice`, `maxPrice`, `sort`, `q`, `page`, `limit`)
- `GET /products/:slug` - Ürün detayı, tüm varyantlar ve görseller

### Sepet (`/api/v1/cart`)
- `GET /cart` - Güncel sepeti, stok kontrolü yapılmış güncel fiyatlarla getirir
- `POST /cart/items` - Sepete ürün ekle (`{ variantId, quantity }`)
- `PATCH /cart/items/:variantId` - Adet güncelle (`{ quantity }`)
- `DELETE /cart/items/:variantId` - Ürünü sepetten çıkar

### Sipariş & Ödeme (`/api/v1/orders` & `/payments`)
- `POST /orders/checkout` - Sepeti siparişe dönüştürür ve ödeme intent'i/formu başlatır
- `POST /payments/webhook` - Ödeme sağlayıcıdan (İyzico/Stripe) gelen asenkron ödeme onayı
- `GET /orders` - Kullanıcının geçmiş siparişleri
- `GET /orders/:id` - Sipariş detayı ve kargo takip durumu