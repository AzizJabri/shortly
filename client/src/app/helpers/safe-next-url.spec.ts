import { safeNextUrl } from './safe-next-url';

describe('safeNextUrl', () => {
  it('accepts internal paths, with their query string', () => {
    expect(safeNextUrl('/links/edit/abc')).toBe('/links/edit/abc');
    expect(safeNextUrl('/links?page=2&q=a%20b')).toBe('/links?page=2&q=a%20b');
  });

  it('rejects everything else', () => {
    const rejected = [
      undefined, '', 'links', 'https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)',
      '/a b', '/%zz', '/auth/login?next=/x', ['/links', '/plans']
    ];
    for (const next of rejected) {
      expect(safeNextUrl(next)).withContext(String(next)).toBe('/dashboard');
    }
  });
});
