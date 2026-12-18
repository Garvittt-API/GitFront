/**
 * Workspace & integration schema.
 *
 * Covers GitHub snapshots/repositories, project entries, templates, portfolio
 * releases, the deferred GitHub App installation/publication tables, background
 * operations, and webhook events. These support the studios and integrations;
 * the tables exist now so the schema is complete and migrations are correct, but
 * the features that populate them are implemented in later phases.
 *
 * FK ordering: every reference points to a table created earlier in the
 * migration (auth → profile → workspace), so no circular edges exist here.
 *
 * --- Single source of truth for projects --
 * The canonical `ProfileDocument.projects` (in `profile_revisions.document`)
 * is the SINGLE source of truth for project data. `project_entries` is a
 * **denormalized projection** of the canonical document, populated only via the
 * profile-revision write path. It carries a `source` column (`authored` vs
 * `imported`) so imported projects never masquerade as user-curated content.
 * Writers must treat the canonical document as authoritative and keep the
 * projection consistent; no independent read/write path creates project rows
 * outside the revision flow.
 */
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { profiles, profileRevisions } from './profile';

// ---------------------------------------------------------------------------
// GitHub-imported data (stored SEPARATELY from user-authored content)
// ---------------------------------------------------------------------------

export const githubSnapshots = pgTable(
  'github_snapshots',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    source: text('source').notNull(), // e.g. 'github'
    payload: jsonb('payload').notNull(),
    capturedAt: timestamp('captured_at', { mode: 'date' }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    profileIdx: index('github_snapshots_profile_id_idx').on(table.profileId),
  }),
);

export const githubRepositories = pgTable(
  'github_repositories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    owner: text('owner').notNull(),
    name: text('name').notNull(),
    fullName: text('full_name').notNull(),
    htmlUrl: text('html_url').notNull(),
    description: text('description'),
    homepage: text('homepage'),
    language: text('language'),
    stargazersCount: integer('stargazers_count').notNull().default(0),
    forkCount: integer('fork_count').notNull().default(0),
    // Real boolean, not a 'true'/'false' string (the string 'false' is truthy
    // in JS and would misclassify private repos as public).
    isPrivate: boolean('is_private').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    // A (profile, owner, name) combination must be unique so repeated imports
    // do not create duplicate repository rows.
    profileOwnerNameUnique: uniqueIndex(
      'github_repositories_profile_owner_name_key',
    ).on(table.profileId, table.owner, table.name),
  }),
);

// ---------------------------------------------------------------------------
// Projects (selected projects — part of the canonical profile, normalized here)
// ---------------------------------------------------------------------------

export const projectEntries = pgTable(
  'project_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    summary: text('summary'),
    url: text('url'),
    repoUrl: text('repo_url'),
    tags: text('tags').array(),
    // Real boolean (the string 'false' is truthy in JS).
    featured: boolean('featured').notNull().default(false),
    // Provenance: distinguishes user-authored projects from imported ones so
    // imports are never treated as user-curated content.
    source: text('source')
      .notNull()
      .$type<'authored' | 'imported'>()
      .default('authored'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    profileIdx: index('project_entries_profile_id_idx').on(table.profileId),
  }),
);

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

export const templates = pgTable(
  'templates',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull().unique(),
    studio: text('studio').notNull().$type<'readme' | 'portfolio'>(),
    description: text('description'),
    configSchema: jsonb('config_schema').notNull(),
    content: text('content'),
    // Real boolean.
    isBuiltin: boolean('is_builtin').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    studioIdx: index('templates_studio_idx').on(table.studio),
  }),
);

// ---------------------------------------------------------------------------
// Portfolio releases (immutable, versioned)
// ---------------------------------------------------------------------------

export const portfolioReleases = pgTable(
  'portfolio_releases',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    // FK to the revision this release is built from (set null on delete so a
    // release record survives its revision being removed).
    revisionId: uuid('revision_id')
      .notNull()
      .references(() => profileRevisions.id, { onDelete: 'set null' }),
    version: text('version').notNull(),
    status: text('status').notNull().$type<'draft' | 'published'>().default('draft'),
    configuration: jsonb('configuration').notNull(),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    publishedAt: timestamp('published_at', { mode: 'date' }),
  },
  (table) => ({
    profileIdx: index('portfolio_releases_profile_id_idx').on(table.profileId),
  }),
);

// ---------------------------------------------------------------------------
// GitHub App (deferred — auth/installation/publication plumbing only)
// ---------------------------------------------------------------------------

export const githubInstallations = pgTable(
  'github_installations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id').references(() => profiles.id, { onDelete: 'cascade' }),
    appId: varchar('app_id', { length: 64 }).notNull(),
    installationId: varchar('installation_id', { length: 64 }).notNull(),
    account: text('account').notNull(),
    accessTokenEncrypted: text('access_token_encrypted'), // never plaintext, never client-side
    permissions: jsonb('permissions').notNull(),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    installationIdx: index('github_installations_installation_id_idx').on(
      table.installationId,
    ),
  }),
);

export const githubPublications = pgTable(
  'github_publications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    // FK to the installation performing the publication (set null on delete).
    installationId: uuid('installation_id').references(
      () => githubInstallations.id,
      { onDelete: 'set null' },
    ),
    targetRepo: text('target_repo').notNull(),
    targetPath: text('target_path').notNull(),
    // FK to the release being published (set null on delete).
    releaseId: uuid('release_id').references(() => portfolioReleases.id, {
      onDelete: 'set null',
    }),
    status: text('status')
      .notNull()
      .$type<'pending' | 'success' | 'failed'>()
      .default('pending'),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    profileIdx: index('github_publications_profile_id_idx').on(table.profileId),
  }),
);

// ---------------------------------------------------------------------------
// Background operations & webhook events
// ---------------------------------------------------------------------------

export const backgroundOperations = pgTable(
  'background_operations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    type: text('type').notNull(),
    status: text('status')
      .notNull()
      .$type<'queued' | 'running' | 'succeeded' | 'failed'>()
      .default('queued'),
    payload: jsonb('payload').notNull(),
    result: jsonb('result'),
    error: text('error'),
    idempotencyKey: text('idempotency_key').unique(),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    statusIdx: index('background_operations_status_idx').on(table.status),
  }),
);

export const webhookEvents = pgTable(
  'webhook_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: text('provider').notNull(),
    eventId: text('event_id').notNull(),
    eventType: text('event_type').notNull(),
    payload: jsonb('payload').notNull(),
    // Real boolean — the string 'false' is truthy in JS and would make every
    // unprocessed event appear processed.
    processed: boolean('processed').notNull().default(false),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    // (provider, event_id) must be unique so provider retries/redeliveries do
    // not insert duplicate rows; conflicting inserts are treated as already
    // received (idempotency).
    providerEventIdUnique: uniqueIndex(
      'webhook_events_provider_event_id_key',
    ).on(table.provider, table.eventId),
  }),
);
