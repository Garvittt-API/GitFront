# GitFront — Product Requirements Document (PRD)

**Status:** Phase 3.1 (foundation scope). Requirements below describe the product's
intended capabilities; **Phase 3.1 implements only the foundation + canonical profile
schema + design foundation + test infra**, per `docs/MVP_SCOPE.md`.
**Companion docs:** `docs/PRODUCT_VISION.md`, `docs/MVP_SCOPE.md`, `docs/USER_JOURNEYS.md`, `docs/PRODUCT_DECISIONS.md`.

## 1. Product overview

GitFront lets a developer maintain **one canonical, structured developer profile** and
render it into two first-class public presences: **README Studio** (a generated
`README.md`) and **Portfolio Studio** (a hosted web portfolio). GitHub provides sign-in
and (later) import data and publishing distribution.

## 2. Core concepts

| Concept | Definition |
| --- | --- |
| **Canonical profile** | The single structured `ProfileDocument` — the only source of truth for shared identity data. |
| **Profile revision** | An append-only, versioned snapshot of the canonical profile. |
| **README Studio** | Renders the canonical profile (plus README customization) into Markdown/README output. |
| **Portfolio Studio** | Renders the canonical profile (plus portfolio customization) into a web portfolio. |
| **Published version** | An immutable, versioned, distinguishable artifact for README or portfolio output. |
| **Draft** | The current working state; distinct from any published version. |
| **Imported data** | GitHub-derived facts stored separately; never silently overwrites user-authored content. |

## 3. Functional requirements

### 3.1 Account & authentication (foundation prepared; full UX later)

- **FR-AUTH-1** Developers sign in with **GitHub OAuth** via Auth.js.
- **FR-AUTH-2** Sign-in uses a **database session** strategy with the Drizzle adapter.
- **FR-AUTH-3** **GitHub sign-in is separate from GitHub App repository-publishing
  permissions.** Signing in does not grant repository modification rights.
- **FR-AUTH-4** No access tokens or secrets are exposed to the browser.
- **FR-AUTH-5** There is **one** session/auth system (Auth.js) — no second conflicting
  custom session system.

### 3.2 Canonical profile (implemented in Phase 3.1 as a schema + validation)

- **FR-PROF-1** A single canonical `ProfileDocument` holds: identity/display,
  bio/headline, skills, social links, selected projects, education/experience,
  visibility, and a **schema version**.
- **FR-PROF-2** The schema is **strictly validated** with Zod at all boundaries.
- **FR-PROF-3** There are **no duplicate data models** for the same fact.
- **FR-PROF-4** Imported GitHub information is **distinguishable** from user-curated
  content and never silently overwrites it.
- **FR-PROF-5** The profile is **versioned**; revisions are append-only and immutable.

### 3.3 README Studio (rendering implemented in later phases; foundation only now)

- **FR-README-1** Render the canonical profile to Markdown using a template.
- **FR-README-2** README-specific customization (template, section order, style) is
  stored **independently** from the canonical profile.
- **FR-README-3** Publishing produces an immutable, versioned README artifact.
- **FR-README-4** (Deferred) Publish to a repository via a GitHub App PR — only after
  core profile + README workflows work.

### 3.4 Portfolio Studio (runtime routes in MVP; builder later)

- **FR-PORT-1** Render the canonical profile to a web portfolio with portfolio-specific
  customization stored independently.
- **FR-PORT-2** Portfolio output is a published, versioned release distinct from the draft.
- **FR-PORT-3** Portfolio is served from runtime routes.

### 3.5 Visibility & sharing

- **FR-VIS-1** Developers control visibility of their profile/portfolio (e.g., public
  vs. private/draft) via the canonical profile's visibility settings.

## 4. Non-functional requirements

- **NFR-1 Security:** validate env + data at boundaries; never commit secrets; never
  render unsafe HTML; least-privilege GitHub permissions.
- **NFR-2 Quality:** strict TypeScript; passing lint/typecheck/unit tests; no hidden
  failing tests or weakened strictness.
- **NFR-3 Accessibility:** focus/keyboard accessible; readable contrast; dark + light themes.
- **NFR-4 Simplicity:** modular monolith; no premature microservices; no duplicate logic.
- **NFR-5 Observability:** structured logging; a health-check endpoint.
- **NFR-6 Data integrity:** correct DDL ordering, FKs, uniqueness, indexes, deletion
  behavior, and revision concurrency handling.

## 5. Data model (summary)

The canonical profile is represented by the versioned `ProfileDocument` (see
`docs/architecture/PROFILE_DOCUMENT_SPEC.md` and the implementation schema). Persistent
state uses 15 tables across three groups:

1. **Auth** (Auth.js-compatible): `users`, `accounts`, `sessions`, `verification_tokens`.
2. **Profile**: `profiles`, `profile_revisions`, `profile_versions`.
3. **Workspace/integration**: `github_snapshots`, `github_repositories`,
   `project_entries`, `templates`, `portfolio_releases`, `github_installations`,
   `github_publications`, `background_operations`, `webhook_events`.

Full schema: `docs/architecture/DATABASE_SCHEMA.md`.

## 6. Out of scope (for this phase and MVP)

See `docs/MVP_SCOPE.md`. Explicitly **not** implemented in Phase 3.1: complete auth UX,
GitHub import, README editor/templates, Portfolio builder/publishing, GitHub PR
publishing, AI features, and Billing.

## 7. Success metrics (product-level, to be instrumented in later phases)

- Time-to-first-profile (sign in → complete canonical profile).
- Number of studios configured per developer.
- Publish count and publish success rate.
- Draft vs. published divergence (drift between canonical and published).
