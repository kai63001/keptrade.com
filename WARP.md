# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Common Development Commands

### Package Management & Development
- `bun install` - Install dependencies (project uses Bun as primary package manager)
- `npm run dev` - Start development server on localhost:3000
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Database Operations (Drizzle + Neon PostgreSQL)
- `npm run db:generate` - Generate migrations from schema changes
- `npm run db:migrate` - Run migrations
- `npm run db:push` - Push schema changes directly to database (development)
- `npm run db:push-force` - Force push with dev mode
- `npm run db:studio` - Open Drizzle Studio at localhost:4983
- `npm run db:seed` - Run seed data script
- `npm run db:drop` - Drop database tables
- `npm run db:check` - Verify migration integrity

### Testing & Scripts
- `tsx scripts/seed.ts` - Run seeding script directly
- `tsx scripts/test-db-connection.ts` - Test database connectivity

## High-Level Architecture

### Technology Stack
**Framework**: Next.js 15 with App Router, React 19, TypeScript
**Database**: Neon PostgreSQL with Drizzle ORM
**Authentication**: Clerk (handles user management, auth state)
**UI**: Tailwind CSS 4, shadcn/ui components (New York style)
**State Management**: Zustand (portfolio-store.ts, trades-store.ts)
**Internationalization**: next-intl (English/Thai support)
**Package Manager**: Bun (with npm script fallbacks)

### Core Business Logic - Trading Journal Platform

This is a comprehensive trading journal platform (Keptrade) that tracks:
- **Portfolios**: Multiple trading accounts per user with different account types (FUNDED_ACCOUNT, PERSONAL, DEMO, LIVE)
- **Complex Trade Tracking**: Supports scaling in/out with multiple entries/exits per trade
- **Psychology Tracking**: Emotion analysis, confidence levels, strategy attribution
- **Advanced Features**: Multiple take-profit levels, manual closes, file attachments

### Database Architecture (Key Relationships)

**Core Entity Flow**:
```
Users (Clerk ID) → Portfolios (1 active per user) → Trades → TradeEntries/TakeProfitLevels
                                                   → TradePsychology
                                                   → TradeJournal
                                                   → Files
```

**Important Schema Details**:
- Users table uses Clerk user IDs as primary keys (text field, not UUID)
- Only one portfolio can be `isActive: true` per user at a time
- Trades support partial fills with separate entry/exit records
- Comprehensive psychology/emotion tracking for each trade
- File storage with plan-based limits (FREE: 0MB, PRO: 500MB, PREMIUM: 2GB)

### Internationalization (i18n) Structure

**Localization Flow**:
- Middleware handles locale detection and routing (en/th)
- Route structure: `/[locale]/(app)/...` with locale prefixes always enforced
- Messages stored in `/messages/{locale}.json`
- Font optimization: Inter for English, Noto Sans Thai for Thai text

### Authentication & User Flow

**Clerk Integration**:
- Middleware protects routes with `clerkMiddleware`
- Auto user creation on first access via `/api/user/sync`
- Public routes: sign-in/sign-up pages and user sync endpoint
- User preferences, storage limits, and subscriptions managed in database

### State Management Pattern

**Zustand Stores**:
- `portfolio-store.ts`: Manages active portfolio state
- `trades-store.ts`: Handles trade data and operations
- Providers wrap the app in locale layout for context access

### File Structure Key Points

**App Router Structure**:
- Root layout handles theme, fonts, and providers
- `[locale]` dynamic segment for i18n routing
- API routes in `/app/api/` for backend operations
- Components organized by feature (auth/, dashboard/, portfolio/, etc.)

**Database Files**:
- Schema: `/lib/db/schema.ts` (comprehensive trading domain model)
- Database client: `/lib/db/index.ts` (helpers for storage, portfolios)
- Migrations: `/drizzle/` directory (auto-generated)

### Environment Requirements

**Essential Variables**:
- `NEON_DATABASE_URL` - PostgreSQL connection string
- `CLERK_SECRET_KEY` - Authentication service key
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - Client-side Clerk config

### Development Workflow Notes

**Database Migrations**:
- Schema changes in `/lib/db/schema.ts` require `npm run db:generate`
- Use `npm run db:push` for development (skips migration files)
- Always verify changes in Drizzle Studio before production

**Component Patterns**:
- shadcn/ui components configured with "new-york" style
- Path aliases: `@/*` maps to root directory
- TypeScript strict mode enabled with full type inference

**Plan-Based Feature Gates**:
- FREE: Basic functionality, no file uploads, 1 portfolio, 10 trades/month
- PRO: File uploads, unlimited trades, 10 portfolios, advanced analytics
- PREMIUM: Unlimited everything, priority support, advanced integrations

### Important Development Notes

**Current State**: The project appears to be in active development with dashboard functionality recently refactored (many dashboard files were removed based on git history).

**Critical Architecture Decisions**:
- Trades can have multiple entries/exits (scaling in/out supported)
- Psychology tracking is separate but linked to each trade
- File storage is plan-dependent with storage quotas enforced
- Only one portfolio can be active per user (business rule)

**Security Considerations**:
- Clerk handles all authentication/session management
- Database operations require user context from Clerk
- File uploads restricted by plan limits and storage quotas
- API routes protected by Clerk middleware