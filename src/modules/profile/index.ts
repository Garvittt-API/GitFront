/**
 * Profile module.
 *
 * OWNS the canonical `ProfileDocument` and its persistence (profiles,
 * profile_revisions, profile_versions). This is the single source of truth for
 * shared developer identity data consumed by both studios.
 *
 * Phase 3.1 scope: the canonical schema and data access layer are established.
 * CRUD services, revision creation, and import resolution are implemented in
 * later phases.
 */
export {
  ProfileDocumentSchema,
  SCHEMA_VERSION,
  SUPPORTED_SCHEMA_VERSIONS,
  createEmptyProfileDocument,
  toPublicProfileDocument,
} from '@/schema/profile-document';
export type {
  ProfileDocument,
  Identity,
  SocialLink,
  Skill,
  ProjectEntry,
  ExperienceEntry,
  EducationEntry,
  CertificationEntry,
  CustomSection,
  ReadmeConfig,
  PortfolioConfig,
  Theme,
} from '@/schema/profile-document';
