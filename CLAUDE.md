# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- `bun install` - Install dependencies (project uses Bun as package manager)
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Project Architecture

This is a **Next.js 15** trading journal platform (Keptrade) with the following technology stack:

### Core Technologies
- **Frontend**: Next.js 15 with App Router, React 19, TypeScript
- **Styling**: Tailwind CSS 4, shadcn/ui components (New York style)
- **Authentication**: Clerk
- **Database**: Neon (PostgreSQL) with Drizzle ORM
- **Package Manager**: Bun

### Project Structure
- Uses Next.js App Router architecture
- TypeScript configuration with path aliases (`@/*` maps to root)
- shadcn/ui components configured in `components.json` with:
  - Style: "new-york"
  - Base color: "neutral" 
  - CSS Variables enabled
  - Components in `@/components`, utils in `@/lib/utils`

### Key Configuration Files
- `components.json` - shadcn/ui configuration
- `tsconfig.json` - TypeScript with `@/*` path mapping
- No custom Tailwind config file (using defaults)

### Dependencies of Note
- React 19.1.0 and Next.js 15.5.3 (latest versions)
- Lucide React for icons
- Class Variance Authority (CVA) for component variants
- Tailwind Merge for conditional classes

### Environment Variables Required
- `CLERK_SECRET_KEY` - Clerk authentication
- `DATABASE_URL` - Database connection (Render Postgres)

## Development Notes

The project appears to be in early development stage - the current `app/page.tsx` shows Next.js default content. Based on git status, significant refactoring has occurred with many dashboard-related files being deleted.

When working with this codebase:
- Use Bun for package management (install with `bun install`)
- Follow shadcn/ui patterns for UI components
- Leverage the configured path aliases for imports
- Database operations should use Drizzle ORM patterns
