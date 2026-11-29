# GitFront — Product Vision

**Audience:** Developers and developer-facing recruiters/collaborators.
**Status:** Product vision (Phase 3.1). Stable.
**Companion docs:** `docs/PRD.md`, `docs/MVP_SCOPE.md`, `docs/USER_JOURNEYS.md`, `docs/PRODUCT_DECISIONS.md`.

## 1. What is GitFront

GitFront is a **developer identity platform**. A developer maintains **one canonical,
structured developer profile** and renders it into two equally first-class public
presences:

- **README Studio** — a generated, maintained `README.md` for a repository (GitHub
  profile README or a project README).
- **Portfolio Studio** — a hosted, customizable web portfolio.

Both studios are first-class: neither is a "feature" of the other. They share one
source of truth (the canonical profile) and independently support presentation and
customization.

## 2. The core idea: one profile, two renderers

The fundamental product principle is **separation of shared data from output-specific
customization**:

- **Shared** (the canonical `ProfileDocument`): identity, bio/headline, skills, social
  links, selected projects, education/experience, visibility settings, schema version.
- **Output-specific** (stored independently, never merged into the canonical record):
  - README-specific: template selection, section ordering/inclusion, Markdown style.
  - Portfolio-specific: page layout, theme, sections to display, custom domain.

Because the shared data lives once, the two studios stay **consistent by construction**.
Because customization is stored per-studio, a developer can tune each output without
contaminating the canonical profile or the other studio.

## 3. Who it is for

| Persona | Need GitFront serves |
| --- | --- |
| Individual developer | Maintain a strong, accurate developer identity without hand-editing READMEs and a separate portfolio site. |
| Open-source maintainer | Keep a repository README up to date and professional with minimal maintenance. |
| Job-seeking developer | Present a curated portfolio that reflects the same identity as their public README. |
| Recruiter / collaborator | Read a consistent, well-structured view of a developer across README and web. |

## 4. Why it exists (the problem)

Developers maintain their identity across disconnected surfaces today:

- A GitHub profile README, a project README, and a personal portfolio are usually
  maintained **separately**, so they drift and go out of date.
- Structured identity data (skills, projects, experience) is often duplicated in
  resumes, portfolio sites, and READMEs, with no single source of truth.
- GitHub profile READMEs are static and template-driven; updating them is friction.

GitFront's answer is **one structured profile** rendered to multiple surfaces, with
GitHub providing both **identity/import data** and (later) **distribution**.

## 5. Guiding principles

1. **One canonical profile.** No duplicate data models; no second source of truth.
2. **Two first-class studios.** README and Portfolio have equal standing and independent customization.
3. **User-curated beats imported.** GitHub-imported information is a starting point; it
   must never silently overwrite user-authored content.
4. **Publish is a deliberate act.** A published version is an immutable, distinguishable
   artifact separate from the working draft.
5. **Least privilege.** GitHub sign-in is separate from repository-publishing
   permissions; tokens never reach the browser.
6. **Simple and affordable.** A modular monolith; no premature infrastructure.

## 6. What success looks like

- A developer signs in, fills in **one** profile, and gets a correct README and a
  correct portfolio from the same data.
- Editing the canonical profile updates both studios' *shared* data while leaving each
  studio's *customization* intact.
- A developer can publish a README version and a portfolio release as distinct,
  versioned, immutable artifacts.
- Imported GitHub data is visibly separate from authored content and never overwrites it.

## 7. What GitFront is not (out of vision)

- Not a general CMS or a social network.
- Not a replacement for GitHub, GitLab, or a code host.
- Not a resume builder, a hosted e-commerce store, or an analytics platform in the MVP.
- Not a multi-tenant publishing platform for arbitrary content beyond developer identity.

## 8. Deferred / excluded (recorded decisions)

See `docs/PRODUCT_DECISIONS.md`. Summary:

- **Deferred until core profile + README workflows work:** GitHub App repository
  publishing (PR-based README publishing).
- **Excluded from MVP:** Billing, subscriptions, usage metering.
- **Excluded unless measured need appears:** Redis/caching layer.
- **Deferred (operational):** hosting provider, database provider, object storage.

These are deliberate scope boundaries, not product rejections.
