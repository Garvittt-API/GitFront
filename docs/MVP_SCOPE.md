# GitFront — MVP Scope

**Status:** Phase 3.1. Defines what is **in MVP** vs **deferred** vs **excluded**, and the
**Phase 3.1 milestone boundary** that implementation must respect.
**Companion docs:** `docs/PRD.md`, `docs/PRODUCT_VISION.md`, `docs/PRODUCT_DECISIONS.md`.

## 1. Phase 3.1 milestone boundary (what is built NOW)

Phase 3.1 delivers the **architecture closure + project foundation** only:

- **Architecture corrections:** Auth.js alignment (v5 + Drizzle adapter), corrected
  PostgreSQL DDL dependency ordering, aligned API routes, ADR/audit updates.
- **Product specs:** the five documents under `docs/` (vision, PRD, MVP scope, user
  journeys, product decisions).
- **Foundation:** Next.js App Router scaffold, TypeScript strict, React, Tailwind CSS,
  PostgreSQL + Drizzle, Zod, Auth.js (prepared for GitHub OAuth), Vitest (unit),
  Playwright (browser), ESLint/format/type-check, env validation, shared logging +
  error handling, health-check endpoint, `.env.example`, `.gitignore`, updated README.
- **Database foundation:** correct initial schema + migration (all 15 tables, correct
  FK ordering).
- **Canonical profile schema:** versioned `ProfileDocument` Zod schema (v1).
- **Design foundation:** typography/spacing tokens, semantic color tokens, reusable
  primitives, responsive layout, dark + light themes, accessible focus/keyboard.
- **Test infrastructure:** Vitest + Playwright configuration and at least one unit test.

### Phase 3.1 explicitly does NOT implement

- Complete auth UX (sign-in pages, callbacks UI, session-gated routes UX) — Auth.js is
  **configured and wired** but the full flow UX is later.
- GitHub import of profile data.
- README editor and template rendering.
- Portfolio builder and portfolio publishing.
- GitHub PR-based publishing (GitHub App).
- Any AI features.
- Billing / subscriptions / usage metering.

## 2. MVP scope (the minimum viable product, across later phases)

The MVP is the smallest coherent product that delivers the core value: **one profile,
two studios, publishable outputs.**

### In MVP

| Area | MVP requirement |
| --- | --- |
| Auth | GitHub OAuth sign-in (Auth.js, DB sessions). Sign-in ≠ repo permissions. |
| Canonical profile | One structured, versioned `ProfileDocument`; strict Zod validation. |
| README Studio | Render canonical profile → Markdown via templates; README-specific customization; publish an immutable versioned artifact. |
| Portfolio Studio | Render canonical profile → web portfolio via runtime routes; portfolio-specific customization; publish a versioned release. |
| Consistency | Shared data is one source of truth; per-studio customization stays independent. |
| Import | GitHub import **as a starting point** that never silently overwrites authored content; imported data distinguishable. |
| Visibility | User-controlled visibility (public/draft) for profile and outputs. |
| Publishing | Versioned, immutable, distinguishable published artifacts; drafts distinct from published. |
| Health | Health-check endpoint for operational readiness. |

### MVP acceptance criteria

1. A developer signs in with GitHub and reaches a workspace.
2. The developer maintains **one** canonical profile that both studios render from.
3. Editing shared data updates both studios' shared output; per-studio customization is
   unaffected.
4. The developer can publish a README version and a portfolio release; published versions
   are immutable and distinguishable from drafts.
5. GitHub-imported data is stored/marked separately and never overwrites authored data.
6. GitHub sign-in grants no repository-modification permission.
7. Lint, typecheck, unit tests, and a production build all pass.

## 3. Deferred (deliberately, until a trigger is met)

| Item | Deferred because | Trigger to revisit |
| --- | --- | --- |
| GitHub App repository publishing (PR-based README push) | Must not build before the core profile + README workflows work. | Core profile + README rendering/publishing is working and stable. |
| Hosting provider | No provider chosen; keep portable. | Choosing a host for deployment. |
| Database provider | No provider chosen; keep portable via `DATABASE_URL`. | Choosing a managed Postgres. |
| Object storage | No storage need measured yet. | A real need for uploaded assets appears. |
| Redis / external cache | No measured performance need; in-memory is sufficient for MVP. | Measurable performance need appears. |

## 4. Excluded from MVP (not part of the product now)

- **Billing, subscriptions, usage metering, invoices** — excluded entirely for MVP.
- **AI features** — not part of MVP.
- **Email/password credentials auth** — GitHub-first; not required for MVP.
- **Multi-user collaborative editing** of a single profile — single-owner profiles in MVP.

## 5. Technical scope constraints

- **Modular monolith** — one deployment, clear module boundaries. No microservices.
- **One canonical profile** — no duplicate data models.
- **Unversioned API initially** — `/api/...` without a version prefix until a breaking
  change requires versioning.
- **Portfolio runtime routes** — portfolio pages are served as runtime routes (not only
  static export) in MVP.
- **Strict TypeScript** — do not weaken strictness to pass a build.
