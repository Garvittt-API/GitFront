import { describe, expect, it } from 'vitest';
import {
  ProfileDocumentSchema,
  createEmptyProfileDocument,
  toPublicProfileDocument,
  type ProfileDocument,
} from './profile-document';

const DOC_ID = '0f8c1e2a-1234-4abc-9def-abcdef012345';

function minimalDoc(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    id: DOC_ID,
    identity: { displayName: 'Ada Lovelace', handle: 'ada' },
  };
}

describe('ProfileDocumentSchema', () => {
  it('parses a minimal document and applies defaults', () => {
    const doc = ProfileDocumentSchema.parse(minimalDoc());

    expect(doc.identity.displayName).toBe('Ada Lovelace');
    expect(doc.identity.handle).toBe('ada');
    expect(doc.schemaVersion).toBe(1);
    expect(doc.id).toBe(DOC_ID);
    // Renderer-specific configs get their defaults.
    expect(doc.readme.layout).toBe('classic');
    expect(doc.portfolio.layout).toBe('classic');
    expect(doc.theme.darkMode).toBe('system');
    expect(doc.skills).toEqual([]);
    expect(doc.projects).toEqual([]);
    expect(doc.sectionOrder).toEqual([]);
  });

  it('rejects a missing required identity field', () => {
    const result = ProfileDocumentSchema.safeParse({
      schemaVersion: 1,
      id: DOC_ID,
      identity: { handle: 'ada' }, // missing displayName
    });
    expect(result.success).toBe(false);
  });

  it('rejects an invalid handle charset', () => {
    const result = ProfileDocumentSchema.safeParse({
      ...minimalDoc(),
      identity: { displayName: 'Ada', handle: 'ada name!' },
    });
    expect(result.success).toBe(false);
  });

  it('rejects a non-http(s) URL', () => {
    const result = ProfileDocumentSchema.safeParse({
      ...minimalDoc(),
      socialLinks: [
        { id: 'github', type: 'github', url: 'javascript:alert(1)' },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('rejects a malformed date format', () => {
    const result = ProfileDocumentSchema.safeParse({
      ...minimalDoc(),
      experience: [
        {
          id: 'e1',
          role: 'Engineer',
          organization: 'X',
          startDate: '2025/13',
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('rejects an invalid month (2025-13, 2025-00)', () => {
    for (const bad of ['2025-13', '2025-00', '2025-99']) {
      const result = ProfileDocumentSchema.safeParse({
        ...minimalDoc(),
        experience: [
          { id: 'e1', role: 'E', organization: 'X', startDate: bad },
        ],
      });
      expect(result.success).toBe(false);
    }
  });

  it('accepts valid YYYY-MM dates with months 01-12', () => {
    for (const good of ['2025-01', '2025-06', '2025-12']) {
      const result = ProfileDocumentSchema.safeParse({
        ...minimalDoc(),
        experience: [
          { id: 'e1', role: 'E', organization: 'X', startDate: good },
        ],
      });
      expect(result.success).toBe(true);
    }
  });

  it('rejects unknown keys (strict — no silent stripping)', () => {
    const result = ProfileDocumentSchema.safeParse({
      ...minimalDoc(),
      // Misspelled/unsupported top-level field.
      socielLinks: [],
    });
    expect(result.success).toBe(false);
  });

  it('rejects unknown keys inside a sub-object', () => {
    const result = ProfileDocumentSchema.safeParse({
      ...minimalDoc(),
      identity: {
        displayName: 'Ada',
        handle: 'ada',
        unknownField: 'should be rejected',
      },
    });
    expect(result.success).toBe(false);
  });

  it('rejects duplicate item ids within an array', () => {
    const result = ProfileDocumentSchema.safeParse({
      ...minimalDoc(),
      skills: [
        { id: 's1', name: 'A' },
        { id: 's1', name: 'B' },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('rejects an unknown schema version', () => {
    const result = ProfileDocumentSchema.safeParse({
      schemaVersion: 99,
      id: DOC_ID,
      identity: { displayName: 'A', handle: 'a' },
    });
    expect(result.success).toBe(false);
  });

  it('accepts a richer document with mixed sources', () => {
    const doc = ProfileDocumentSchema.parse({
      ...minimalDoc(),
      headline: 'Full-stack engineer',
      biography: 'Builds developer tooling.',
      socialLinks: [
        { id: 'github', type: 'github', url: 'https://github.com/ada' },
      ],
      skills: [{ id: 's1', name: 'TypeScript', level: 'expert' }],
      projects: [
        {
          id: 'p1',
          title: 'GitFront',
          repoFullName: 'ada/gitfront',
          source: 'imported',
        },
      ],
      customSections: [
        { id: 'c1', key: 'talks', title: 'Talks', kind: 'list', content: ['DEVcon'] },
      ],
      sectionOrder: ['headline', 'skills', 'projects', 'talks'],
    });

    expect(doc.projects[0].source).toBe('imported');
    expect(doc.customSections[0].key).toBe('talks');
  });
});

describe('createEmptyProfileDocument', () => {
  it('produces a valid minimal document', () => {
    const doc = createEmptyProfileDocument(DOC_ID, {
      displayName: 'Ada Lovelace',
      handle: 'ada',
    });
    expect(() => ProfileDocumentSchema.parse(doc)).not.toThrow();
    expect(doc.id).toBe(DOC_ID);
  });
});

describe('toPublicProfileDocument', () => {
  it('strips private items and preserves the rest', () => {
    const doc = ProfileDocumentSchema.parse({
      ...minimalDoc(),
      // skills have no per-item visibility in the spec, so they are always kept
      skills: [
        { id: 's1', name: 'Skill one' },
        { id: 's2', name: 'Skill two' },
      ],
      projects: [
        { id: 'p1', title: 'Public project' },
        { id: 'p2', title: 'Secret project', visibility: 'private' },
      ],
      socialLinks: [
        { id: 'gh', type: 'github', url: 'https://github.com/x', visibility: 'public' },
        { id: 'tw', type: 'twitter', url: 'https://twitter.com/x', visibility: 'private' },
      ],
    });

    const pub = toPublicProfileDocument(doc);

    expect(pub.skills.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(pub.projects.map((p) => p.id)).toEqual(['p1']);
    expect(pub.socialLinks.map((l) => l.id)).toEqual(['gh']);
    // original document is untouched
    expect(doc.skills).toHaveLength(2);
    expect(doc.projects).toHaveLength(2);
  });

  it('keeps imported-vs-authored provenance intact', () => {
    const doc: ProfileDocument = ProfileDocumentSchema.parse({
      ...minimalDoc(),
      projects: [
        { id: 'p1', title: 'Imported', source: 'imported' },
        { id: 'p2', title: 'Authored', source: 'authored' },
      ],
    });
    const pub = toPublicProfileDocument(doc);
    const sources = pub.projects.map((p) => p.source).sort();
    expect(sources).toEqual(['authored', 'imported']);
  });

  it('redacts the private email from public output', () => {
    const doc = ProfileDocumentSchema.parse({
      ...minimalDoc(),
      identity: {
        displayName: 'Ada',
        handle: 'ada',
        email: 'ada@private.example.com',
      },
    });
    const pub = toPublicProfileDocument(doc);
    expect(pub.identity.email).toBe('');
    // Original is untouched.
    expect(doc.identity.email).toBe('ada@private.example.com');
  });

  it('hides a section marked false in the visibility map', () => {
    const doc = ProfileDocumentSchema.parse({
      ...minimalDoc(),
      skills: [{ id: 's1', name: 'Skill' }],
      projects: [{ id: 'p1', title: 'Project' }],
      visibility: { skills: false, projects: true },
    });
    const pub = toPublicProfileDocument(doc);
    expect(pub.skills).toEqual([]);
    expect(pub.projects).toHaveLength(1);
  });

  it('hides a custom section whose key is marked false in the visibility map', () => {
    const doc = ProfileDocumentSchema.parse({
      ...minimalDoc(),
      customSections: [
        { id: 'c1', key: 'talks', title: 'Talks', kind: 'list', content: ['X'] },
        { id: 'c2', key: 'notes', title: 'Notes', kind: 'paragraph', content: 'Y' },
      ],
      visibility: { talks: false },
    });
    const pub = toPublicProfileDocument(doc);
    expect(pub.customSections.map((s) => s.key)).toEqual(['notes']);
  });
});
