# GitFront — User Journeys

**Status:** Phase 3.1. Describes the intended developer journeys. **Phase 3.1 implements
only the foundation** (sign-in is configured; the full UX flows are later phases).
**Companion docs:** `docs/PRD.md`, `docs/PRODUCT_VISION.md`, `docs/MVP_SCOPE.md`.

> Current status markers: **[FOUNDATION]** = wired in Phase 3.1 (config/schema only, no
> full UX yet); **[MVP]** = intended in the MVP, implemented in later phases.

## Journey 1 — Sign in and reach the workspace

**Actor:** A developer visiting GitFront.

1. The developer opens GitFront and chooses **Sign in with GitHub**. `[FOUNDATION: Auth.js + GitHub provider wired; full UX later]`
2. GitFront redirects to GitHub; the developer authorizes **sign-in only** (no repo write).
3. GitHub redirects back; GitFront establishes a **database session**. `[FOUNDATION: Drizzle adapter + session tables present]`
4. The developer lands in their workspace. `[MVP]`

**Key principle:** Signing in with GitHub is **not** permission to modify any repository.
Repository publishing (later) is a separate, explicit GitHub App authorization.

## Journey 2 — Build the one canonical profile

**Actor:** A signed-in developer.

1. The developer opens the **canonical profile**. `[FOUNDATION: `ProfileDocument` schema v1 exists and is validated]`
2. They complete identity/display (name, handle, headline), bio, skills, social links,
   selected projects, and education/experience. `[MVP]`
3. GitFront saves this as a **profile revision** (append-only, versioned). `[MVP]`
4. The developer can mark the profile public or keep it as a draft. `[MVP]`

**Key principle:** This is the **only** place shared identity data lives. Both studios
read from it.

## Journey 3 — Set up README Studio

**Actor:** A signed-in developer with a canonical profile.

1. The developer opens **README Studio** and chooses a target repository/README. `[MVP]`
2. They pick a template and tune README-specific options (section order, inclusion,
   Markdown style). `[MVP]` These options are stored **independently** from the canonical profile.
3. GitFront renders the canonical profile → Markdown. `[MVP]`
4. The developer **preview**s the rendered README and, when satisfied, **publishes**. `[MVP]`
5. The published README is a **versioned, immutable** artifact distinct from the draft. `[MVP]`

**Deferred:** Auto-publishing to a repository via a GitHub App PR happens only after the
core README workflow works.

## Journey 4 — Set up Portfolio Studio

**Actor:** A signed-in developer with a canonical profile.

1. The developer opens **Portfolio Studio** and chooses a layout/theme. `[MVP]`
2. They tune portfolio-specific options (sections to display, layout, theme). `[MVP]`
   Stored independently from the canonical profile.
3. GitFront renders the canonical profile → a web portfolio (runtime routes). `[MVP]`
4. The developer **publishes** a portfolio release. `[MVP]` It is versioned, immutable,
   and distinguishable from the draft.
5. The portfolio is viewable at a public URL according to visibility settings. `[MVP]`

## Journey 5 — Import from GitHub (starting point, not overwrite)

**Actor:** A developer who wants a head start.

1. The developer chooses to **import** GitHub-derived data (profile fields, repos,
   activity). `[MVP]`
2. GitFront stores imported data **separately** from authored content and marks it as
   **imported**. `[MVP]`
3. Imported data **never silently overwrites** user-authored content; the developer must
   explicitly accept imports, and any conflict is surfaced. `[MVP]`

**Key principle:** GitHub is the source for identity/import, not the authority over
user-curated content.

## Journey 6 — Keep both studios consistent

**Actor:** A developer who edits shared data.

1. The developer edits a **shared** field (e.g., headline, a skill, a project) in the
   canonical profile. `[MVP]`
2. Both README Studio and Portfolio Studio reflect the change in their **shared** output. `[MVP]`
3. Each studio's **customization** (template, layout, theme) is unaffected. `[MVP]`

**Key principle:** Shared data changes propagate; customization changes do not.

## Journey 7 — Publish and version

**Actor:** A developer finalizing output.

1. The developer reviews the draft output in a studio. `[MVP]`
2. They **publish**, producing an immutable versioned artifact (README version /
   portfolio release). `[MVP]`
3. The published version is **distinguishable** from the working draft; drafts can be
   edited without affecting the published version until the next publish. `[MVP]`

## Journey 8 — A visitor views a developer's presence

**Actor:** A recruiter/collaborator (not signed in).

1. The visitor opens a developer's public portfolio URL. `[MVP]`
2. The visitor sees the portfolio rendered from the published release. `[MVP]`
3. The visitor may also view the developer's published README on GitHub. `[MVP]`

**Key principle:** Public output is a published, immutable artifact; visitors never see
drafts or tokens.

## Non-goals for these journeys (MVP)

- Multi-owner collaborative editing.
- Billing/subscription flows.
- Email/password sign-in.
- AI-assisted editing.
