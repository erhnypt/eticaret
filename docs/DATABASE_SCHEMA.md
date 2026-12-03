# Veritabanı Tasarımı (PostgreSQL & Prisma)

Aşağıdaki veri modeli, varyantlı ürünleri (beden, renk), çoklu adresleri, sepet ve sipariş süreçlerini eksiksiz karşılayacak şekilde tasarlanmıştır.

## 1. Varlık İlişki Özeti (ER Overview)
- **User** 1:N **Address**
- **User** 1:1 **Cart**
- **User** 1:N **Order**
- **Category** 1:N **Category** (Self-referencing hiyerarşik ağaç yapısı)
- **Product** 1:N **ProductVariant** (SKU bazlı stok ve fiyat)
- **Order** 1:N **OrderItem**

## 2. Prisma Şema Taslağı (`packages/database/prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  CUSTOMER
  ADMIN
  SUPER_ADMIN
}

enum OrderStatus {
  PENDING_PAYMENT
  PAID
  PREPARING
  SHIPPED
  DELIVERED
  CANCELLED
  REFUNDED
}

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  passwordHash  String?   // Sosyal girişlerde null olabilir
  firstName     String
  lastName      String
  phone         String?
  role          Role      @default(CUSTOMER)
  appleId       String?   @unique
  googleId      String?   @unique
  fcmTokens     DeviceToken[]
  addresses     Address[]
  orders        Order[]
  reviews       Review[]
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}

model DeviceToken {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  token     String   @unique
  platform  String   // "ios" | "android" | "web"
  updatedAt DateTime @updatedAt
}

model Address {
  id           String   @id @default(uuid())
  userId       String
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  title        String   // "Ev", "İş"
  fullName     String
  phone        String
  city         String
  district     String
  addressLine  String
  zipCode      String?
  isDefault    Boolean  @default(false)
}

model Category {
  id          String     @id @default(uuid())
  name        String
  slug        String     @unique
  imageUrl    String?
  parentId    String?
  parent      Category?  @relation("CategoryTree", fields: [parentId], references: [id])
  children    Category[] @relation("CategoryTree")
  products    Product[]
}

model Product {
  id          String           @id @default(uuid())
  title       String
  slug        String           @unique
  description String
  basePrice   Decimal          @db.Decimal(10, 2)
  categoryId  String
  category    Category         @relation(fields: [categoryId], references: [id])
  isActive    Boolean          @default(true)
  variants    ProductVariant[]
  images      ProductImage[]
  reviews     Review[]
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt
}

model ProductVariant {
  id          String      @id @default(uuid())
  productId   String
  product     Product     @relation(fields: [productId], references: [id], onDelete: Cascade)
  sku         String      @unique
  name        String      // Örn: "Kırmızı / XL"
  attributes  Json        // Örn: {"color": "Red", "size": "XL"}
  price       Decimal     @db.Decimal(10, 2)
  stock       Int         @default(0)
  orderItems  OrderItem[]
}

model ProductImage {
  id        String  @id @default(uuid())
  productId String
  product   Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  url       String
  sortOrder Int     @default(0)
}

model Order {
  id              String      @id @default(uuid())
  orderNumber     String      @unique // Örn: ORD-2026-84920
  userId          String
  user            User        @relation(fields: [userId], references: [id])
  status          OrderStatus @default(PENDING_PAYMENT)
  totalAmount     Decimal     @db.Decimal(10, 2)
  shippingCost    Decimal     @db.Decimal(10, 2)
  shippingAddress Json        // Sipariş anındaki adresin kopyası (Snapshot)
  paymentId       String?     // Ödeme sağlayıcı işlem ID'si
  trackingNumber  String?
  items           OrderItem[]
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt
}

model OrderItem {
  id               String         @id @default(uuid())
  orderId          String
  order            Order          @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productVariantId String
  productVariant   ProductVariant @relation(fields: [productVariantId], references: [id])
  productTitle     String         // Sipariş anındaki ürün adı
  variantName      String         // Sipariş anındaki varyant adı
  quantity         Int
  unitPrice        Decimal        @db.Decimal(10, 2)
}

model Review {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  productId String
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  rating    Int      // 1-5
  comment   String?
  createdAt DateTime @default(now())
}
```

## 3. Redis Veri Yapıları
- **Sepet:** `cart:{userId_veya_guestSessionId}` -> Hash yapısı (`variantId`: `quantity`), TTL: 30 gün.
- **Refresh Token:** `refresh_token:{userId}:{tokenId}` -> String, TTL: 7 gün.