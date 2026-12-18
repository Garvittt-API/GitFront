import { describe, expect, it } from 'vitest';
import { createEmptyProfileDocument } from '@/schema/profile-document';
import type { GitHubProfileData } from '@/modules/github/types';
import { README_TEMPLATES, renderReadme, getTemplate } from './templates';

const profile = createEmptyProfileDocument(
  '00000000-0000-4000-8000-000000000001',
  { displayName: 'Avery Example', handle: 'avery-dev' },
);
const document = {
  ...profile,
  headline: 'TypeScript engineer',
  biography: 'Building useful tools.',
  skills: [{ id: 'skill-1', name: 'TypeScript' }],
};
const repo = {
  id: 1,
  name: 'sample-app',
  fullName: 'avery-dev/sample-app',
  description: 'A useful sample project',
  htmlUrl: 'https://github.com/avery-dev/sample-app',
  homepage: null,
  language: 'TypeScript',
  stargazersCount: 12,
  forksCount: 2,
  fork: false,
  archived: false,
  topics: [],
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};
const github: GitHubProfileData = {
  login: 'avery-dev',
  name: 'Avery Example',
  avatarUrl: 'https://avatars.githubusercontent.com/u/1',
  bio: 'TypeScript engineer',
  location: null,
  blog: null,
  email: null,
  twitterUsername: null,
  company: null,
  followers: 120,
  following: 20,
  publicRepos: 1,
  publicGists: 0,
  totalStars: 12,
  totalForks: 2,
  topLanguages: [{ language: 'TypeScript', percent: 100, repoCount: 1 }],
  topRepos: [repo],
  repos: [repo],
  createdAt: '2020-01-01T00:00:00Z',
  fetchedAt: '2025-01-01T00:00:00Z',
};

describe('README template registry', () => {
  it('has at least 15 named templates with unique IDs', () => {
    expect(README_TEMPLATES.length).toBeGreaterThanOrEqual(15);
    expect(new Set(README_TEMPLATES.map((template) => template.id)).size).toBe(
      README_TEMPLATES.length,
    );
    expect(README_TEMPLATES.every((template) => template.name.trim())).toBe(true);
  });

  it('renders every template with GitHub profile data', () => {
    for (const template of README_TEMPLATES) {
      const markdown = renderReadme(template.id, document, github);
      expect(markdown.toLowerCase(), template.id).toContain('avery example');
      expect(markdown, template.id).toContain('avery-dev');
      expect(markdown, template.id).toContain('sample');
    }
  });

  it('falls back to the recruiter template for unknown IDs', () => {
    expect(renderReadme('not-a-template', document, github)).toBe(
      getTemplate('recruiter')?.render(document, github),
    );
  });

  it('renders social badges with shields.io image and social link target', () => {
    const withSocial = {
      ...document,
      socialLinks: [
        { id: 's1', type: 'website' as const, label: 'Site', url: 'https://example.com', visibility: 'public' as const },
      ],
    };
    const markdown = renderReadme('recruiter', withSocial, github);
    expect(markdown).toContain('[![Site](https://img.shields.io/badge/website-link-blue?style=flat-square)](https://example.com)');
  });
});
