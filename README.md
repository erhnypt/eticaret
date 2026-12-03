# E-Ticaret Monorepo

Turborepo + pnpm. Ayrıntılar: [`CLAUDE.md`](CLAUDE.md), [`docs/`](docs/).

## Hızlı başlangıç
```bash
cp .env.example .env            # JWT secret'larını değiştirin
docker compose up -d            # PostgreSQL, Redis, Meilisearch
pnpm install
pnpm db:generate && pnpm --filter @eticaret/database db:migrate && pnpm db:seed
pnpm --filter backend start:dev     # http://localhost:3001/api/v1
pnpm --filter web dev               # http://localhost:3000
pnpm --filter admin dev             # http://localhost:3002  (admin@eticaret.local / Admin12345!)
pnpm --filter mobile start          # development build gerekir (MMKV)
```

## Test
```bash
pnpm --filter backend build && node apps/backend/dist/main.js &   # AUTH_THROTTLE_LIMIT=1000 ile
pnpm --filter backend test:e2e      # sepet, checkout, webhook, stok yarışı, durum makinesi, hesap silme
```
Geliştirmede `PAYMENT_PROVIDER=mock` kullanılır (ödeme sayfası backend'den simüle edilir); üretim için [`docs/RELEASE.md`](docs/RELEASE.md).
