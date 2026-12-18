import { and, eq, isNotNull } from 'drizzle-orm';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/db';
import { profiles, profileRevisions } from '@/db/schema/profile';
import { fetchGitHubProfile, isValidGitHubUsername } from '@/modules/github/client';
import { GitHubNotFoundError, type GitHubProfileData } from '@/modules/github/types';
import { getPortfolioTemplate } from '@/modules/portfolio/templates';
import { logger } from '@/lib/logger';
import { ProfileDocumentSchema, toPublicProfileDocument } from '@/schema/profile-document';

interface PageProps {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ template?: string }>;
}

async function findPublishedDocument(handle: string) {
  try {
    const [row] = await db
      .select({ document: profileRevisions.document })
      .from(profiles)
      .innerJoin(profileRevisions, eq(profiles.publishedRevisionId, profileRevisions.id))
      .where(and(eq(profiles.slug, handle.toLowerCase()), eq(profiles.status, 'published'), isNotNull(profiles.publishedRevisionId)))
      .limit(1);
    if (!row) return null;
    return toPublicProfileDocument(ProfileDocumentSchema.parse(row.document));
  } catch (error) {
    // Public one-off GitHub previews still work when the DB is not provisioned.
    // Log only server-side; never expose raw database diagnostics publicly.
    logger.warn('Published portfolio lookup unavailable; falling back to live GitHub profile', {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

function fromDocument(handle: string, doc: ReturnType<typeof toPublicProfileDocument>): GitHubProfileData {
  const repos = doc.projects.filter((project) => project.visibility === 'public').slice(0, 6).map((project, index) => ({
    id: index + 1,
    name: project.title,
    fullName: `${handle}/${project.title}`,
    description: project.description || null,
    htmlUrl: project.url || `https://github.com/${handle}`,
    homepage: null,
    language: project.technologies[0] ?? null,
    stargazersCount: 0,
    forksCount: 0,
    fork: false,
    archived: false,
    topics: project.technologies,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
  return {
    login: doc.identity.handle || handle,
    name: doc.identity.displayName,
    avatarUrl: doc.identity.avatarUrl || `https://github.com/identicons/${encodeURIComponent(handle)}.png`,
    bio: doc.biography || doc.headline || null,
    location: doc.identity.location || null,
    blog: doc.identity.website || null,
    email: null,
    twitterUsername: null,
    company: null,
    followers: 0,
    following: 0,
    publicRepos: repos.length,
    publicGists: 0,
    totalStars: 0,
    totalForks: 0,
    topLanguages: doc.skills.map((skill) => ({ language: skill.name, percent: 0, repoCount: 0 })),
    topRepos: repos,
    repos,
    createdAt: new Date().toISOString(),
    fetchedAt: new Date().toISOString(),
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle } = await params;
  return {
    title: `${handle} — Portfolio · GitFront`,
    description: `Portfolio of @${handle}, generated with GitFront.`,
  };
}

/** Public portfolio for a published profile, or a live GitHub preview by username. */
export default async function PublicPortfolioPage({ params, searchParams }: PageProps) {
  const { handle } = await params;
  if (!isValidGitHubUsername(handle)) notFound();
  const { template } = await searchParams;
  const published = await findPublishedDocument(handle);
  const selectedTemplate = getPortfolioTemplate(template ?? published?.portfolio.templateId ?? 'classic') ?? getPortfolioTemplate('classic');
  if (!selectedTemplate) notFound();
  let gh: GitHubProfileData;
  let doc = published;
  try {
    gh = await fetchGitHubProfile(handle);
  } catch (error) {
    if (error instanceof GitHubNotFoundError && !published) notFound();
    if (!published) throw error;
    gh = fromDocument(handle, published);
  }

  if (!doc) {
    doc = ProfileDocumentSchema.parse({
      schemaVersion: 1,
      id: '00000000-0000-4000-8000-000000000000',
      identity: {
        displayName: gh.name ?? gh.login,
        handle: gh.login,
        avatarUrl: gh.avatarUrl,
        location: gh.location ?? '',
        website: gh.blog ?? '',
      },
      headline: gh.bio ?? '',
      biography: gh.bio ?? '',
      skills: gh.topLanguages.map((language, index) => ({ id: `skill-${index}`, name: language.language })),
      projects: gh.topRepos.map((repo, index) => ({
        id: `project-${index}`,
        title: repo.name,
        description: repo.description ?? '',
        url: repo.htmlUrl,
        technologies: repo.language ? [repo.language] : [],
        source: 'imported',
        visibility: 'public',
      })),
    });
  }

  const Component = selectedTemplate.Component;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-xs text-muted-foreground">
        Portfolio by @{doc.identity.handle} · {selectedTemplate.name} · Generated with GitFront
      </p>
      <Component doc={doc} gh={gh} />
    </div>
  );
}
