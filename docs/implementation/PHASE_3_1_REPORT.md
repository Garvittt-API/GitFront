# Phase 3.1 Report — Architecture Closure + Project Foundation

**Status:** COMPLETE. Phase 3.1 implemented and verified. **Phase 3.2 is NOT started** — awaiting explicit approval.
**Date:** 2026-11-28
**Branch:** `arena/52790eea-gitfront` (from `05284b1` of `main`)

## 1. Summary

Phase 3.1 closed the architecture gaps and built the project foundation for
**GitFront**, a developer identity platform: one canonical developer profile
rendered into two first-class studios (README Studio, Portfolio Studio).

Delivered:
- 5 product specs + architecture ADR/audit updates (architecture closure).
- Next.js App Router + TypeScript strict + React + Tailwind CSS v4 +
  PostgreSQL + Drizzle ORM + Zod v4 + Auth.js (v5, prepared for GitHub OAuth) +
  Vitest + Playwright foundation.
- Correct initial database schema + migration (16 tables, correct DDL ordering,
  circular FKs resolved).
- Canonical versioned `ProfileDocument` Zod schema (v1).
- Design foundation (tokens, primitives, dark/light, accessible).
- Test infrastructure (Vitest unit tests, Playwright config).
- Shared logging, error handling, env validation, health endpoint.

**Milestone boundary respected:** No complete auth UX, GitHub import, README
editor/templates, Portfolio builder/publishing, GitHub PR publishing, AI, or
Billing were implemented.

## 2. Architecture gaps closed

| Gap | Resolution |
| --- | --- |
| Auth.js alignment | Auth.js v5 (`next-auth@5.0.0-beta.32`) via App Router `handlers`; single Drizzle adapter (`@auth/drizzle-adapter`) with Auth.js-compatible schema; **one** session system; GitHub sign-in separate from repo-publishing permission. |
| Database DDL ordering | `profiles`/`profile_revisions` created first; all FKs (including circular `profiles ↔ profile_revisions`) emitted as `ALTER TABLE ... ADD CONSTRAINT` after both tables exist. |
| API alignment | Auth routes use the real Auth.js `handlers` (no invented endpoints). Added operational `GET /api/health`. |
| Decisions | Recorded in `docs/PRODUCT_DECISIONS.md` (approved/deferred/excluded). ADRs updated (ADR-001/002/005/006/007/008/009 → Approved). |

**Schema note:** Auth.js's Drizzle adapter requires a `verification_tokens` table,
omitted from the Phase 2 15-table list. The implemented schema has **16** tables
(15 + `verification_tokens`) — a required Auth.js-alignment addition.

**TypeScript note:** Cross-table circular FKs cannot be inferred by TypeScript
(TS7022/TS7024, a documented Drizzle/TS limitation). The `profiles →
profile_revisions` circular edges are modelled as plain uuid columns in the
Drizzle schema and enforced as real FKs in the initial migration SQL — keeping
`strict` TypeScript fully enabled with **no suppressions**. Non-circular and
self-referencing edges remain typed via Drizzle's `foreignKey()`.

## 3. Approved decisions (summary)

See `docs/PRODUCT_DECISIONS.md` for the full table. Key approvals:
Next.js App Router · Modular monolith · PostgreSQL + Drizzle · Auth.js + GitHub
OAuth (single session system, GitHub sign-in ≠ repo permission) · Database
sessions · One canonical `ProfileDocument` · Append-only immutable revisions ·
Imported data stored separately · API unversioned initially · Portfolio runtime
routes initially · Strict TypeScript · Zod at boundaries.

**Deferred:** GitHub App publishing, hosting/DB provider, object storage, Redis.
**Excluded from MVP:** Billing, AI, credentials auth, multi-owner editing.

## 4. Final structure

```
.
├── app? no — src/app/                 # Next.js App Router
├── src/
│   ├── app/                           # layout, page, globals.css, api/health, api/auth/[...nextauth]
│   ├── auth.ts                        # Auth.js v5 config (handlers, auth, signIn, signOut)
│   ├── components/                   # ui/ (button, input, card), theme-provider, theme-toggle, site-nav
│   ├── db/                           # index.ts (client) + schema/ (auth, profile, workspace)
│   ├── lib/                          # env, logger, errors, cn, version
│   ├── modules/                      # auth, profile, readme, portfolio (modular-monolith boundaries)
│   ├── schema/                       # profile-document.ts (canonical ProfileDocument) + tests
│   └── test/                         # vitest.setup.ts
├── drizzle/                           # 0000_*.sql (initial migration) + meta + README.md
├── e2e/                              # smoke.spec.ts (Playwright)
├── docs/                              # product specs + architecture + implementation
├── .env.example · .gitignore · .prettierrc.json · .prettierignore
├── eslint.config.mjs · next.config.ts · postcss.config.mjs · tsconfig.json
├── drizzle.config.ts · playwright.config.ts · vitest.config.ts
└── package.json
```

## 5. Database migration details

- **Dialect:** PostgreSQL. **Tooling:** Drizzle ORM + drizzle-kit.
- **Tables (16):** `users`, `accounts`, `sessions`, `verification_tokens` (Auth.js);
  `profiles`, `profile_revisions`, `profile_versions`; `github_snapshots`,
  `github_repositories`, `project_entries`, `templates`, `portfolio_releases`,
  `github_installations`, `github_publications`, `background_operations`,
  `webhook_events`.
- **Ordering:** All `CREATE TABLE` statements first; all FKs via
  `ALTER TABLE ... ADD CONSTRAINT` afterward. Circular FKs resolved:
  - `profile_revisions.profile_id → profiles.id` (cascade)
  - `profiles.current_revision_id → profile_revisions.id` (set null)
  - `profiles.published_revision_id → profile_revisions.id` (set null)
  - `profile_revisions.parent_revision_id → profile_revisions.id` (self, set null)
- **Uniqueness:** `users.email`, `profiles.user_id`, `profiles.slug`,
  `profiles.handle`-equivalent (slug), `accounts(provider, providerAccountId)`,
  `verification_tokens(identifier, token)`, `github_publications.idempotency_key`,
  `templates.name`, `webhook_events(provider, eventId)` (via index).
- **Deletion behavior:** cascade where appropriate (sessions/accounts/profile
  children), `set null` for optional pointers.
- **Revision concurrency:** `profile_revisions.revision_number` (integer) +
  append-only immutability (architecture ADR-016 optimistic concurrency).
- **Imported vs authored:** imported GitHub facts stored in `github_snapshots` /
  `github_repositories` separately; `project_entries`/document `source`
  distinguishes `authored` vs `imported`.
- **Migration file:** `drizzle/0000_massive_post.sql`.

## 6. ProfileDocument schema (v1)

Single canonical, versioned Zod schema (`src/schema/profile-document.ts`):
`schemaVersion: 1`, `id`, `identity` (displayName, handle, email, location,
pronouns, avatarUrl, website), `headline`, `biography`, `socialLinks[]`,
`skills[]`, `projects[]` (with `source: authored|imported`), `experience[]`,
`education[]`, `certifications[]`, `customSections[]`, `readme` (renderer
config), `portfolio` (renderer config), `theme` (shared), `sectionOrder[]`,
`visibility`.

- **Strict Zod:** required identity fields, handle charset regex, http(s)-only
  URLs, `YYYY-MM`/`YYYY` date formats, unique item ids within arrays, length caps.
- **Provenance:** imported items carry `source: 'imported'`; `toPublicProfileDocument()`
  strips private-visibility items at the delivery boundary.
- **No duplicate data models:** the document is the single source of truth;
  renderer-specific config is namespaced (`readme`/`portfolio`) and independent.

## 7. Commands executed & results

| Command | Result |
| --- | --- |
| `npm install` | ✅ 439 packages installed |
| `npx tsc --noEmit` | ✅ No errors (strict) |
| `npx eslint .` | ✅ No errors |
| `npx vitest run` | ✅ 16 tests passed (ProfileDocument 11, env 5) |
| `npx drizzle-kit generate` | ✅ Initial migration generated (16 tables) |
| `npm run build` | ✅ Compiled + typechecked; routes: `/`, `/api/auth/[...nextauth]`, `/api/health` |
| `npm run start` + curl | ✅ Home renders; `/api/health` → 200 (`degraded`, db down — no Postgres in sandbox); `/api/auth/providers` → 200 (GitHub provider) |

**Environment note:** No PostgreSQL instance is available in the sandbox, so the
DB probe reports `degraded` (HTTP 200, graceful). The migration SQL was validated
structurally (Drizzle generation + FK/ordering review); a live `drizzle-kit
migrate` against a real Postgres is a remaining step for the user's environment.

## 8. Remaining blockers / next steps

- **Live DB migration:** run `npm run db:migrate` against a real PostgreSQL
  (not possible in this sandbox — no Postgres available).
- **Playwright browsers:** `npx playwright install` is required to run e2e tests
  (browser binaries not installed in this sandbox; e2e is configured but not executed).
- **Phase 3.2 (NOT started):** complete auth UX, GitHub import, README
  editor/templates, Portfolio builder/publishing, GitHub PR publishing, AI,
  Billing. **Awaiting explicit approval.**

## 9. Files created / modified

**Created (product specs & docs):** `docs/PRODUCT_VISION.md`, `docs/PRD.md`,
`docs/MVP_SCOPE.md`, `docs/USER_JOURNEYS.md`, `docs/PRODUCT_DECISIONS.md`,
`docs/implementation/PHASE_3_1_REPORT.md`.

**Modified (architecture):** `docs/architecture/ARCHITECTURE_DECISIONS.md`
(ADR approvals), `docs/architecture/ARCHITECTURE_AUDIT.md` (§12 closure).

**Created (foundation config):** `package.json`, `tsconfig.json`,
`next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`,
`drizzle.config.ts`, `vitest.config.ts`, `playwright.config.ts`,
`.env.example`, `.gitignore`, `.prettierrc.json`, `.prettierignore`.

**Created (app):** `README.md` (rewritten), `src/` (app, auth, components, db,
lib, modules, schema, test), `drizzle/0000_massive_post.sql`, `drizzle/README.md`,
`drizzle/meta/`, `e2e/smoke.spec.ts`.

## 10. Local run instructions

```bash
npm install
cp .env.example .env.local          # set DATABASE_URL + AUTH_SECRET (npx auth secret)
npm run db:generate && npm run db:migrate
npm run dev                          # http://localhost:3000
# verify: curl http://localhost:3000/api/health
```

Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `format`, `test`,
`test:coverage`, `test:e2e`, `db:generate`, `db:migrate`, `db:push`, `db:studio`.

## 11. Stop condition

Phase 3.1 is complete and verified. **No push, deploy, external service, or paid
provider was configured.** Phase 3.2 is **not** started — this report is
submitted for review and explicit approval before proceeding.
