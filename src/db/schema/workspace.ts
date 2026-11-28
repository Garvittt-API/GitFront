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
 */
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { profiles } from './profile';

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
    isPrivate: text('is_private', { enum: ['true', 'false'] })
      .notNull()
      .default('false'),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    profileOwnerNameIdx: index('github_repositories_profile_owner_name_idx').on(
      table.profileId,
      table.owner,
      table.name,
    ),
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
    featured: text('featured', { enum: ['true', 'false'] })
      .notNull()
      .default('false'),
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
    isBuiltin: text('is_builtin', { enum: ['true', 'false'] })
      .notNull()
      .default('false'),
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
    revisionId: uuid('revision_id').notNull(),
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
    installationId: uuid('installation_id'),
    targetRepo: text('target_repo').notNull(),
    targetPath: text('target_path').notNull(),
    releaseId: uuid('release_id'),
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
    processed: text('processed', { enum: ['true', 'false'] })
      .notNull()
      .default('false'),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    providerEventIdx: index('webhook_events_provider_event_id_idx').on(
      table.provider,
      table.eventId,
    ),
  }),
);
