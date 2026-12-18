import { and, eq, isNotNull } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { profiles, profileRevisions } from '@/db/schema/profile';
import { fetchGitHubProfile } from '@/modules/github/client';
import type { GitHubProfileData } from '@/modules/github/types';
import { getTemplate, renderReadme } from '@/modules/readme/templates';
import { ProfileDocumentSchema, toPublicProfileDocument } from '@/schema/profile-document';

interface RouteContext {
  params: Promise<{ handle: string }>;
}

export async function GET(request: Request, { params }: RouteContext) {
  const { handle } = await params;
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(handle)) {
    return NextResponse.json({ error: 'Invalid profile handle' }, { status: 400 });
  }

  let document: ReturnType<typeof toPublicProfileDocument> | null = null;
  try {
    const [row] = await db
      .select({ document: profileRevisions.document })
      .from(profiles)
      .innerJoin(profileRevisions, eq(profiles.publishedRevisionId, profileRevisions.id))
      .where(and(eq(profiles.slug, handle.toLowerCase()), eq(profiles.status, 'published'), isNotNull(profiles.publishedRevisionId)))
      .limit(1);
    if (row) document = toPublicProfileDocument(ProfileDocumentSchema.parse(row.document));
  } catch {
    // Live public GitHub profile rendering remains available if DB is offline.
  }

  let github: GitHubProfileData;
  try {
    github = await fetchGitHubProfile(handle);
  } catch (error) {
    if (!document) {
      return NextResponse.json({ error: 'Profile is not published or GitHub is unavailable.' }, { status: 503 });
    }
    const repos = document.projects.filter((project) => project.visibility === 'public').slice(0, 6).map((project, index) => ({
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
    github = {
      login: document.identity.handle,
      name: document.identity.displayName,
      avatarUrl: document.identity.avatarUrl || `https://github.com/identicons/${encodeURIComponent(handle)}.png`,
      bio: document.biography || document.headline || null,
      location: document.identity.location || null,
      blog: document.identity.website || null,
      email: null,
      twitterUsername: null,
      company: null,
      followers: 0,
      following: 0,
      publicRepos: repos.length,
      publicGists: 0,
      totalStars: 0,
      totalForks: 0,
      topLanguages: document.skills.map((skill) => ({ language: skill.name, percent: 0, repoCount: 0 })),
      topRepos: repos,
      repos,
      createdAt: new Date().toISOString(),
      fetchedAt: new Date().toISOString(),
    };
    void error;
  }

  if (!document) {
    document = ProfileDocumentSchema.parse({
      schemaVersion: 1,
      id: '00000000-0000-4000-8000-000000000000',
      identity: {
        displayName: github.name ?? github.login,
        handle: github.login,
        avatarUrl: github.avatarUrl,
        location: github.location ?? '',
        website: github.blog ?? '',
      },
      headline: github.bio ?? '',
      biography: github.bio ?? '',
      skills: github.topLanguages.map((language, index) => ({ id: `skill-${index}`, name: language.language })),
      projects: github.topRepos.map((repo, index) => ({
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

  const url = new URL(request.url);
  const requestedTemplate = url.searchParams.get('template');
  const templateId = requestedTemplate ?? document.readme.templateId ?? 'recruiter';
  if (!getTemplate(templateId)) {
    return NextResponse.json({ error: 'Unknown README template' }, { status: 400 });
  }
  const markdown = renderReadme(templateId, document, github);
  return new NextResponse(markdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
      'Content-Disposition': `inline; filename="${handle}-README.md"`,
    },
  });
}
