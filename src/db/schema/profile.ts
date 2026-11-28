/**
 * Profile schema.
 *
 * The `ProfileDocument` (a versioned JSON document) is the single source of
 * truth for shared developer identity data. It is stored as a JSONB column on
 * `profile_revisions` (append-only, immutable). `profiles` holds profile
 * metadata + revision pointers; `profile_versions` is a published/draft status
 * pointer.
 *
 * --- DDL dependency ordering & circular FKs ---
 * `profiles` and `profile_revisions` are created first. The references between
 * them are **circular** (`profiles.current_revision_id / published_revision_id →
 * profile_revisions.id` and `profile_revisions.profile_id → profiles.id`).
 *
 * TypeScript cannot infer the types of two tables that reference each other
 * directly (TS7022/TS7024) — a documented Drizzle/TS limitation for
 * cross-table circular FKs. To keep TypeScript `strict` fully enabled with no
 * suppressions, the `profiles → profile_revisions` circular edges are modelled
 * as plain uuid columns here and enforced as real FKs in the initial migration
 * SQL (see `drizzle/0000_*.sql`), where both tables already exist. The
 * reverse, non-circular edge (`profile_revisions → profiles`) and the
 * self-reference (`parent_revision_id`) are declared with Drizzle's typed
 * `foreignKey()` so they remain part of the schema.
 */
import {
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

// `users` lives in auth.ts; auth.ts does not import this file, so there is no
// evaluation cycle. Imported here so profile FKs can reference the auth user.
import { users as authUsers } from './auth';

/** Profile lifecycle status. */
export const profileStatus = ['draft', 'published'] as const;
export type ProfileStatus = (typeof profileStatus)[number];

export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .unique()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    // Canonic document metadata. The ProfileDocument JSONB lives on
    // profile_revisions (append-only); profiles holds revision pointers + slug.
    slug: text('slug').unique(),
    schemaVersion: text('schema_version').notNull().default('1'),
    // Circular edges → profile_revisions(id). Declared as plain columns here
    // (enforced as FKs in the initial migration SQL); see note above.
    currentRevisionId: uuid('current_revision_id'),
    publishedRevisionId: uuid('published_revision_id'),
    status: text('status')
      .notNull()
      .$type<ProfileStatus>()
      .default('draft'),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { mode: 'date' }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { mode: 'date' }),
  },
  (table) => ({
    userIdIdx: index('profiles_user_id_idx').on(table.userId),
  }),
);

export const profileRevisions = pgTable(
  'profile_revisions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    revisionNumber: integer('revision_number').notNull(),
    // Canonic ProfileDocument v1 (Zod-validated at the boundary).
    document: jsonb('document').notNull(),
    authorUserId: uuid('author_user_id').references(() => authUsers.id, {
      onDelete: 'set null',
    }),
    parentRevisionId: uuid('parent_revision_id'),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    profileRevIdx: index('profile_revisions_profile_id_idx').on(table.profileId),
    // Self-reference: parent revision (set null on delete).
    parentRevisionFk: foreignKey({
      columns: [table.parentRevisionId],
      foreignColumns: [table.id],
      name: 'profile_revisions_parent_revision_id_profile_revisions_id_fk',
    }).onDelete('set null'),
  }),
);

export const profileVersions = pgTable(
  'profile_versions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    revisionId: uuid('revision_id')
      .notNull()
      .references(() => profileRevisions.id, { onDelete: 'cascade' }),
    status: text('status').notNull().$type<'draft' | 'published'>().default('draft'),
    label: text('label'),
    createdBy: uuid('created_by').references(() => authUsers.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    profileVersionIdx: index('profile_versions_profile_id_idx').on(table.profileId),
  }),
);
