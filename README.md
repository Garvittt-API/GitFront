# GitFront

**GitFront** is a developer identity platform. A developer maintains **one canonical,
structured developer profile** and renders it into two equally first-class public
presences:

- **README Studio** — a generated, maintained `README.md` (GitHub profile README or a
  project README).
- **Portfolio Studio** — a hosted, customizable web portfolio.

Both studios share a single source of truth (the canonical `ProfileDocument`) and
independently support presentation and customization. GitHub provides sign-in and,
later, import data and publishing distribution.

> **Status:** Phase 3.1 — architecture closure + project foundation. The app scaffold,
> database schema/migrations, canonical profile schema, design foundation, and test
> infrastructure are in place. Full studio features (README editor, Portfolio builder,
> GitHub import, GitHub App publishing, AI, Billing) are implemented in later phases.

## Tech stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js (App Router) |
| Language | TypeScript (strict) |
| UI | React + Tailwind CSS v4 |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| Validation | Zod v4 |
| Auth | Auth.js (`next-auth` v5) + GitHub OAuth + Drizzle adapter |
| Unit tests | Vitest |
| Browser tests | Playwright |

## Project structure

```
src/
  app/                 # Next.js App Router (routes, layout, health endpoint)
  auth.ts              # Auth.js v5 config (handlers, auth, signIn, signOut)
  components/          # Reusable UI primitives + theme + navigation
  db/                  # Drizzle client + schema (auth, profile, workspace)
  lib/                 # Shared utilities (env, logger, errors, cn, version)
  modules/             # Modular-monolith boundaries
    auth/              #   Auth.js provider + adapter
    profile/           #   Canonical ProfileDocument + persistence (source of truth)
    readme/            #   README Studio (rendering — later phases)
    portfolio/         #   Portfolio Studio (rendering — later phases)
  schema/              # Canonical ProfileDocument Zod schema
  test/                # Test setup
drizzle/               # Generated SQL migrations
docs/                  # Product specs + architecture
e2e/                   # Playwright tests
```

## Getting started

### Prerequisites

- Node.js >= 20
- A PostgreSQL instance (local or managed)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill in `DATABASE_URL` and the Auth.js secrets. Generate a strong `AUTH_SECRET`:

```bash
npx auth secret
```

> GitHub App repository-publishing credentials are intentionally absent — publishing is
> deferred until the core profile + README workflows work. Billing is excluded from the MVP.

### 3. Create the database schema

```bash
npm run db:generate   # derive SQL from the Drizzle schema (if schema changed)
npm run db:migrate    # apply migrations to DATABASE_URL
```

### 4. Run the app

```bash
npm run dev           # http://localhost:3000
```

## Available scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Start the production server |
| `npm run lint` | ESLint (flat config) |
| `npm run typecheck` | TypeScript strict type-check (`tsc --noEmit`) |
| `npm run format` | Prettier write |
| `npm run format:check` | Prettier check |
| `npm test` | Vitest unit tests |
| `npm run test:coverage` | Vitest with coverage |
| `npm run test:e2e` | Playwright browser tests (requires `npx playwright install`) |
| `npm run db:generate` | Generate a migration from the schema |
| `npm run db:migrate` | Apply migrations |
| `npm run db:push` | Push schema to the database (dev) |
| `npm run db:studio` | Drizzle Studio |

## Health check

```bash
curl http://localhost:3000/api/health
```

Returns application liveness and a database connectivity probe (`ok` or `degraded`).

## Security notes

- **Never commit secrets.** Real values live only in `.env.local` (git-ignored).
- GitHub **sign-in** is separate from (and grants no) repository-publishing permission.
- Access tokens and secrets are never exposed to the browser.
- All data is validated at system boundaries with Zod.
- Private-visibility profile items are stripped at the public delivery boundary.

## Documentation

- Product: `docs/PRODUCT_VISION.md`, `docs/PRD.md`, `docs/MVP_SCOPE.md`, `docs/USER_JOURNEYS.md`, `docs/PRODUCT_DECISIONS.md`
- Architecture: `docs/architecture/`
- Phase report: `docs/implementation/PHASE_3_1_REPORT.md`

## License

MIT
