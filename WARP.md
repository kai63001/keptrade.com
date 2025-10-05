# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

Keptrade is a comprehensive trading journal platform built with Next.js 15 that helps traders track, analyze, and improve their trading performance. The application supports multiple portfolios, detailed trade tracking with entry/exit scaling, playbook management, and comprehensive analytics.

## Common Development Commands

### Package Management
- `bun install` - Install dependencies (project uses Bun as the primary package manager)
- Note: Project has both `bun.lock` and `package-lock.json`

### Development
- `npm run dev` - Start Next.js development server (port 3000)
- `npm run dev:turbo` - Start development server with Turbo mode
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Database Operations (Drizzle ORM)
- `npm run db:generate` - Generate migrations from schema changes
- `npm run db:migrate` - Apply migrations to database
- `npm run db:push` - Push schema changes directly to database (development)
- `npm run db:push-force` - Force push schema changes (use with caution)
- `npm run db:studio` - Open Drizzle Studio for database inspection
- `npm run db:drop` - Drop database tables
- `npm run db:check` - Check migration status
- `npm run db:up` - Update migrations
- `npm run db:seed` - Seed database with test data using `scripts/seed.ts`

### Deployment (Cloudflare Workers)
- `npm run build:workers` - Build for Cloudflare Workers using OpenNext
- `npm run dev:workers` - Run Cloudflare Workers in development mode (port 3000)
- `npm run deploy:preview` - Deploy to Cloudflare preview environment
- `npm run deploy:prod` - Deploy to Cloudflare production environment
- Note: Uses `wrangler.toml` for deployment configuration

## Technology Stack

### Core Technologies
- **Framework**: Next.js 15.5.3 with App Router
- **React**: 19.1.0
- **TypeScript**: 5.x with path aliases (`@/*` maps to project root)
- **Styling**: Tailwind CSS 4
- **UI Components**: shadcn/ui (New York style, neutral color scheme, CSS variables enabled)
- **Authentication**: Clerk
- **Database**: PostgreSQL (Neon/Render) with Drizzle ORM
- **State Management**: Zustand (for client-side state)
- **Data Fetching**: TanStack Query (React Query)
- **Package Manager**: Bun (with npm scripts fallback)
- **Deployment**: Cloudflare Workers via OpenNext

### Additional Libraries
- **Internationalization**: next-intl (supports English and Thai)
- **Icons**: Lucide React
- **Date Handling**: date-fns, date-fns-tz, dayjs
- **Charts**: Recharts
- **Form Utilities**: Class Variance Authority (CVA), clsx, tailwind-merge
- **Storage**: AWS S3 SDK, Cloudflare R2
- **Notifications**: Sonner (toast notifications)

## Architecture Overview

### Application Structure

#### Route Organization
- **App Router**: Next.js 15 App Router with internationalization
- **Locale-based routing**: `app/[locale]/` structure for i18n support
- **Protected routes**: Authentication via Clerk middleware
- **Route groups**: `app/[locale]/(app)/dashboard/` for authenticated pages

#### Key Routes
- `/[locale]/` - Landing page
- `/[locale]/sign-in` - Authentication (Clerk)
- `/[locale]/sign-up` - Registration (Clerk)
- `/[locale]/dashboard` - Main dashboard
- `/[locale]/dashboard/trades` - Trade management
- `/[locale]/dashboard/trades/[id]` - Individual trade details
- `/[locale]/dashboard/portfolio` - Portfolio management
- `/[locale]/dashboard/analytics` - Trading analytics
- `/[locale]/dashboard/playbooks` - Trading strategy playbooks
- `/[locale]/dashboard/settings` - User settings
- `/[locale]/dashboard/files` - File management
- `/[locale]/dashboard/sync` - Data synchronization

### Database Schema Architecture

The database uses Drizzle ORM with PostgreSQL and follows a normalized schema design:

#### Core Entities
1. **users** - User accounts synced with Clerk, includes timezone/format preferences
2. **portfolios** - Trading portfolios (FUNDED_ACCOUNT, PERSONAL, DEMO, LIVE)
3. **trades** - Main trade records with aggregate data
4. **tradeEntries** - Individual entry/exit executions for scaling in/out
5. **takeProfitLevels** - Multiple TP levels per trade (TP1, TP2, TP3...)
6. **manualCloses** - Manual partial exit records
7. **playbooks** - User-defined trading strategies with rules
8. **tradePlaybooks** - Links trades to playbooks with rule compliance tracking
9. **tradePsychology** - Emotional state and trading discipline tracking
10. **tradeJournal** - Detailed journal entries per trade
11. **portfolioTransactions** - Deposits/withdrawals
12. **files** - File storage metadata (S3/R2 references)
13. **journalEntries** - Daily journal entries

#### Key Design Patterns
- **Trade Scaling**: Trades can have multiple entries/exits via `tradeEntries` table
- **Partial Closes**: Support for TP levels and manual partial exits
- **Calculated Fields**: Average entry/exit prices, PnL (realized/unrealized) calculated from entries
- **Cascade Deletes**: Proper foreign key relationships with cascade behavior
- **Enums**: PostgreSQL enums for type safety (account types, currencies, trade status)

### State Management

#### Zustand Stores
- `store/portfolio-store.ts` - Portfolio and transaction state management
- `store/trades-store.ts` - Trade data and filtering state

#### React Query
- Used for server state management and caching
- Located in hooks like `useAnalytics.ts`, `useDashboardData.ts`, `use-calendar-data.ts`

### API Structure

API routes follow RESTful conventions under `app/api/`:

#### Core API Endpoints
- `/api/trades` - CRUD operations for trades
- `/api/trades/[id]/close` - Close entire trade
- `/api/trades/[id]/close-tp` - Close specific TP level
- `/api/trades/[id]/close-sl` - Close via stop loss
- `/api/trades/[id]/tp-levels` - Manage take profit levels
- `/api/trades/[id]/playbooks` - Link/manage trade playbooks
- `/api/trades/import` - CSV import functionality
- `/api/trades/stats` - Trading statistics
- `/api/portfolio` - Portfolio management
- `/api/portfolio/[id]/transactions` - Portfolio transactions
- `/api/portfolio/[id]/activate` - Set active portfolio
- `/api/portfolio/limits` - User plan limits
- `/api/playbooks` - Playbook CRUD operations
- `/api/analytics` - Analytics data
- `/api/calendar` - Calendar view data
- `/api/calendar/[date]` - Date-specific trades
- `/api/dashboard` - Dashboard summary data
- `/api/user/settings` - User preferences
- `/api/user/plan` - User subscription plan
- `/api/user/sync` - Clerk user sync webhook
- `/api/files` - File upload/management

### Internationalization (i18n)

- **Configuration**: `i18n.ts` with `next-intl`
- **Supported Locales**: English (`en`), Thai (`th`)
- **Message Files**: `messages/en.json`, `messages/th.json`
- **Middleware**: `middleware.ts` handles locale routing and auth protection
- **Locale Prefix**: Always includes locale in URL (`/en/`, `/th/`)

### Authentication & Authorization

- **Provider**: Clerk
- **Middleware**: Combined Clerk + i18n middleware in `middleware.ts`
- **Public Routes**: Landing page, sign-in, sign-up, user sync webhook
- **Protected Routes**: All dashboard routes require authentication
- **User Sync**: Webhook at `/api/user/sync` to sync Clerk users to database

### Trading Logic & Calculations

#### Trade Calculations (`lib/trades/calculations.ts`)
- Average entry/exit price calculations
- Realized/unrealized PnL calculations
- Win rate and success metrics
- Breakeven calculations
- Fee aggregation

#### PnL Calculator (`lib/utils/pnl-calculator.ts`)
- Position-based PnL calculations
- Supports both BUY and SELL positions
- Handles fees and commissions

#### Trade Helpers (`lib/utils/trade-helpers.ts`)
- Trade status management
- Quantity validation
- Entry/exit processing

### File Storage

- **Configuration**: Supports both S3 and Cloudflare R2
- **Environment Variables**: R2 credentials in `.env.example`
- **Metadata Storage**: `files` table in database
- **User Limits**: Storage quotas based on subscription plan (FREE plan: 0 bytes)

### User Plans & Limits

- **Plan System**: FREE, PRO, PREMIUM tiers
- **Configuration**: `lib/clerk-plans.ts`, `lib/pricing-plans.ts`
- **Plan Helpers**: `lib/utils/plan-helpers.ts`, `lib/utils/plan-validation.ts`
- **Enforcement**: Hooks like `usePortfolioLimits.ts`, `useSubscriptionManager.ts`
- **Features by Plan**: Portfolio limits, trade limits, file storage, TP levels

### Timezone & Date Handling

- **User Preferences**: Stored in `users` table (timezone, dateFormat, timeFormat)
- **Utilities**: `lib/utils/timezone.ts` for timezone conversions
- **Date Libraries**: date-fns, date-fns-tz, dayjs
- **Hooks**: `useUserTimePreferences.ts` for user-specific date/time formatting

### Component Organization

- `components/ui/` - shadcn/ui base components (buttons, dialogs, inputs, etc.)
- `components/trades/` - Trade-specific components (add/edit modals, trade cards, symbol selector)
- `components/dashboard/` - Dashboard layout and components
- `components/portfolio/` - Portfolio management components
- `components/analytics/` - Analytics visualizations
- `components/calendar/` - Calendar view components
- `components/auth/` - Authentication components
- `components/providers/` - React context providers
- `components/server/` - Server components

### Testing & Scripts

- **No formal test framework** currently configured (no Jest/Vitest in package.json)
- **Testing Scripts**: Located in `scripts/` directory (prefixed with `test-`)
  - Test database connections, API endpoints, PnL calculations, TP functionality
  - Run with: `tsx scripts/test-<name>.ts`
- **Database Scripts**: `scripts/seed.ts` for seeding, `scripts/migrate-db.sh` for migrations

## Development Patterns

### TypeScript Configuration
- Path alias: `@/*` maps to project root
- Strict mode enabled in `tsconfig.json`
- React 19 types included

### Component Patterns
- Use shadcn/ui components as base
- Follow New York style variant conventions
- Use CVA (Class Variance Authority) for component variants
- Use `cn()` utility (tailwind-merge + clsx) for conditional classes

### API Patterns
- Use Clerk's `auth()` for authentication in API routes
- Validate user permissions before operations
- Return proper HTTP status codes
- Handle errors with try-catch and appropriate error messages
- Use Drizzle ORM for database queries

### Database Patterns
- Use Drizzle ORM for all database operations
- Import db from `lib/db/index.ts`
- Import schema from `lib/db/schema.ts`
- Use transactions for multi-step operations
- Schema location: `lib/db/schema.ts`
- Migrations output: `drizzle/` directory

### State Management Patterns
- Use Zustand for client-side UI state
- Use React Query for server state and caching
- Keep stores minimal and focused
- Use hooks for data fetching and mutations

### Internationalization Patterns
- Import `useTranslations` from `next-intl`
- Access messages via key paths (e.g., `t('dashboard.title')`)
- Add new translations to both `messages/en.json` and `messages/th.json`
- Use `useLocale()` hook to get current locale

## Environment Variables

Required environment variables (see `.env.example`):

### Database
- `DATABASE_URL` - PostgreSQL connection string (Neon/Render)

### Authentication (Clerk)
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard`
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard`

### Storage (Optional - Cloudflare R2)
- `R2_BUCKET_NAME`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_ACCOUNT_ID`
- `R2_ENDPOINT`
- `R2_PUBLIC_BASE_URL`

### Payments (Optional - Stripe)
- `STRIPE_PUBLISHABLE_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`

## Key Files to Know

### Configuration
- `next.config.ts` - Next.js configuration with next-intl
- `drizzle.config.ts` - Database configuration and schema path
- `tsconfig.json` - TypeScript configuration with path aliases
- `components.json` - shadcn/ui configuration
- `middleware.ts` - Clerk auth + i18n routing
- `wrangler.toml` - Cloudflare Workers deployment config
- `open-next.config.ts` - OpenNext for Cloudflare Workers

### Entry Points
- `app/layout.tsx` - Root layout with providers
- `app/[locale]/layout.tsx` - Locale-specific layout
- `app/[locale]/(app)/layout.tsx` - Authenticated app layout
- `i18n.ts` - Internationalization configuration

### Database
- `lib/db/schema.ts` - Complete database schema with all tables
- `lib/db/index.ts` - Database client initialization

### Utilities
- `lib/utils.ts` - Base utility (cn function)
- `lib/trades/calculations.ts` - Trading calculations
- `lib/utils/pnl-calculator.ts` - PnL calculations
- `lib/utils/timezone.ts` - Timezone conversions
- `lib/clerk-plans.ts` - Subscription plan definitions

## Important Notes

### Development with Bun
- Install packages with `bun install`
- Run scripts with npm commands (e.g., `npm run dev`)
- Both `bun.lock` and `package-lock.json` exist - prefer Bun

### Database Migrations
- Always generate migrations with `npm run db:generate` after schema changes
- Test migrations in development before applying to production
- Use `npm run db:push` for rapid iteration in development
- Use `npm run db:migrate` for production deployments

### Cloudflare Workers Deployment
- Build with `npm run build:workers` before deploying
- Test locally with `npm run dev:workers`
- Deploy to preview with `npm run deploy:preview`
- Deploy to production with `npm run deploy:prod`
- R2 bucket binding required for incremental cache

### Trading Domain Logic
- Trades support multiple entries and exits (scaling)
- Average prices calculated from all entries/exits
- PnL split into realized (closed portions) and unrealized (open portions)
- Take profit levels can be partially hit
- Manual closes tracked separately for historical reference
- Fees aggregated across all entries/exits

### Subscription Plans
- FREE plan: Limited features, no file uploads (0 bytes storage)
- PRO plan: More portfolios, trades, TP levels, file storage
- PREMIUM plan: Unlimited access
- Plan limits enforced in API routes and UI hooks
- Plan metadata stored in Clerk user metadata

### File Management
- Files stored in S3 or Cloudflare R2
- Metadata in `files` table
- User storage quotas enforced
- Files can be associated with trades or portfolio-level

### Internationalization
- Always update both English and Thai translations
- Locale routing handled automatically by middleware
- User preference for locale stored in browser/URL
- All UI text should go through translation keys

## Debugging

### Common Issues
- **Database connection errors**: Check `DATABASE_URL` in `.env.local`
- **Clerk auth issues**: Verify Clerk keys and webhook configuration
- **Build errors**: Ensure Bun dependencies installed correctly
- **Timezone issues**: Check user timezone preference in database
- **PnL calculation discrepancies**: Review trade entries and fee calculations

### Development Tools
- Drizzle Studio: `npm run db:studio` - Visual database browser
- React Query Devtools: Enabled in development mode
- Network tab: Monitor API calls and responses
- Test scripts: Use `scripts/test-*.ts` files for isolated testing
