import { describe, expect, it } from 'vitest';
import { crc32, createZipArchive } from './zip';

describe('createZipArchive', () => {
  it('computes standard CRC32', () => {
    const bytes = new TextEncoder().encode('123456789');
    expect(crc32(bytes)).toBe(0xcbf43926);
  });

  it('creates a valid PKZIP archive containing all entries', () => {
    const zip = createZipArchive([
      { name: 'index.html', content: '<h1>Hello</h1>' },
      { name: 'styles.css', content: 'body { margin: 0; }' },
    ]);

    // Local file header signature PK\x03\x04
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    expect(zip[2]).toBe(0x03);
    expect(zip[3]).toBe(0x04);

    const text = new TextDecoder().decode(zip);
    expect(text).toContain('index.html');
    expect(text).toContain('styles.css');
    expect(text).toContain('<h1>Hello</h1>');
  });
});
