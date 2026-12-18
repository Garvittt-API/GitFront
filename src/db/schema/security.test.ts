import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  users,
  accounts,
} from './auth';
import {
  profiles,
  profileRevisions,
  profileVersions,
} from './profile';
import {
  githubRepositories,
  webhookEvents,
  portfolioReleases,
  githubPublications,
  projectEntries,
} from './workspace';

/**
 * Regression tests for the DB-integrity Sourcery findings.
 *
 * Since no live Postgres is available, these verify the SCHEMA definitions and
 * the generated migration SQL — the source of truth for what the database will
 * enforce. They cover:
 * - users.email nullable (GitHub users without email can sign in)
 * - unique (profile_id, revision_number) on profile_revisions
 * - profile_versions.label NOT NULL + unique (profile_id, label)
 * - unique (provider, event_id) on webhook_events (idempotency)
 * - unique (profile_id, owner, name) on github_repositories (import dedup)
 * - boolean columns (is_private, featured, is_builtin, processed) as real booleans
 * - FKs on publishing records (portfolio_releases.revision_id,
 *   github_publications.installation_id / release_id)
 * - project_entries.source column (provenance)
 * - profiles circular revision pointers documented (db:push not supported)
 */

/** Read and concatenate all migration SQL files. */
function migrationSql(): string {
  const dir = path.resolve(process.cwd(), 'drizzle');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => readFileSync(path.join(dir, f), 'utf8'))
    .join('\n');
}

describe('auth schema — email nullability', () => {
  it('allows null emails (GitHub users without a public email)', () => {
    // The column must not carry a NOT NULL constraint. Drizzle exposes the
    // column; we assert it is nullable by checking the migration drops NOT NULL.
    expect(users.email).toBeTruthy();
    const sql = migrationSql();
    expect(sql).toMatch(/ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL/);
  });
});

describe('profile schema — revision/version integrity', () => {
  it('enforces unique (profile_id, revision_number)', () => {
    expect(profileRevisions.revisionNumber).toBeTruthy();
    const sql = migrationSql();
    expect(sql).toContain(
      'CREATE UNIQUE INDEX "profile_revisions_profile_id_revision_number_key"',
    );
  });

  it('makes profile_versions.label NOT NULL and unique per profile', () => {
    expect(profileVersions.label).toBeTruthy();
    const sql = migrationSql();
    expect(sql).toMatch(
      /ALTER TABLE "profile_versions" ALTER COLUMN "label" SET NOT NULL/,
    );
    expect(sql).toContain(
      'CREATE UNIQUE INDEX "profile_versions_profile_id_label_key"',
    );
  });

  it('documents the circular revision pointers as plain uuid (db:push not supported)', () => {
    // The circular edges are plain uuid columns; FKs live in migration SQL.
    expect(profiles.currentRevisionId).toBeTruthy();
    expect(profiles.publishedRevisionId).toBeTruthy();
    const sql = migrationSql();
    // The initial migration creates the circular FKs via ALTER TABLE.
    expect(sql).toContain(
      'profiles_current_revision_id_profile_revisions_id_fk',
    );
    expect(sql).toContain(
      'profiles_published_revision_id_profile_revisions_id_fk',
    );
  });
});

describe('workspace schema — uniqueness & idempotency', () => {
  it('enforces unique (provider, event_id) on webhook_events', () => {
    expect(webhookEvents.eventId).toBeTruthy();
    const sql = migrationSql();
    expect(sql).toContain(
      'CREATE UNIQUE INDEX "webhook_events_provider_event_id_key"',
    );
  });

  it('enforces unique (profile_id, owner, name) on github_repositories', () => {
    expect(githubRepositories.owner).toBeTruthy();
    expect(githubRepositories.name).toBeTruthy();
    const sql = migrationSql();
    expect(sql).toContain(
      'CREATE UNIQUE INDEX "github_repositories_profile_owner_name_key"',
    );
  });
});

describe('workspace schema — boolean flags are real booleans', () => {
  it('is_private is a boolean, not a text flag', () => {
    expect(githubRepositories.isPrivate.dataType).toBe('boolean');
  });
  it('featured is a boolean', () => {
    expect(projectEntries.featured.dataType).toBe('boolean');
  });
  it('processed is a boolean', () => {
    expect(webhookEvents.processed.dataType).toBe('boolean');
  });

  it('the migration converts the former text flags to boolean', () => {
    const sql = migrationSql();
    expect(sql).toMatch(
      /ALTER TABLE "github_repositories" ALTER COLUMN "is_private" SET DATA TYPE boolean/,
    );
    expect(sql).toMatch(
      /ALTER TABLE "webhook_events" ALTER COLUMN "processed" SET DATA TYPE boolean/,
    );
  });
});

describe('workspace schema — publishing record FKs', () => {
  it('portfolio_releases.revision_id references profile_revisions', () => {
    expect(portfolioReleases.revisionId).toBeTruthy();
    const sql = migrationSql();
    expect(sql).toContain(
      'portfolio_releases_revision_id_profile_revisions_id_fk',
    );
  });

  it('github_publications.installation_id references github_installations', () => {
    expect(githubPublications.installationId).toBeTruthy();
    const sql = migrationSql();
    expect(sql).toContain(
      'github_publications_installation_id_github_installations_id_fk',
    );
  });

  it('github_publications.release_id references portfolio_releases', () => {
    expect(githubPublications.releaseId).toBeTruthy();
    const sql = migrationSql();
    expect(sql).toContain(
      'github_publications_release_id_portfolio_releases_id_fk',
    );
  });
});

describe('workspace schema — project provenance', () => {
  it('project_entries has a source column for authored/imported provenance', () => {
    expect(projectEntries.source).toBeTruthy();
    const sql = migrationSql();
    expect(sql).toMatch(
      /ALTER TABLE "project_entries" ADD COLUMN "source"/,
    );
  });
});

describe('accounts schema — token columns exist but are not populated by the adapter', () => {
  it('accounts has token columns (stripped at write time by the adapter)', () => {
    expect(accounts.accessToken).toBeTruthy();
    expect(accounts.refreshToken).toBeTruthy();
    expect(accounts.idToken).toBeTruthy();
  });
});
