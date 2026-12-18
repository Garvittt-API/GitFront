/**
 * Canonical ProfileDocument — the single source of truth for shared developer
 * identity data. Both README Studio and Portfolio Studio read and write this one
 * document. Renderer-specific customization lives in the `readme` / `portfolio`
 * namespaces and is intentionally independent.
 *
 * Spec: docs/architecture/PROFILE_DOCUMENT_SPEC.md (implemented verbatim, with
 * Zod v4 API). Provenance is explicit: imported items carry `source: 'imported'`
 * and never silently overwrite user-authored content.
 *
 * Security hardening (Sourcery review):
 * - Strict objects: unrecognized keys are rejected, not silently stripped, so
 *   misspelled/unsupported fields fail validation instead of disappearing.
 * - Date validation: `YYYY-MM` dates enforce a real month (01–12), not just
 *   the string shape.
 * - `toPublicProfileDocument` redacts the private email and applies the
 *   section-level visibility map so hidden sections never reach public output.
 */
import { z } from 'zod';

/** Current (and only) supported major schema version. */
export const SCHEMA_VERSION = 1;
export const SUPPORTED_SCHEMA_VERSIONS = [SCHEMA_VERSION] as const;

// ---------------------------------------------------------------------------
// URL helper — enforce http(s) only (security: reject javascript:, data:, etc.)
// ---------------------------------------------------------------------------
function httpUrl(max: number): z.ZodString {
  return z
    .string()
    .url()
    .max(max)
    .refine((u) => /^https?:\/\//i.test(u), {
      message: 'URL must use http or https',
    });
}

/** Optional URL: absent, empty string, or a valid http(s) URL. */
function optionalHttpUrl(max: number): z.ZodUnion<[z.ZodOptional<z.ZodString>, z.ZodLiteral<''>]> {
  return httpUrl(max).optional().or(z.literal(''));
}

/**
 * A `YYYY-MM` date string with a real month (01–12). The naive
 * `^\d{4}-\d{2}$` regex would accept `2025-13` and `2025-00`; this refines the
 * shape to a valid calendar month.
 */
function yearMonth(): z.ZodString {
  return z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Date must be in YYYY-MM format')
    .refine((value) => {
      const month = Number(value.slice(5, 7));
      return month >= 1 && month <= 12;
    }, 'Month must be between 01 and 12');
}

// ---------------------------------------------------------------------------
// Sub-schemas (all strict — reject unknown keys)
// ---------------------------------------------------------------------------

export const IdentitySchema = z.strictObject({
  displayName: z.string().min(1).max(100),
  handle: z.string().min(1).max(64).regex(/^[a-zA-Z0-9._-]+$/),
  email: z.string().email().optional().or(z.literal('')),
  location: z.string().max(120).optional().default(''),
  pronouns: z.string().max(60).optional().default(''),
  avatarUrl: optionalHttpUrl(500),
  website: optionalHttpUrl(500),
});

export const SocialLinkSchema = z.strictObject({
  id: z.string().min(1).max(64),
  type: z.enum([
    'github',
    'linkedin',
    'twitter',
    'x',
    'devto',
    'website',
    'mastodon',
    'bluesky',
    'other',
  ]),
  url: httpUrl(500),
  label: z.string().max(60).optional(),
  visibility: z.enum(['public', 'private']).default('public'),
});

export const SkillSchema = z.strictObject({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(100),
  level: z.enum(['beginner', 'intermediate', 'advanced', 'expert']).optional(),
  category: z.string().max(60).optional(),
});

export const ProjectEntrySchema = z.strictObject({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional().default(''),
  url: optionalHttpUrl(500),
  repoFullName: z.string().max(200).optional(),
  technologies: z.array(z.string().max(60)).default([]),
  highlight: z.boolean().default(false),
  source: z.enum(['authored', 'imported']).default('authored'),
  visibility: z.enum(['public', 'private']).default('public'),
});

export const ExperienceEntrySchema = z.strictObject({
  id: z.string().min(1).max(64),
  role: z.string().min(1).max(120),
  organization: z.string().min(1).max(120),
  startDate: yearMonth().optional(),
  endDate: yearMonth().optional(),
  current: z.boolean().default(false),
  summary: z.string().max(2000).optional().default(''),
  visibility: z.enum(['public', 'private']).default('public'),
});

export const EducationEntrySchema = z.strictObject({
  id: z.string().min(1).max(64),
  institution: z.string().min(1).max(160),
  degree: z.string().max(120).optional(),
  field: z.string().max(120).optional(),
  startDate: yearMonth().optional(),
  endDate: yearMonth().optional(),
  visibility: z.enum(['public', 'private']).default('public'),
});

export const CertificationEntrySchema = z.strictObject({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(160),
  issuer: z.string().max(160),
  year: z.string().regex(/^\d{4}$/).optional(),
  credentialUrl: optionalHttpUrl(500),
  visibility: z.enum(['public', 'private']).default('public'),
});

export const CustomSectionSchema = z.strictObject({
  id: z.string().min(1).max(64),
  key: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/),
  title: z.string().min(1).max(120),
  kind: z.enum(['heading', 'paragraph', 'list', 'links', 'media']).default('paragraph'),
  content: z.union([
    z.string().max(10000),
    z.array(z.string().max(2000)),
    z.array(
      z.strictObject({
        label: z.string().max(120),
        url: httpUrl(500),
      }),
    ),
  ]),
  visibility: z.enum(['public', 'private']).default('public'),
});

/** Default README renderer configuration (complete, for `.default()`). */
export const DEFAULT_README_CONFIG = {
  includeBadges: true,
  includeStars: true,
  includeTopLanguages: true,
  layout: 'classic' as const,
  showSocialLinks: true,
  showProjects: true,
  showExperience: true,
  showEducation: true,
  showCertifications: true,
  footer: '',
};

export const ReadmeConfigSchema = z.strictObject({
  templateId: z.string().max(100).nullish(),
  includeBadges: z.boolean().default(true),
  includeStars: z.boolean().default(true),
  includeTopLanguages: z.boolean().default(true),
  layout: z.enum(['classic', 'compact', 'minimal']).default('classic'),
  showSocialLinks: z.boolean().default(true),
  showProjects: z.boolean().default(true),
  showExperience: z.boolean().default(true),
  showEducation: z.boolean().default(true),
  showCertifications: z.boolean().default(true),
  footer: z.string().max(500).optional().default(''),
});

/** Default portfolio renderer configuration (complete, for `.default()`). */
export const DEFAULT_PORTFOLIO_CONFIG = {
  layout: 'classic' as const,
  heroEnabled: true,
  showSkills: true,
  showProjects: true,
  showExperience: true,
  showEducation: true,
  showCertifications: true,
  showContact: true,
  navOrder: [] as string[],
};

export const PortfolioConfigSchema = z.strictObject({
  templateId: z.string().max(100).nullish(),
  layout: z.enum(['classic', 'sidebar', 'grid', 'minimal', 'full']).default('classic'),
  heroEnabled: z.boolean().default(true),
  showSkills: z.boolean().default(true),
  showProjects: z.boolean().default(true),
  showExperience: z.boolean().default(true),
  showEducation: z.boolean().default(true),
  showCertifications: z.boolean().default(true),
  showContact: z.boolean().default(true),
  navOrder: z.array(z.string()).default([]),
});

/** Default shared theme settings (complete, for `.default()`). */
export const DEFAULT_THEME = {
  primaryColor: '#0f172a',
  accentColor: '#2563eb',
  fontFamily: 'system-ui',
  darkMode: 'system' as const,
};

export const ThemeSchema = z.strictObject({
  primaryColor: z.string().max(20).default('#0f172a'),
  accentColor: z.string().max(20).default('#2563eb'),
  fontFamily: z.string().max(60).default('system-ui'),
  darkMode: z.enum(['light', 'dark', 'system']).default('system'),
});

/**
 * Enforce that every repeatable item's `id` is unique within its array.
 * Operates on an **array** schema (the wrapped element must have an `id`).
 * Applied via `.superRefine` (supported in Zod v4).
 */
function uniqueById<T extends z.ZodArray<z.ZodObject<{ id: z.ZodString }>>>(
  schema: T,
): T {
  return schema.superRefine((arr, ctx) => {
    const seen = new Set<string>();
    for (let i = 0; i < arr.length; i++) {
      const id = arr[i]?.id;
      if (id !== undefined) {
        if (seen.has(id)) {
          ctx.addIssue({
            code: 'custom',
            path: [i, 'id'],
            message: `Duplicate item id "${id}"`,
          });
        } else {
          seen.add(id);
        }
      }
    }
  });
}

const UniqueSocialLinkSchema = uniqueById(z.array(SocialLinkSchema).max(50));
const UniqueSkillSchema = uniqueById(z.array(SkillSchema).max(100));
const UniqueProjectEntrySchema = uniqueById(z.array(ProjectEntrySchema).max(100));
const UniqueExperienceEntrySchema = uniqueById(z.array(ExperienceEntrySchema).max(50));
const UniqueEducationEntrySchema = uniqueById(z.array(EducationEntrySchema).max(50));
const UniqueCertificationEntrySchema = uniqueById(z.array(CertificationEntrySchema).max(100));
const UniqueCustomSectionSchema = uniqueById(z.array(CustomSectionSchema).max(30));

/**
 * Top-level visibility: per-section visibility map (section key → visible in
 * public output). Per-item visibility is enforced on each item above and applied
 * at the delivery boundary.
 */
export const VisibilitySchema = z.record(z.string().max(64), z.boolean()).default({});

export const ProfileDocumentSchema = z
  .strictObject({
    schemaVersion: z.literal(SCHEMA_VERSION),
    id: z.uuid(),
    identity: IdentitySchema,
    headline: z.string().max(200).optional().default(''),
    biography: z.string().max(5000).optional().default(''),
    socialLinks: UniqueSocialLinkSchema.default([]),
    skills: UniqueSkillSchema.default([]),
    projects: UniqueProjectEntrySchema.default([]),
    experience: UniqueExperienceEntrySchema.default([]),
    education: UniqueEducationEntrySchema.default([]),
    certifications: UniqueCertificationEntrySchema.default([]),
    customSections: UniqueCustomSectionSchema.default([]),
    readme: ReadmeConfigSchema.default(DEFAULT_README_CONFIG),
    portfolio: PortfolioConfigSchema.default(DEFAULT_PORTFOLIO_CONFIG),
    theme: ThemeSchema.default(DEFAULT_THEME),
    sectionOrder: z.array(z.string().max(64)).max(50).default([]),
    visibility: VisibilitySchema,
  })
  .describe('Canonical, versioned developer profile document');

// ---------------------------------------------------------------------------
// Inferred types
// ---------------------------------------------------------------------------
export type ProfileDocument = z.infer<typeof ProfileDocumentSchema>;
export type Identity = z.infer<typeof IdentitySchema>;
export type SocialLink = z.infer<typeof SocialLinkSchema>;
export type Skill = z.infer<typeof SkillSchema>;
export type ProjectEntry = z.infer<typeof ProjectEntrySchema>;
export type ExperienceEntry = z.infer<typeof ExperienceEntrySchema>;
export type EducationEntry = z.infer<typeof EducationEntrySchema>;
export type CertificationEntry = z.infer<typeof CertificationEntrySchema>;
export type CustomSection = z.infer<typeof CustomSectionSchema>;
export type ReadmeConfig = z.infer<typeof ReadmeConfigSchema>;
export type PortfolioConfig = z.infer<typeof PortfolioConfigSchema>;
export type Theme = z.infer<typeof ThemeSchema>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Build a minimal valid document for a given identity, with all optional
 * sections empty. (identity.displayName/handle are required by the schema.)
 */
export function createEmptyProfileDocument(
  id: string,
  identity: { displayName: string; handle: string },
): ProfileDocument {
  return ProfileDocumentSchema.parse({
    schemaVersion: SCHEMA_VERSION,
    id,
    identity,
  });
}

/**
 * Strip private-visibility items and redact the private email for public
 * output. Used by the delivery boundary so private items never appear in public
 * portfolio/README responses.
 *
 * Applies BOTH layers of privacy:
 * 1. **Section-level visibility map** — if `visibility[key] === false`, the
 *    whole section is omitted from public output.
 * 2. **Per-item visibility** — items with `visibility: 'private'` are filtered
 *    out within each visible section.
 * 3. **Private email** — `identity.email` is redacted (set to empty), since the
 *    email is a private contact detail that must not leak into public output.
 *
 * Returns a new document; does not mutate the input.
 */
export function toPublicProfileDocument(doc: ProfileDocument): ProfileDocument {
  const isPrivate = (v: 'public' | 'private') => v === 'private';
  // A section is hidden if its key is explicitly marked false in the map.
  const sectionVisible = (key: string) => doc.visibility?.[key] !== false;

  return ProfileDocumentSchema.parse({
    ...doc,
    // Redact the private contact email from public output.
    identity: { ...doc.identity, email: '' },
    socialLinks: sectionVisible('socialLinks')
      ? doc.socialLinks.filter((l) => !isPrivate(l.visibility))
      : [],
    skills: sectionVisible('skills') ? doc.skills : [],
    projects: sectionVisible('projects')
      ? doc.projects.filter((p) => !isPrivate(p.visibility))
      : [],
    experience: sectionVisible('experience')
      ? doc.experience.filter((e) => !isPrivate(e.visibility))
      : [],
    education: sectionVisible('education')
      ? doc.education.filter((e) => !isPrivate(e.visibility))
      : [],
    certifications: sectionVisible('certifications')
      ? doc.certifications.filter((c) => !isPrivate(c.visibility))
      : [],
    customSections: sectionVisible('customSections')
      ? doc.customSections.filter(
          (s) => !isPrivate(s.visibility) && doc.visibility?.[s.key] !== false,
        )
      : [],
  });
}
