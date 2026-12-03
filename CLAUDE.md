# CLAUDE.md - Proje Geliştirme Rehberi ve Kurallar

Bu dosya, Claude Code'un proje bağlamını, mimari kararları, kodlama standartlarını ve komutları anlaması için oluşturulmuş ana yönerge dosyasıdır.

## 1. Proje Özeti
Bu proje; **Web (Next.js)**, **Mobil (iOS & Android - React Native / Expo)** ve **Backend (Node.js / NestJS)** bileşenlerinden oluşan, yüksek ölçeklenebilir, modern bir B2C E-Ticaret platformudur.

## 2. Teknoloji Yığını (Tech Stack)
- **Monorepo Yönetimi:** Turborepo + pnpm
- **Backend API:** Node.js, NestJS (TypeScript), REST & GraphQL (opsiyonel), Prisma ORM
- **Veritabanı & Cache:** PostgreSQL (Ana DB), Redis (Sepet, Oturum ve Önbellek), Elasticsearch / Meilisearch (Ürün Arama)
- **Web Frontend:** Next.js (App Router), Tailwind CSS, Shadcn UI, Zustand / TanStack Query
- **Mobil Uygulama (iOS & Android):** React Native, Expo (Managed Workflow), Expo Router, NativeWind (Tailwind), TanStack Query
- **Ödeme & Bildirim:** Stripe / İyzico, Firebase Cloud Messaging (FCM - Push Notifications), AWS S3 (Medya Depolama)

## 3. Dizin Yapısı (Monorepo)
```text
├── apps/
│   ├── backend/          # NestJS API Sunucusu
│   ├── web/              # Next.js E-Ticaret Web Sitesi
│   ├── admin/            # Next.js Yönetim Paneli
│   └── mobile/           # Expo (iOS & Android) Mobil Uygulama
├── packages/
│   ├── database/         # Prisma şeması ve veritabanı istemcisi
│   ├── shared-types/     # Backend, Web ve Mobil için ortak TypeScript tipleri (DTOs)
│   ├── ui/               # Web için ortak UI bileşenleri
│   └── eslint-config/    # Ortak linter kuralları
├── docs/                 # Mimari, DB ve API dokümantasyonları
└── CLAUDE.md             # Bu dosya
```

## 4. Geliştirme Komutları
- `pnpm install` : Tüm bağımlılıkları yükler.
- `pnpm dev` : Tüm uygulamaları (Backend, Web, Mobile) geliştirme modunda başlatır.
- `pnpm --filter backend start:dev` : Sadece Backend'i başlatır.
- `pnpm --filter mobile start` : Expo sunucusunu başlatır.
- `pnpm db:push` : Prisma şemasını veritabanına yansıtır.
- `pnpm db:generate` : Prisma Client ve ortak tipleri günceller.

## 5. Kodlama Standartları ve Claude Kuralları
1. **Tip Güvenliği (Strict TypeScript):** `any` kullanımı kesinlikle yasaktır. Tüm veri modelleri `packages/shared-types` altında tanımlanmalı ve hem backend hem client tarafında paylaşılmalıdır.
2. **API Yanıt Formatı:** Tüm REST endpoint'leri standart bir zarf (envelope) yapısında dönmelidir: `{ success: boolean, data: T, meta?: PaginationMeta, error?: ApiError }`.
3. **Mobil Uyumluluk:** Mobil tarafta yapılan her UI bileşeni hem iOS (SafeAreaView, iOS gölgeleri, klavye davranışı) hem Android (StatusBar, BackHandler, ripple efektleri) kurallarına uygun yazılmalıdır.
4. **Hata Yönetimi:** Backend'de global Exception Filter kullanılmalı, mobil ve web tarafında TanStack Query `onError` üzerinden kullanıcı dostu toast mesajları gösterilmelidir.
5. **Adım Adım İlerleme:** Yeni bir özellik eklerken sırayla: `Prisma Schema -> Backend Service/Controller -> Shared Types -> Web/Mobile UI` akışı izlenmelidir.

## 6. Detaylı Doküman Referansları
Kod yazmadan önce ilgili dokümanı incele:
- Sistem Mimarisi: `docs/ARCHITECTURE.md`
- Veritabanı Şeması: `docs/DATABASE_SCHEMA.md`
- API Standartları: `docs/API_SPEC.md`
- Yol Haritası: `docs/ROADMAP.md`