# Active Context: SwiftCash Crypto OTC Exchange

## Current State

**Project Status**: ✅ Full demo-functional platform built

SwiftCash is a complete, modern cryptocurrency OTC exchange platform built on Next.js 16 + TypeScript + Tailwind CSS 4. All core features are implemented and demo-functional using localStorage for data persistence.

## Recently Completed

- [x] Complete CSS design system with green theme, dark mode, CSS variables
- [x] Landing page with hero, live CoinGecko rate ticker, rate comparison table, calculator
- [x] Auth: Login (with 2FA OTP simulation), Registration (multi-step + OTP verify)
- [x] User Dashboard: Overview, Wallets (multi-network), Buy/Sell (live rate comparison), Bills, Invoices, Support, Profile/KYC
- [x] Admin Dashboard: Overview, Users, KYC Queue, Transactions, Rates, Tickets, Audit Logs
- [x] Public API routes: /api/v1/rates (live CoinGecko proxy), /api/v1/auth (JWT), /api/v1/transactions
- [x] API Documentation page (/api/docs) with live test button
- [x] Invoice public page (/invoice/[id]) with simulated payment
- [x] Mock data store (localStorage) with seeded demo users and wallets
- [x] jose JWT library installed for API auth

## Current Structure

| Directory | Purpose | Status |
|-----------|---------|--------|
| `src/app/page.tsx` | Landing page | ✅ |
| `src/app/auth/` | Login, Register | ✅ |
| `src/app/dashboard/` | User dashboard (7 pages) | ✅ |
| `src/app/admin/` | Admin panel (7 pages) | ✅ |
| `src/app/api/v1/` | REST API routes | ✅ |
| `src/app/api/docs/` | API documentation | ✅ |
| `src/app/invoice/[id]/` | Public invoice page | ✅ |
| `src/lib/store.ts` | Mock data store + helpers | ✅ |
| `src/app/globals.css` | Complete design system | ✅ |

## Demo Credentials

- **User**: demo@swiftcash.io / Demo@1234
- **Admin**: admin@swiftcash.io / Admin@1234
- **Demo API Key**: sk_live_swiftcash_demo_001

## Key Features Implemented

- Live rates from CoinGecko API with fallback + NGN/GHS conversion
- Multi-network USDT (TRC20, ERC20, BSC, SOL) with separate deposit addresses
- Two-way buy/sell with transparent fee breakdown (0.8-1.2% platform fee)
- Auto-withdrawal toggle, bank account linking
- KYC document upload simulation with admin approval workflow
- Support ticket system with threaded replies (user + admin)
- Crypto invoicing with shareable links + simulated payment
- Bill payments: airtime, data, electricity from NGN balance
- Admin: KYC queue, transaction monitor/confirm/reverse, rate management
- JWT API with rate limiting, CORS headers, CoinGecko proxy
- Audit log with CSV export simulation
- OTP simulation (logged to console for demo)
- Dark mode toggle (CSS variables)

## Session History

| Date | Changes |
|------|---------|
| 2025-03-17 | Full SwiftCash OTC platform built from scratch on Next.js 16 |
