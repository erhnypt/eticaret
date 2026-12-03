# Sistem Mimarisi (System Architecture)

## 1. Genel Mimari Yaklaşım
Sistem, **Modüler Monolit (Modular Monolith)** bir backend etrafında şekillenen, **Monorepo** tabanlı bir mimariye sahiptir. İleride trafik artışına bağlı olarak modüller (Ödeme, Arama, Bildirim) kolayca mikroservislere ayrılabilir şekilde izole tasarlanmıştır.

```text
[ iOS App ]     [ Android App ]     [ Web Storefront ]     [ Admin Panel ]
     \                 |                    |                    /
      +----------------+--------------------+-------------------+
                                    |
                          [ API Gateway / Nginx ]
                                    |
                        [ NestJS Backend (Modüler) ]
                       /      |           |         \
                      /       |           |          \
            [PostgreSQL]   [Redis]   [Meilisearch]   [AWS S3]
```

## 2. Katmanlar ve Sorumlulukları

### A. Mobil Katman (iOS & Android - `apps/mobile`)
- **Framework:** React Native + Expo SDK (En güncel kararlı sürüm).
- **Navigasyon:** Dosya tabanlı yönlendirme için **Expo Router**. Deep Linking (örn. `myapp://product/123` veya Universal Links) yerleşik olarak desteklenir.
- **State Yönetimi:**
  - *Server State:* TanStack Query (React Query) - Önbellekleme, offline desteği ve otomatik yenileme.
  - *Client State:* Zustand + MMKV (AsyncStorage yerine çok daha hızlı senkron şifreli depolama - JWT token ve yerel sepet için).
- **Native Özellikler:**
  - Push Bildirimler: Expo Notifications + FCM (Android) + APNs (iOS).
  - Biyometrik Giriş: FaceID / TouchID (Ödeme onayı ve hızlı giriş için).
  - Ödeme SDK: İyzico / Stripe Native Mobile SDK entegrasyonu.

### B. Web Katmanı (`apps/web`)
- **Framework:** Next.js (App Router).
- **Rendering Stratejisi:**
  - Ürün detay ve kategori sayfaları: **ISR (Incremental Static Regeneration)** ile SEO dostu ve ultra hızlı yükleme.
  - Sepet, Hesabım, Ödeme: **CSR (Client-Side Rendering)**.

### C. Backend Katmanı (`apps/backend`)
NestJS içerisinde domain-driven (alan odaklı) modüller:
1. `AuthModule`: JWT (Access + Refresh Token), OAuth2 (Google, Apple Sign-In - *iOS App Store zorunluluğu*).
2. `CatalogModule`: Ürünler, varyantlar (renk/beden), kategoriler, markalar, stok yönetimi.
3. `CartModule`: Redis destekli yüksek hızlı sepet yönetimi (Misafir sepeti -> Üye sepeti birleştirme).
4. `OrderModule`: Sipariş yaşam döngüsü, durum makinesi (State Machine), faturalandırma.
5. `PaymentModule`: Ödeme sağlayıcı soyutlaması (Strategy Pattern ile İyzico/Stripe desteği), Webhook dinleyicileri.
6. `NotificationModule`: E-posta, SMS ve Push bildirim kuyruğu (BullMQ + Redis).

## 3. Kritik Mimari Kararlar (ADR)
- **Apple Sign-In Zorunluluğu:** iOS uygulamasında sosyal giriş (Google vb.) sunuluyorsa, App Store kuralları gereği "Sign in with Apple" eklenmesi zorunludur.
- **Stok Kilitleme (Concurrency):** Aynı son 1 ürünü iki farklı kullanıcının (biri Web'den biri iOS'tan) aynı anda satın almasını önlemek için ödeme aşamasında PostgreSQL üzerinde `Pessimistic Locking` veya Redis dağıtık kilidi (`Redlock`) uygulanacaktır.
- **Görsel Optimizasyonu:** Yüklenen tüm ürün görselleri S3'e kaydedilmeden veya CDN üzerinden sunulurken otomatik olarak WebP formatına ve mobil için thumbnail boyutlarına dönüştürülür.