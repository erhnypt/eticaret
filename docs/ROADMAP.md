# Geliştirme Yol Haritası (Claude Code Fazları)

Bu yol haritası, Claude Code ile adım adım ve hatasız ilerlemek için fazlara bölünmüştür. Her faz tamamlandığında test edilip bir sonraki faza geçilmelidir.

## Faz 1: Altyapı ve Monorepo Kurulumu
- [x] Turborepo ve `pnpm` workspace yapısının oluşturulması.
- [x] Docker Compose dosyasının hazırlanması (PostgreSQL, Redis, Meilisearch).
- [x] `packages/database` altında Prisma kurulumu ve ilk migration (`DATABASE_SCHEMA.md` baz alınarak).
- [x] `packages/shared-types` paketinin yapılandırılması.

## Faz 2: Backend Çekirdek Modüller (NestJS)
- [x] Global Exception Filter, Response Interceptor ve ValidationPipe kurulumu.
- [x] `AuthModule`: JWT stratejisi, Register, Login, Refresh Token ve Sosyal Giriş (Google/Apple) endpoint'leri.
- [x] `CatalogModule`: Kategori ve Varyantlı Ürün CRUD işlemleri (Admin yetkili) ve Listeleme/Detay endpoint'leri (Public).
- [x] Seed scripti yazılarak veritabanına örnek kategoriler ve varyantlı ürünler eklenmesi.

## Faz 3: Sepet, Sipariş ve Ödeme Motoru
- [x] `CartModule`: Redis tabanlı sepet servisi ve misafir-üye sepet birleştirme mantığı.
- [x] `OrderModule`: Stok kilitleme mekanizması ile sipariş oluşturma.
- [x] `PaymentModule`: İyzico veya Stripe test ortamı entegrasyonu ve webhook doğrulaması.

## Faz 4: Mobil Uygulama (iOS & Android - Expo)
- [ ] Expo Router ile Tab navigasyonu (`Ana Sayfa`, `Kategoriler`, `Sepetim`, `Hesabım`).
- [ ] API istemcisi (Axios + TanStack Query + MMKV Token Interceptor).
- [ ] Ürün listeleme, filtreleme ve varyant seçmeli (Renk/Beden) ürün detay ekranı.
- [ ] Sepet ekranı ve adres seçimi ile ödeme akışı (WebView veya Native SDK).
- [ ] Push Notification izinleri ve token kaydı.

## Faz 5: Web Mağaza ve Admin Paneli (Next.js)
- [ ] Next.js App Router ile SEO uyumlu ürün listeleme ve detay sayfaları.
- [ ] Sepet ve ödeme adımlarının web arayüzüne bağlanması.
- [ ] Basit Admin Paneli: Ürün ekleme, stok güncelleme ve sipariş durumunu (`Kargoya Verildi` vb.) değiştirme.

## Faz 6: Yayın Öncesi Hazırlık (Production & Store)
- [ ] App Store Connect ve Google Play Console yapılandırmaları (EAS Build).
- [ ] Apple Sign-In ve Gizlilik Politikası kontrolleri (App Store Review kuralları).
- [ ] Rate Limiting, Helmet ve CORS güvenlik ayarları.