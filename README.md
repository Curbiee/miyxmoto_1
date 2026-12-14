# MiyxMoto Shop — Digital Essentials E-Commerce System

One shared **Backend API** (`apps/api`) + one **Central Database** (`Prisma` / SQLite dev, PostgreSQL production-ready) serving three connected interfaces:
1. **Customer Storefront Website** (`apps/web`) — Browse, search, filter, dynamic product checkout fields, guest checkout, GCash / QR Ph / Manual payment, order tracking, and post-completion reviews.
2. **Admin Web Dashboard** (`apps/web/admin`) — Full store management, sales analytics, product/category CRUD, Dynamic Checkout Information Builder, manual fulfillment, review moderation, store settings, and audit logs.
3. **Admin Mobile App** (`apps/mobile`) — React Native + Expo (Android-first, iOS-ready) mobile-native admin client with secure token storage, optional biometric unlock, push notifications, order fulfillment, catalog toggles, and mobile checkout field management.

## Quick Start

```bash
# 1. Install all workspace dependencies
npm install

# 2. Build shared package, push DB schema, and seed demo data
npm --workspace=@miyxmoto/shared run build
npm --workspace=@miyxmoto/api run prisma:push
npm --workspace=@miyxmoto/api run seed

# 3. Start Backend API (http://localhost:4000)
npm run dev:api

# 4. Start Customer Website + Admin Web Dashboard (http://localhost:3000)
npm run dev:web

# 5. Start Admin Mobile App (Expo)
npm run dev:mobile
```

## Default Admin Credentials (Seeded)
- **Email:** `admin@miyxmoto.shop`
- **Password:** `MiyxMoto2026!`

## Production PostgreSQL & PayMongo
1. In `apps/api/prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"` and set `DATABASE_URL` to your PostgreSQL connection string.
2. Set `PAYMONGO_SECRET_KEY` and `PAYMONGO_WEBHOOK_SECRET` in `apps/api/.env` (never expose secret keys in `apps/web` or `apps/mobile`).
