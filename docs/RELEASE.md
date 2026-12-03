# Yayın Öncesi Kontrol Listesi (Faz 6)

## 1. Backend — üretim ortamı değişkenleri
`NODE_ENV=production` iken uygulama aşağıdakiler eksik/güvensizse **açılmaz** (`apps/backend/src/config/env.validation.ts`):

| Değişken | Açıklama |
|---|---|
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | ≥ 32 karakter, birbirinden farklı (`openssl rand -hex 32`) |
| `CORS_ORIGINS` | Web/admin origin'leri, virgülle ayrılmış (mobil CORS'tan etkilenmez) |
| `PAYMENT_PROVIDER=stripe` | `mock` üretimde reddedilir |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe Dashboard → Webhooks: `POST https://api.../api/v1/payments/webhook` (`checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_*`) |
| `TRUST_PROXY=1` | Nginx/LB arkasında gerçek istemci IP'si (rate limit için) |
| `APPLE_CLIENT_ID` | iOS bundle id (`com.eticaret.app`) — native Apple girişinde token `aud` değeri |
| `GOOGLE_CLIENT_IDS` | iOS/Android/Web client id'leri, virgülle ayrılmış |
| `API_PUBLIC_URL`, `WEB_URL` | Dönüş URL'leri |

Uygulanan güvenlik önlemleri: Helmet, CORS allowlist, Redis destekli rate limiting (genel 120/dk; `/auth/*` 10/dk), bcrypt(12), refresh token rotasyonu, webhook imza doğrulaması + tutar kontrolü, DTO whitelist.
Veritabanı: `pnpm --filter @eticaret/database exec prisma migrate deploy` (üretimde `db push` kullanmayın).

## 2. Mobil — EAS Build
> `react-native-mmkv` native modül içerir → **Expo Go çalışmaz**, development build gerekir.

```bash
npm i -g eas-cli && cd apps/mobile
eas login && eas init                         # projectId üretir → EAS_PROJECT_ID
eas build --profile development --platform ios   # simülatör/iç dağıtım
eas build --profile production --platform all
eas submit --profile production --platform ios   # eas.json içindeki ascAppId / appleTeamId'yi doldurun
eas submit --profile production --platform android
```
Yapılacaklar: `app.config.ts` ve `eas.json` içindeki `com.eticaret.app`, `example.com`, `api.example.com` yer tutucularını gerçek değerlerle değiştirin; `assets/` altındaki yer tutucu ikonları markanızla değiştirin (icon 1024×1024, alfa kanalsız).

## 3. App Store Review (Apple)
- [x] **4.8 Sign in with Apple:** Google girişi sunulduğu için Apple girişi de var (`expo-apple-authentication`, `usesAppleSignIn: true`). Apple Developer → Identifiers → *Sign In with Apple* capability'sini açın.
- [x] **5.1.1(v) Hesap silme:** Hesabım → *Hesabımı Sil* (`DELETE /auth/account`). Kişisel veriler silinir, siparişler anonimleştirilerek yasal saklama için kalır.
  - ⚠️ Apple ile giriş yapan kullanıcılarda Apple'ın *token revoke* REST çağrısı (`appleid.apple.com/auth/revoke`, Apple private key ile) henüz eklenmedi — yayın öncesi eklenmeli.
- [x] **5.1.1 Gizlilik Politikası:** `apps/web` → `/privacy` sayfası ve uygulamada Hesabım menüsünde bağlantı. **Metni hukuki içerikle değiştirin**; App Store Connect'te URL'yi girin ve *App Privacy* (veri toplama) formunu doldurun (e-posta, ad, telefon, adres, cihaz token'ı, satın alma geçmişi).
- [ ] **3.1.1 Ödeme:** Fiziksel ürün satıldığı için Apple IAP gerekmez; Stripe/İyzico serbesttir.
- [ ] Review Notes'a test hesabı ve test kartı ekleyin; backend'in review sırasında erişilebilir olduğundan emin olun.
- [ ] Universal Links: `https://<domain>/.well-known/apple-app-site-association` ve Android için `assetlinks.json` yayınlayın (`app.config.ts` içindeki `associatedDomains` / `intentFilters`).

## 4. Google Play
- [ ] Data Safety formu ve gizlilik politikası URL'si.
- [ ] Hesap silme URL'si (Play, uygulama dışı silme yolunu da ister): `/privacy` sayfasında bir silme talebi e-postası/formu belirtin.
- [ ] `android.package` ve imzalama anahtarı (EAS yönetir).

## 5. Web & Admin
- Güvenlik başlıkları `next.config.ts` içinde (HSTS, X-Frame-Options, nosniff, Referrer-Policy). Üretimde nonce tabanlı bir **CSP** eklemeniz önerilir.
- Admin paneli `robots: noindex`; ayrı bir alan adı/VPN arkasında yayınlayın.
- Web/Admin token'ları `localStorage`'da tutuluyor; daha sıkı güvenlik için httpOnly cookie + BFF'e geçilebilir.
- `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`, sunucu tarafı `API_URL` değişkenlerini ayarlayın.

## 6. Bilinen eksikler / sonraki adımlar
- Arama şu an PostgreSQL `contains`; Meilisearch indeksleme (docker-compose'ta hazır) bağlanmadı.
- İyzico sağlayıcısı: `PaymentProvider` arayüzünü uygulayan yeni bir sınıf eklemek yeterli (Strategy).
- Bildirim kuyruğu (BullMQ + FCM gönderimi): cihaz token'ları kaydediliyor, gönderim servisi yok.
- Görsel yükleme (S3 + WebP dönüşümü): şimdilik URL ile.
- Yorumlar (`Review`) için endpoint yok.
