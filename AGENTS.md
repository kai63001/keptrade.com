# Repository Guidelines

## Project Structure & Module Organization
- `app/`: Next.js routes, layouts, and server actions colocated with their owners.
- `components/`: Reusable UI; primitives under `components/ui`, domain widgets grouped by feature.
- `hooks/`, `lib/`, `store/`: Shared logic, utilities, and Zustand stores.
- `drizzle/`: Database schema, migrations, generated types; keep schema edits and migrations together.
- `messages/`, `i18n/`: Localization resources.
- `scripts/`: One-off operational or verification scripts (run with `npx tsx`).
- `public/`: Static assets; `docs/`: Project documentation.

## Build, Test, and Development Commands
- `npm install`: Install dependencies without regenerating the lockfile.
- `npm run dev`: Start the Next.js dev server.
- `npm run build`: Produce the production bundle.
- `npm run start`: Preview the production build.
- `npm run lint`: Run ESLint; fix reported issues before commits.
- Drizzle workflow: `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`, `npm run db:check`.

## Coding Style & Naming Conventions
- Language: TypeScript-first with functional React components.
- Formatting: Two-space indentation, single-quote imports, Tailwind for styling (reuse helpers from `lib/utils`).
- Files: Kebab-case (e.g., `trade-history-table.tsx`); components export PascalCase; utilities use camelCase.
- Keep server actions near their route; avoid duplicating helper functions outside shared dirs.

## Testing Guidelines
- Tests live in `scripts/` as targeted TS runners (`npx tsx scripts/test-trade-creation.ts`).
- Extend existing scripts or document new ones when covering critical flows.
- Re-run `npm run lint` and relevant Drizzle commands after schema or data-service changes.

## Commit & Pull Request Guidelines
- Commit format: `type(scope): summary` (e.g., `feat(analytics): add win-rate chart`).
- Keep commits focused; separate schema updates from UI changes.
- PR description should include problem statement, solution summary, screenshots for UI, env or migration notes, and lint/DB check confirmations.

## Security & Configuration Tips
- Store secrets in `.env.local`; document non-secret additions in `.env.example`.
- Guard Clerk, Neon, and other credentials; never commit real keys.
- Announce database migrations in PRs and ensure generated SQL is committed.
