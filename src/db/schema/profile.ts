/**
 * Profile schema.
 *
 * The `ProfileDocument` (a versioned JSON document) is the single source of
 * truth for shared developer identity data. It is stored as a JSONB column on
 * `profile_revisions` (append-only, immutable). `profiles` holds profile
 * metadata + revision pointers; `profile_versions` is a published/draft status
 * pointer.
 *
 * --- Circular FKs & db:push (documented limitation) --
 * `profiles` and `profile_revisions` reference each other circularly:
 * `profiles.current_revision_id / published_revision_id → profile_revisions.id`
 * and `profile_revisions.profile_id → profiles.id`.
 *
 * TypeScript cannot infer the types of two tables that reference each other
 * circularly via `.references()`/`foreignKey()` (TS7022/TS7024) — a documented
 * Drizzle/TS limitation. To keep TypeScript `strict` fully enabled with no
 * suppressions, the **`profiles → profile_revisions`** circular edge is modelled
 * as a plain `uuid` column here. The reverse, non-circular edge
 * (`profile_revisions → profiles`) is a normal typed `.references()`.
 *
 * **`db:push` is NOT the supported workflow for this schema.** Because the
 * circular edges are not modelled in the Drizzle schema, `db:push` would not
 * create (and could not safely represent) the circular FKs. The circular FKs
 * are created in the **migration SQL** (`drizzle/0000_*.sql`). Use
 * `db:migrate`/`drizzle-kit migrate` (the migration path) to set up the
 * database; do not use `db:push` for this schema.
 *
 * **Cross-profile revision ownership.** The simple FKs
 * (`profiles.current_revision_id / published_revision_id →
 * profile_revisions.id`, ON DELETE set null) enforce that a revision pointer
 * references an EXISTING revision. Enforcing that the referenced revision
 * belongs to the SAME profile at the DB level would require a composite FK
 * `(profiles.id, current_revision_id) → profile_revisions(profile_id, id)`,
 * which conflicts with `ON DELETE SET NULL` (the composite includes the
 * non-nullable PK). Cross-profile ownership is therefore enforced at the
 * **application layer** (the profile write path validates the revision's
 * `profile_id` before setting the pointer) on top of the DB-level existence
 * FKs. This is documented as a residual, application-enforced invariant.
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
  uniqueIndex,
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
    // Circular edges → profile_revisions(id). Modelled as plain uuid here
    // (FKs enforced in migration SQL); see note above.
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
    // Revision numbers must be unique per profile — concurrent writes that
    // allocate the same number would leave ambiguous, unresolvable history.
    profileRevNumberUnique: uniqueIndex(
      'profile_revisions_profile_id_revision_number_key',
    ).on(table.profileId, table.revisionNumber),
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
    // Labels must be present and unique per profile so a label reliably
    // resolves to exactly one saved version.
    label: text('label').notNull(),
    createdBy: uuid('created_by').references(() => authUsers.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    profileVersionIdx: index('profile_versions_profile_id_idx').on(table.profileId),
    // A label must identify exactly one version for a profile.
    profileVersionLabelUnique: uniqueIndex(
      'profile_versions_profile_id_label_key',
    ).on(table.profileId, table.label),
  }),
);
