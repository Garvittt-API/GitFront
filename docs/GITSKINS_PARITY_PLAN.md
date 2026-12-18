# GitFront × GitSkins — Parity Plan

**Status:** Approved; implementation in progress. Owner decisions are recorded in §5.
**Current slice:** README-first core plus authenticated revisioned drafts, publish/unpublish links, public portfolio/README routes, durable community submissions/likes/moderation, reviewed marketplace listings, Stripe Connect checkout/webhooks, and server-enforced README export entitlements. Full product delivery is still in progress.
**Date:** 2026-12-18

## 1. Repo analysis (current state)

The repository is at **Phase 3.1 (foundation)**. The foundation is solid and should
be **kept, not rewritten**:

| Area | State | Verdict |
| --- | --- | --- |
| `ProfileDocument` Zod schema (`src/schema/profile-document.ts`) | Complete, strict, tested | ✅ Keep — single source of truth |
| DB schema (16 tables, Drizzle + migrations) | Existing profile revisions and versions used by authenticated API; no DB available in sandbox | 🟡 Core draft persistence implemented; requires PostgreSQL + migrations |
| Auth.js v5 + GitHub OAuth | Existing provider with sign-in UX and dashboard gate | 🟡 Preview stays public; OAuth credentials and database required in production |
| Landing page (`src/app/page.tsx`) | Rebuilt with Gitskins-inspired hero, pricing, FAQ, and studios | ✅ Implemented |
| GitHub import | Public API client + cached `GET /api/github/[username]` | ✅ Implemented; outbound GitHub API was unreachable in this sandbox |
| README renderer + templates | 20 deterministic Markdown templates + tests | ✅ Implemented; copy/download work |
| Portfolio renderer + templates | 7 responsive template systems + `/p/[handle]` route | ✅ Implemented; public route fetches GitHub at request time |
| Dashboard / builder UI | README Studio, Portfolio Studio, sign-in UX, dashboard | 🟡 Save/load drafts, revision history, and current status are wired to the profile API |
| Publish (PR / live link) / export | README copy/download, `/r/[handle]` Markdown, published portfolio link; GitHub PR publishing | 🟡 GitFront-hosted publish and server-entitled exports implemented; GitHub PR publishing remains |
| Billing / marketplace / AI agent | Stripe Checkout, webhook entitlements, Connect seller onboarding/commission/purchases, durable submissions/likes/moderation, Pro-gated AI | 🟡 Needs live Stripe/LLM setup and end-to-end verification; listings currently sell curated built-in renderer configurations |

**Root cause of "messed up":** 30 documentation files describing a product that
was never built. The fix is not more docs — it is building the core loop in the
right order, reusing the foundation.

## 2. GitSkins product anatomy (researched 2026-12-18)

- **Hero:** "Your GitHub, beautifully told." Username input, no sign-in to preview.
- **How it works (4 steps):** ① Type username → reads public profile (repos,
  languages, stars, activity) ② Pick template (renders with real numbers, best
  fit first) ③ Get all three (README with live stats, portfolio site, portrait)
  ④ Publish in one click (PR on profile repo, or one live link).
- **README builder:** username input + sample profile stats at top; template
  gallery (93 templates, Free/Pro badges, saves count, category filters).
- **Portfolio library:** 24 systems, Free/Pro badges, original-author credit.
- **Community + marketplace:** share your README as a template (credited);
  buy/sell portfolio templates.
- **Pricing:** Free $0 (preview all, monthly export allowance) · Pro $4.99 first
  month, then $12/mo · Pro Annual $49/yr · One-time $1.99 per README.
- **Extras:** Live README Agent (AI chat), living portraits (talking photo),
  games on profile (Connect Four, Chess), live stat cards that refresh.

## 3. Build plan (phased, in order)

**Current implementation:** The public preview core is in place (landing, GitHub
import route, 20 README templates, 7 portfolio systems, builders, `/p/[handle]`,
`/r/[handle]`, preview without sign-in). Sample-profile mode covers environments
where GitHub is unreachable. Authenticated profile APIs write immutable revisions,
protect against stale writes, publish/unpublish the selected revision, and power
the dashboard history. Community submissions, likes, admin moderation, marketplace
listings, Connect payouts, purchases, Stripe webhook processing, and export quotas
are implemented in code and migrations. Live DB/OAuth/Stripe/GitHub flows have not
been exercised in this sandbox. GitHub PR publishing, portrait generation, games,
creator rewards, and external provider setup remain follow-up work.

### Phase A — Core loop (no DB dependency for preview)
1. **Landing page** mirroring Gitskins: hero + username input, 4-step how-it-works,
   template showcase, features, pricing, FAQ.
2. **GitHub import (public API):** `GET /api/github/[username]` — profile, repos,
   languages, stars, activity. No auth required for preview (Gitskins parity).
   Rate-limit aware, cached, graceful errors.
3. **README Studio:** 20 templates (Recruiter, Wow, Terminal, Founder, Showcase,
   Signature, and more), Markdown renderer from `ProfileDocument` + imported
   data, live preview, copy/download export.
4. **Portfolio Studio:** 7 systems, runtime route `/p/[handle]`, live preview.
5. **Builder UI:** username → import → template gallery → customize → preview →
   export. All client-side state first; persistence in Phase B.

### Phase B — Auth + persistence
6. Sign-in UX and dashboard are in place. Profile save/load uses immutable revisions,
   optimistic concurrency checks, and a unique public slug. Publish/unpublish updates
   the selected revision; `/p/[handle]` and `/r/[handle]` render public outputs.
   GitHub provider login is mapped to the authenticated identity and enforced at save/publish. Remaining: run migrations against real PostgreSQL, configure OAuth, and exercise real multi-user flows.

### Phase C — GitHub publishing
7. GitHub App install + PR-based README publish to profile repo (deferred in
   current docs until core workflows work — this phase is that trigger).

### Phase D — Monetization & extras (owner approved full-clone scope)
8. Stripe subscriptions and one-time export credits are wired to signed, idempotent webhooks; monthly export limits are enforced server-side; Stripe Connect sellers can onboard, submit reviewed paid listings, receive destination transfers, and view fulfilled purchases. Live Stripe test-mode verification is still required.
9. Community submissions, durable likes, use counts, and admin moderation are implemented. Creator Pro rewards after 20 uses are still missing.
10. AI provider proxy is Pro-gated and process-rate-limited. Production needs shared rate-limit storage for multi-instance deployments.
11. Not implemented: GitHub App PR publishing, video/living portraits, profile games (Connect Four/Chess), and broad custom marketplace template authoring. Never present these as live.

## 4. Rules to avoid repeating the mess

1. **No new architecture docs** unless a real decision is needed. Build first.
2. **One renderer per studio**, templates as data + pure functions, golden tests.
3. **Preview never requires sign-in** (Gitskins parity); sign-in only to save/publish.
4. **Every phase ships working software** — no phase ends with "docs only".
5. **Verify each phase:** `npm install`, `typecheck`, `lint`, `test`, `build` all green.

## 5. Owner decisions (locked)

1. **Scope:** full Gitskins clone; billing, marketplace, and AI are in scope.
2. **Auth:** no sign-in to preview; sign-in is for saving/publishing.
3. **README templates:** 15+ minimum; the registry now has 20.
4. **Build order:** README Studio first, then Portfolio Studio (the studios now share the builder shell).

## 6. Verification and known environment limits

- Last verified before the current Connect/marketplace slice: `npm run typecheck`, `npm run lint`, `npm test` (67 tests), and `npm run build` pass; re-run all checks after current edits. The Playwright smoke suite was attempted; two HTTP/API tests passed, while two browser UI tests could not launch because the Chromium binary is not installed in this sandbox.
- GitHub profile fetch returned a network-level failure in the sandbox, so the builder includes an explicitly labeled sample profile; deployments need outbound access to `api.github.com` (and may configure `GITHUB_TOKEN`).
- Stripe checkout redirects back to pricing until Stripe secret, Price IDs, and the monthly intro coupon are configured. The README Agent returns a transparent disabled-state response without an LLM key.
- Profile/community/marketplace/billing writes require PostgreSQL and generated migrations; no database is available in the sandbox, so persistence, Stripe Connect, billing webhooks, and live multi-user flows remain unverified. `/api/health` reports degraded until `DATABASE_URL` is set and migrations run.
- Live GitHub profile API calls were blocked in the sandbox; deploy requires `api.github.com` egress. Stripe/Connect require live secrets, product IDs, legal platform country, and webhook registration. LLM features require provider credentials.
- Playwright UI tests cannot launch here because Chromium is not installed. GitHub App PR publishing, portraits, games, and creator Pro rewards remain unimplemented.
