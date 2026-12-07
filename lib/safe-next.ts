// Shared between OAuth server routes and the password login UI.
export function safeNext(value: string | null | undefined): string {
  const fallback = '/account';
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\x00-\x20\x7f]/.test(value)) return fallback;
  try {
    const base = 'https://karma.invalid';
    const parsed = new URL(value, base);
    const path = parsed.pathname + parsed.search + parsed.hash;
    // URL dot-segment normalization can turn a local-looking path into //host.
    if (parsed.origin !== base || !path.startsWith('/') || path.startsWith('//')) return fallback;
    return path;
  } catch { return fallback; }
}
