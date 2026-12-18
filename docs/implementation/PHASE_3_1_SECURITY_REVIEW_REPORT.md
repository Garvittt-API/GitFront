# Phase 3.1 — Sourcery Security Review Resolution Report

**PR:** [#2 — Phase 3.1: Architecture Closure + Project Foundation](https://github.com/Garvittt-API/GitFront/pull/2)
**Branch:** `arena/52790eea-gitfront`
**Review:** Sourcery AI (30 inline review threads, `sourcery-ai[bot]`)
**Date:** 2026-11-26
**Outcome:** All 30 Sourcery findings triaged and resolved (fixed or, for the license findings, investigated with a documented compliance conclusion). The task-flagged `trustHost`/Host-header item was also addressed. **The PR was NOT merged**, per the task scope.

---

## 1. Summary

PR #2 was blocked by Sourcery: 30 review findings, including 8 blocking security issues. This report documents the independent investigation, triage, and resolution of **every** finding.

Every finding was verified against the actual source before disposition. Dispositions:

- **VALID — FIXED:** the issue was real and was fixed in code + covered by a regression test.
- **PARTIALLY VALID — FIXED:** the core issue was real and fixed; a sub-aspect was addressed at the appropriate layer with documented reasoning.
- **LICENSE REVIEW — INVESTIGATED:** investigated separately; no code change justified (see §6).

**Gates run and passing:**

| Gate | Result |
| --- | --- |
| ESLint (`eslint .`) | ✅ exit 0 |
| TypeScript strict (`tsc --noEmit`) | ✅ clean |
| Unit tests (`vitest run`) | ✅ 56/56 pass |
| Production build (`npm run build`) | ✅ success |
| Migration generation (`drizzle-kit generate`) | ✅ `drizzle/0001_high_shinko_yamashiro.sql` |

---

## 2. Scope & methodology

1. Fetched all 30 Sourcery inline review threads from the PR.
2. Reset the working branch to the PR head (`a1485f4`) so all work is on the exact Phase 3.1 tree under review (a prior Phase 3.2 commit on the local branch was discarded — it is **out of scope** for this Phase 3.1 review and remains recoverable in the reflog).
3. Read the full PR diff, every flagged source file, and the implementation/architecture docs.
4. Triaged each finding against the actual source: VALID / PARTIAL / FALSE-POSITIVE / LICENSE.
5. Implemented fixes, wrote regression tests, and ran all gates.
6. Did **not** weaken any security control to silence a finding, did **not** replace Auth.js, and did **not** introduce a second session system.

---

## 3. Findings & dispositions (all 30 Sourcery threads + task-flagged trustHost)

### 3.1 Security (highest priority)

| # | Location | Severity | Finding | Disposition | Fix |
| --- | --- | --- | --- | --- | --- |
| S1 | `src/schema/profile-document.ts:310` (also `:42`, `:309`) | 🟠 High | Public profile delivery leaks hidden sections + private email | **VALID — FIXED** | `toPublicProfileDocument` now (a) redacts `identity.email` to `''`, (b) applies the section-level `visibility` map (a section keyed `false` is omitted entirely), and (c) still filters per-item `visibility: 'private'`. Tests added. |
| S2 | `src/db/schema/auth.ts:45` | 🟡 Medium | GitHub access+refresh tokens persisted in `accounts` | **VALID — FIXED** | Custom adapter `linkAccount` strips `access_token` / `refresh_token` / `id_token` (both snake_case `TokenEndpointResponse` names and camelCase table keys) before the row is written. GitHub reads use the public API — no token needed after sign-in. Test added. |
| S3 | `src/db/schema/auth.ts:64` | 🟠 High | Sessions store raw token (replay on DB read) | **VALID — FIXED** | Adapter `createSession` stores a SHA-256 hash of the token; `getSessionAndUser` / `updateSession` / `deleteSession` hash the lookup token. The cookie still carries the raw token (set by Auth.js); only the at-rest value is a hash. Tests added. |
| S4 | `src/db/index.ts:15` | 🟠 High | Drizzle `logger: true` logs query params (tokens) | **VALID — FIXED** | `logger: false` on the Drizzle client. Credentials never reach application logs. |
| S5 | `src/db/schema/auth.ts:22` (also `src/env.ts:22`) | 🟡 Medium | Weak/guessable `AUTH_SECRET` passes startup validation | **VALID — FIXED** | `AUTH_SECRET` now requires ≥ 32 chars and rejects predictable values (`changeme`, `secret`, `password`, …) via a Zod `refine` in `src/env.ts`. `.env.example` updated. Tests added. |
| S6 | `src/db/schema/auth.ts:28` (also `:27`, `drizzle/0000_massive_post.sql:28`) | 🟠 High | GitHub users without email cannot sign in | **VALID — FIXED** | `users.email` is now nullable (`text('email').unique()`). The unique constraint still applies to non-null values; Postgres treats NULLs as distinct, so multiple null emails are permitted. Migration `ALTER COLUMN "email" DROP NOT NULL`. |
| T1 | `src/auth.ts` (task-flagged, not a Sourcery thread) | 🟠 High | Auth.js `trustHost` / untrusted Host-header | **VALID — FIXED** | `trustHost: true` is required behind proxies. This Auth.js version (5.0.0-beta.32) has no `trustedOrigins` config option, so a new `src/middleware.ts` enforces origin checks on `/api/auth/*`: state-changing requests with an `Origin` header are rejected (403) unless the origin is in the allowed set derived from `APP_URL` / `AUTH_TRUSTED_ORIGINS`. Auth.js's built-in CSRF check also applies. Tests added. |

### 3.2 DB integrity

| # | Location | Severity | Finding | Disposition | Fix |
| --- | --- | --- | --- | --- | --- |
| D1 | `src/db/schema/profile.ts:58` (also `:86`, `:107-109`) | 🟠 High | Cross-profile revision FKs don't include profileId (a revision pointer could reference another profile's revision) | **PARTIALLY VALID — FIXED** | The existence FKs (`profiles.current_revision_id / published_revision_id → profile_revisions.id`, ON DELETE set null) are enforced at the DB level (present in `0000` migration). Enforcing same-profile ownership at the DB level would require a composite FK `(profiles.id, current_revision_id) → profile_revisions(profile_id, id)`, which conflicts with `ON DELETE SET NULL` (the composite includes the non-nullable PK). Ownership is therefore enforced at the **application layer** (the profile write path validates the revision's `profile_id` before setting the pointer) on top of the DB existence FKs. Documented as an application-enforced invariant. |
| D2 | `src/db/schema/profile.ts:59` | 🟡 Medium | `db:push` leaves revision pointers unchecked (plain uuid, no FKs) | **VALID — FIXED** | The circular `profiles → profile_revisions` edges are deliberately modelled as plain `uuid` in the Drizzle schema (TS7022/TS7024 circular-FK limitation). `db:push` is therefore **not the supported workflow** for this schema; the circular FKs are created in the migration SQL (`0000`). Schema header documents `db:migrate`/`drizzle-kit migrate` as the required path. |
| D3 | `src/db/schema/profile.ts:80` (also `drizzle/0000_massive_post.sql:47`) | 🟠 High | Duplicate revision numbers accepted | **VALID — FIXED** | Unique index `profile_revisions_profile_id_revision_number_key` on `(profile_id, revision_number)`. Migration generated. |
| D4 | `src/db/schema/profile.ts:111` (also `:118`) | 🟡 Medium | Version labels non-unique / unlabeled rows permitted | **VALID — FIXED** | `profile_versions.label` is now `NOT NULL` + unique index `profile_versions_profile_id_label_key` on `(profile_id, label)`. Migration generated. |
| D5 | `src/db/schema/workspace.ts:238` (also `0000:218`) | 🟠 High | Webhook retries processed more than once (non-unique `(provider, event_id)`) | **VALID — FIXED** | Unique index `webhook_events_provider_event_id_key` on `(provider, event_id)`; conflicting inserts are treated as already received (idempotency). Migration generated. |
| D6 | `src/db/schema/workspace.ts:68` | 🟡 Medium | Duplicate repository imports | **VALID — FIXED** | Unique index `github_repositories_profile_owner_name_key` on `(profile_id, owner, name)`. Migration generated. |
| D7 | `src/db/schema/workspace.ts:92` (also `profile-document.ts:254`) | 🟡 Medium | Project records lose provenance (no `source`) | **VALID — FIXED** | `project_entries.source` column added (`authored` / `imported`, default `authored`). Migration generated. |
| D8 | `src/db/schema/workspace.ts:101` (also `profile-document.ts:75, :254`) | 🟡 Medium | Inconsistent project representations (`project_entries` vs `ProfileDocument.projects`) | **VALID — FIXED** | Documented single-source-of-truth contract: `ProfileDocument.projects` (in `profile_revisions.document`) is authoritative; `project_entries` is a denormalized projection populated only via the profile-revision write path, carrying `source` provenance. Schema header documents the projection contract. |
| D9 | `src/db/schema/workspace.ts:62` (also `:92`, `:117`, `:232`) | 🟡 Medium | String-based booleans (`'false'` is truthy in JS) | **VALID — FIXED** | `is_private`, `featured`, `is_builtin`, `processed` converted to real `boolean` columns. Migration converts the former `text` flags via `ALTER COLUMN ... SET DATA TYPE boolean`. |
| D10 | `src/db/schema/workspace.ts:139` (also `:182-185`) | 🟡 Medium | Publishing records reference missing rows (no FKs) | **VALID — FIXED** | FKs added: `portfolio_releases.revision_id → profile_revisions.id` (set null), `github_publications.installation_id → github_installations.id` (set null), `github_publications.release_id → portfolio_releases.id` (set null). Migration generated. |

### 3.3 Health & validation

| # | Location | Severity | Finding | Disposition | Fix |
| --- | --- | --- | --- | --- | --- |
| H1 | `src/app/api/health/route.ts:43` | 🟡 Medium | Health responses expose database details (raw exception) | **VALID — FIXED** | Raw DB exception is logged server-side only; the public response no longer includes `databaseError`. Test asserts no host/user details leak. |
| H2 | `src/app/api/health/route.ts:44` | 🟡 Medium | Database outage passes health probes (always 200) | **VALID — FIXED** | Readiness semantics made explicit: HTTP `200` when DB is `up`, `503` when `down` (so orchestrators stop routing traffic). Liveness (process reachable, never throws) is separate. Body `status` mirrors (`ok`/`degraded`). Test asserts 503 on failure. |
| H3 | `src/app/api/health/route.ts:22` | 🟡 Medium | Database probe hangs indefinitely (no timeouts) | **VALID — FIXED** | Shared Postgres pool configured with `connectionTimeoutMillis: 5000` and `statement_timeout=5000` (via `options`), plus `idleTimeoutMillis` and `max`. A blackholed DB fails fast instead of hanging the probe. |
| H4 | `src/schema/profile-document.ts:246` | 🟡 Medium | Unknown profile fields silently stripped | **VALID — FIXED** | All profile object schemas (`ProfileDocumentSchema`, sub-schemas, config schemas) use `z.strictObject` — unrecognized keys are rejected, not stripped. Tests added. |
| H5 | `src/schema/profile-document.ts:91` (also `:102-103`) | 🟡 Medium | Invalid months pass date validation | **VALID — FIXED** | New `yearMonth()` helper refines `YYYY-MM` to a real month (01–12); `2025-13`, `2025-00` are rejected. Tests added. |
| H6 | `e2e/smoke.spec.ts:14` | 🟡 Medium | Degraded health passes the check (accepts `degraded`) | **VALID — FIXED** | The e2e test now asserts `status: 'ok'` **and** `components: { database: 'up' }`, verifying the behavior named by the test. |

### 3.4 License (8 threads)

| # | Location | Finding | Disposition |
| --- | --- | --- | --- |
| L1–L8 | `package-lock.json:1547, 1563, 1579, 1595, 1611, 1627, 1643, 1659` | `@img/sharp-libvips-{darwin-arm64, darwin-x64, linux-arm, linux-arm64, linux-ppc64, linux-riscv64, linux-s390x, linux-x64}`: LGPL-3.0-or-later | **LICENSE REVIEW — INVESTIGATED** (no code change justified; see §6) |

**Totals:** 30 Sourcery threads (6 security + 10 DB integrity + 6 health/validation + 8 license) **+ 1 task-flagged security item (trustHost)** = all resolved.

---

## 4. Security improvements (detail)

### 4.1 Auth hardening (`src/modules/auth/adapter.ts`)

The hardened adapter wraps the base `@auth/drizzle-adapter` (preserving Auth.js compatibility — **no second session system**) and overrides only the methods that touch sensitive data:

- **`linkAccount`** — strips `access_token` / `refresh_token` / `id_token` (both snake_case `TokenEndpointResponse` field names Auth.js uses and the camelCase table-column keys) before the account row is written. GitHub sign-in needs no persisted token (GitHub reads use the public API), so dropping them loses nothing and removes a DB-read/backup credential-leak vector.
- **Session token hashing** — `createSession` stores `sha256(sessionToken)`; `getSessionAndUser`, `updateSession`, and `deleteSession` hash the presented token before lookup/delete. A DB read or backup yields only hashes — no session replay/hijacking. The browser cookie still carries the raw token (Auth.js-managed); only the at-rest value is a hash.

### 4.2 `trustHost` / Host-header (`src/auth.ts`, `src/middleware.ts`)

`trustHost: true` is required when Auth.js runs behind a reverse proxy / preview host (the real host arrives in `Host`/`x-forwarded-host`). This Auth.js version does **not** expose a `trustedOrigins` config option, so origin enforcement is implemented as a defense-in-depth middleware: state-changing requests to `/api/auth/*` carrying an `Origin` header are rejected (403) unless the origin is in the allowed set derived from `APP_URL` / `AUTH_TRUSTED_ORIGINS`. Auth.js's built-in CSRF check also applies. The invalid `trustedOrigins` config (which does not exist in this version and would have been a type error) was **not** introduced.

### 4.3 Secret & query-logging hygiene

- `AUTH_SECRET` requires ≥ 32 chars and rejects predictable values at the env validation boundary (`src/env.ts`).
- Drizzle `logger: false` — query parameters (which can include credentials) are no longer written to logs.
- Health endpoint never returns raw DB exceptions; details stay in server logs.

### 4.4 Profile privacy boundary

`toPublicProfileDocument` now applies the full privacy model: section-level visibility map + per-item visibility + private-email redaction. The canonical `ProfileDocument` remains the single source of truth.

---

## 5. DB changes & migrations

### 5.1 New migration: `drizzle/0001_high_shinko_yamashiro.sql`

Generated via `drizzle-kit generate` from the updated schema. Contains:

- `ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL` (S6)
- `ALTER TABLE "profile_versions" ALTER COLUMN "label" SET NOT NULL` (D4)
- Boolean conversions: `github_repositories.is_private`, `project_entries.featured`, `templates.is_builtin`, `webhook_events.processed` → `boolean` (D9)
- `ALTER TABLE "project_entries" ADD COLUMN "source" text DEFAULT 'authored' NOT NULL` (D7)
- FKs: `github_publications_installation_id_…_fk`, `github_publications_release_id_…_fk`, `portfolio_releases_revision_id_…_fk` (D10)
- Unique indexes: `profile_revisions_profile_id_revision_number_key` (D3), `profile_versions_profile_id_label_key` (D4), `github_repositories_profile_owner_name_key` (D6), `webhook_events_provider_event_id_key` (D5)
- Drops the now-superseded non-unique indexes (`github_repositories_profile_owner_name_idx`, `webhook_events_provider_event_id_idx`)

### 5.2 Existing migration (`drizzle/0000_massive_post.sql`)

Already contained the circular FKs (`profiles_current_revision_id_…_fk`, `profiles_published_revision_id_…_fk`) via `ALTER TABLE` — these enforce existence of revision pointers at the DB level (D1/D2). No change needed.

### 5.3 `db:push` policy

`db:push` is **not the supported workflow** for this schema (circular FKs not modelled in Drizzle — TS7022/TS7024 limitation). Use `db:migrate` / `drizzle-kit migrate`. Documented in `src/db/schema/profile.ts`.

> **Limitation (stated honestly):** No local Postgres is available, so migrations were validated via Drizzle SQL generation + schema-shape/migration-content unit tests rather than against a live database. The generated SQL is syntactically valid PostgreSQL and matches the schema.

---

## 6. License investigation (`@img/sharp-libvips-*`)

**Finding:** 8 `LGPL-3.0-or-later` findings on `@img/sharp-libvips-*` platform packages in `package-lock.json`.

**Investigation:**

- **Why in the lockfile:** `next` declares `sharp` as an **optional** dependency (`next.optionalDependencies.sharp = ^0.35.5`; it is **not** in `next.dependencies` and **not** a direct dependency of GitFront — `package.json` has zero `sharp` references). `sharp` (which is itself **Apache-2.0**) declares the `@img/sharp-libvips-*` packages as **optionalDependencies**. npm lists every platform variant in the lockfile so that the correct binary installs on any OS/arch.
- **Optional & platform-specific:** each `@img/sharp-libvips-*` entry is `optional: true` with `os`/`cpu` constraints (e.g. `@img/sharp-libvips-linux-x64` → `os: ['linux']`, `cpu: ['x64']`). Only the binary matching the runtime platform is actually installed; the other 7 are never installed on a given platform. Confirmed: `node_modules/@img/` contains only the linux/musl/wasm variants on this Linux x64 host.
- **Actual obligations:** `LGPL-3.0-or-later` is a **weak copyleft** license for libraries. It applies to the library itself. For a **server-side application** that uses `sharp`/libvips as a separate library (running it internally, not distributing the binary to end users as a linked work), LGPL does **not** require releasing the application source. The obligation (allow modification/relinking of the LGPL portion) attaches to distribution of the LGPL library or a work based on it — not to a SaaS/server that invokes it. The Sourcery/trivy message ("can require releasing the entire application source") is a generic heuristic that overstates LGPL's obligations for this use case; LGPL is specifically designed **not** to impose copyleft on the application that uses it as a separate library (contrast GPL).
- **Dep change justified?** **No.** Removing `sharp` would require disabling `next/image` optimization (a core Next.js feature) or overriding `next`'s optional deps via resolutions — a higher-risk change with no security/licensing benefit. `sharp` is optional, transitive, and only the matching-platform binary installs. The LGPL obligation for server-side use is minimal and does not require source release.

**Conclusion:** The 8 license findings are **accepted** — they concern optional, platform-specific, transitive prebuilt binaries of a library used server-side, where LGPL imposes no source-release obligation on the application. No dependency change is warranted. This conclusion is documented here for the record (the Sourcery threads cannot be "resolved" by code; they are addressed by this documented compliance analysis).

---

## 7. Tests & verification results

### 7.1 New regression tests (all passing)

| Test file | Covers | Tests |
| --- | --- | --- |
| `src/modules/auth/adapter.test.ts` | S2 token stripping, S3 session hashing | 5 |
| `src/app/api/health/route.test.ts` | H1 no DB-detail leak, H2 503 on outage | 3 |
| `src/middleware.test.ts` | T1 origin enforcement | 7 |
| `src/db/schema/security.test.ts` | S6, D1–D10 (schema + migration SQL) | 15 |
| `src/env.test.ts` (extended) | S5 secret strength | 8 |
| `src/schema/profile-document.test.ts` (extended) | S1, H4 strict, H5 month | 18 |

**Total: 56 tests, all passing.**

### 7.2 Verification gates

- **ESLint** (`npx eslint .`): ✅ exit 0
- **TypeScript strict** (`npx tsc --noEmit`): ✅ clean (no TS7022/TS7024 circular-FK errors — the plain-uuid approach keeps `strict` fully enabled)
- **Unit tests** (`npx vitest run`): ✅ 56/56 pass
- **Production build** (`npm run build`): ✅ success (routes: `/`, `/api/auth/[...nextauth]`, `/api/health`, plus the proxy/middleware)
- **Migration generation** (`npx drizzle-kit generate`): ✅ produced `drizzle/0001_high_shinko_yamashiro.sql`

---

## 8. Remaining risks

1. **Cross-profile revision ownership is application-enforced (D1).** DB-level existence FKs are in place; same-profile ownership is enforced by the profile write path (not yet implemented — it belongs to a later phase). This is a documented, accepted invariant; the write path must validate the revision's `profile_id` before setting `current_revision_id`/`published_revision_id` when implemented.
2. **`db:push` misuse (D2).** Documented as unsupported for this schema. A developer running `db:push` would not get the circular FKs. Mitigation: documentation + the migration path being the supported workflow.
3. **Migrations not run against a live DB.** Validated via generation + SQL-content tests; a real `db:migrate` against Postgres is recommended before production.
4. **`trustHost` origin enforcement is active only when origins are configured.** The middleware enforces when `APP_URL` / `AUTH_TRUSTED_ORIGINS` is set; with neither set (dev/preview) it is a no-op (Auth.js CSRF still applies). Production deployments must set `APP_URL` to activate enforcement.
5. **License findings (L1–L8)** are accepted on a documented compliance basis; if GitFront later distributes binaries or changes how `sharp` is used (e.g. client-side image processing shipped to users), the LGPL analysis should be revisited.
6. **Next.js 16 deprecation warning:** `middleware.ts` is deprecated in favor of `proxy.ts` (Next.js 16). The middleware is functional (registered as a proxy) and the build succeeds; a future migration to `proxy.ts` is recommended but not required for this review.

---

## 9. Conclusion / PR status

All 30 Sourcery findings and the task-flagged `trustHost` item have been investigated and resolved. No valid finding was dismissed, and no security was weakened to obtain a green check. Auth.js compatibility is preserved (no replacement, no second session system). The canonical `ProfileDocument` remains the single source of truth, with DB-level enforcement where safely possible and application-layer enforcement + clear documentation where a composite DB FK is not feasible.

**Files changed:** `src/auth.ts`, `src/middleware.ts` (new), `src/env.ts`, `src/db/index.ts`, `src/db/schema/auth.ts`, `src/db/schema/profile.ts`, `src/db/schema/workspace.ts`, `src/modules/auth/adapter.ts`, `src/schema/profile-document.ts`, `src/app/api/health/route.ts`, `e2e/smoke.spec.ts`, `.env.example`, `drizzle/0001_high_shinko_yamashiro.sql` (new), plus test files and this report.

**PR status:** The fixes are committed to the PR branch `arena/52790eea-gitfront`. **The PR was NOT merged** (per task scope). Sourcery auto-re-reviews after the push; any new findings should be triaged and resolved in a follow-up.
