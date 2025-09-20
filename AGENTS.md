# Repository Guidelines

## Project Structure & Module Organization
`app/` hosts Next.js route groups and layouts; colocate server actions with the route that owns them. `components/` contains reusable UI, with primitives under `components/ui` and feature widgets grouped by domain. Shared logic lives in `lib/` (services, data helpers, utilities) and `hooks/`, while Zustand stores are in `store/`. Database schema files, migrations, and generated types stay under `drizzle/`. Localization resources live in `messages/` and `i18n/`. Keep one-off operational scripts inside `scripts/`, documentation in `docs/`, and static assets in `public/`.

## Build, Test, and Development Commands
Install dependencies with `npm install` to preserve the lockfile. Run the local app via `npm run dev`, ship builds with `npm run build`, and verify the production bundle through `npm run start`. Lint before every commit using `npm run lint`. Database workflows use Drizzle Kit: `npm run db:generate` after schema edits, `npm run db:migrate` for applying migrations, `npm run db:seed` for populating fixtures, and `npm run db:check` to validate pending changes. Use `npm run db:studio` when you need an interactive schema view.

## Coding Style & Naming Conventions
Write TypeScript first. Prefer functional React components and colocated helper hooks. Match the existing two-space indentation and single-quote imports. File names remain kebab-case (`portfolio-overview.tsx`), exported components stay PascalCase, and utilities or stores use camelCase. Lean on Tailwind classes for styling, pulling shared patterns from `lib/utils` rather than crafting new concatenation helpers.

## Testing Guidelines
Automated coverage currently relies on targeted TS scripts in `scripts/` (examples: `npx tsx scripts/test-trade-creation.ts`, `npx tsx scripts/test-db-connection.ts`). Extend these scripts or add new ones for critical flows. Document how to execute them in your PR description and include expected outputs. Always rerun linting and any impacted database commands after schema or data-service changes.

## Commit & Pull Request Guidelines
Follow the conventional commit format visible in history: `type(scope): short summary` (`feat(analytics): add win-rate chart`). Keep commits scoped and separate schema updates from UI tweaks. PRs should explain the problem, highlight the solution, call out UI changes with screenshots, and list required env or migration steps. Link tickets or docs when available and confirm that linting and database checks have passed.

## Database & Environment Notes
Environment variables belong in `.env.local`; reflect non-secret additions in `.env.example`. Guard Clerk and Neon credentials carefully. Coordinate on migrations by announcing them in PR descriptions and verifying `npm run db:generate` output is committed.
