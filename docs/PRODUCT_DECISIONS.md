# GitFront — Product Decisions

**Status:** Phase 3.1 (architecture closure). Records the **approved** decisions that
close the open architecture gaps, plus deferred/excluded items. This document is the
single list of what is decided, what is deferred, and what is excluded.
**Companion docs:** `docs/PRODUCT_VISION.md`, `docs/PRD.md`, `docs/MVP_SCOPE.md`.

## 1. Approved decisions

| # | Decision | Rationale | Where reflected |
| --- | --- | --- | --- |
| D1 | **Next.js App Router** | Industry-standard, RSC-friendly, single deployment; matches the rendering + runtime-route needs of Portfolio Studio. | Foundation scaffold; `app/` directory. |
| D2 | **Modular monolith** | One deployable, clear module boundaries, no premature microservices. | `src/modules/*` structure. |
| D3 | **PostgreSQL + Drizzle ORM** | Relational integrity for a structured profile + versioning; Drizzle is type-safe and SQL-first. | `src/db/`, `drizzle/`. |
| D4 | **Auth.js (next-auth v5) + GitHub OAuth** | `next-auth@5.0.0-beta.32` is the App Router-compatible line; GitHub provider is first-class. | `src/auth.ts`, `src/modules/auth`. |
| D5 | **Drizzle adapter for Auth.js** | One ORM; Auth.js v5 ships `@auth/drizzle-adapter` with a compatible schema. **One session system** — no second custom auth. | `src/db/schema/auth.ts`, `src/modules/auth/adapter.ts`. |
| D6 | **Database sessions** | Persistent, revocable sessions; aligns with the Drizzle adapter and the auditability requirement. | `session.strategy: 'database'`. |
| D7 | **GitHub sign-in ≠ repository-publishing permission** | Least privilege; sign-in must never grant repo modification. Publishing is a separate GitHub App authorization (deferred). | Auth design; future GitHub App scope. |
| D8 | **One canonical `ProfileDocument`** | Single source of truth for shared identity data; no duplicate models. | `src/schema/profile.ts`. |
| D9 | **Profile revisions are append-only & immutable** | Versioning/auditability; published versions are distinguishable from drafts. | `profiles`/`profile_revisions` tables. |
| D10 | **Imported GitHub data stored separately** | Must never silently overwrite user-authored content; must be distinguishable. | `github_snapshots` / imported-source markers. |
| D11 | **API unversioned initially** | Small surface; version only when a breaking change requires it. | `app/api/...`. |
| D12 | **Portfolio served from runtime routes** (initially) | Simpler than static export for MVP; supports per-release rendering. | `app/portfolio/[handle]/` (later). |
| D13 | **Strict TypeScript** | Type safety at boundaries; do not weaken strictness to pass a build. | `tsconfig.json`. |
| D14 | **Zod for all boundary validation** | One validation library; strict schemas at the edges. | `src/schema/`. |

## 2. Architecture gaps closed (Phase 3.1)

### 2.1 Auth.js alignment

- **Resolved:** Auth.js v5 via `next-auth@5.0.0-beta.32` (the App Router-compatible
  package). The `@auth/nextjs-app-router` package **does not exist** and is not used.
- **Resolved:** The Drizzle adapter (`@auth/drizzle-adapter@1.11.3`) with an
  Auth.js-compatible schema (`users`, `accounts`, `sessions`, `verification_tokens`)
  using **snake_case** table/column names.
- **Resolved:** A **single** auth system. No second custom session/token system.
- **Resolved:** GitHub **sign-in** is configured separately from (and grants no)
  repository-publishing permissions.

### 2.2 Database DDL ordering

- **Resolved:** The initial migration is ordered so that `profiles` and
  `profile_revisions` are created **before** the circular foreign keys
  (`profiles → profile_revisions` / `profile_revisions → profiles`) are added as a
  separate, ordered step. All FKs, uniqueness constraints, indexes, deletion behavior
  (`ON DELETE CASCADE`/`RESTRICT`), and revision-concurrency handling are reviewed.

### 2.3 API alignment

- **Resolved:** Auth routes/callbacks align with the real Auth.js v5 handler export
  (`handlers` → `app/api/auth/[...nextauth]/route.ts`). No invented endpoints. The only
  additional API surface in the foundation is the **health-check** endpoint
  (`GET /api/health`), which is operational, not product.

### 2.4 Decisions recorded

See Section 1 (approved) and Sections 3–4 (deferred/excluded).

## 3. Deferred (deliberately, with triggers)

| Item | Decision | Trigger to revisit |
| --- | --- | --- |
| GitHub App repository publishing | **Deferred** until core profile + README workflows work. | Core profile + README rendering/publishing stable. |
| Hosting provider | **Deferred** — keep portable. | Choosing a deployment host. |
| Database provider | **Deferred** — portable via `DATABASE_URL`. | Choosing a managed Postgres. |
| Object storage | **Deferred** — no measured need. | A real need for uploaded assets. |
| Redis / external cache | **Deferred** — no measured need; in-memory sufficient for MVP. | Measurable performance need. |

## 4. Excluded from MVP

| Item | Decision |
| --- | --- |
| Billing / subscriptions / usage metering | **Excluded** from MVP entirely. |
| AI features | **Excluded** from MVP. |
| Email/password credentials auth | **Excluded** (GitHub-first). |
| Multi-owner collaborative editing | **Excluded** (single-owner profiles). |

## 5. Open / needs verification

Items that require external confirmation before they can be treated as fact:

- **NEEDS VERIFICATION:** Specific hosting/database provider capabilities and pricing.
  No provider is selected; no pricing claims are made.
- **NEEDS VERIFICATION:** GitHub App scope/permission details for the deferred
  publishing feature (to be confirmed when that phase begins).
- **NEEDS VERIFICATION:** Template catalog and rendering fidelity requirements (later
  phases).

## 6. Decision log (change history)

| Phase | Change |
| --- | --- |
| Phase 1 (Audit) | Identified missing product specs (vision/PRD/scope/journeys/decisions). |
| Phase 2 (Architecture) | Designed 25 architecture docs; flagged Auth.js alignment, DDL ordering, API alignment as gaps to close. |
| Phase 3.1 (Foundation) | **Closed the gaps**: Auth.js v5 + Drizzle adapter (single session system, GitHub sign-in separated from publishing); corrected DDL ordering; aligned API routes to Auth.js; recorded all approved/deferred/excluded decisions in this document. |
