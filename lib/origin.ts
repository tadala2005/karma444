export function sameOrigin(req: Request): boolean {
  try {
    if(process.env.NODE_ENV==='production'&&!process.env.NEXT_PUBLIC_APP_URL)return false;
    const expected = new URL(process.env.NEXT_PUBLIC_APP_URL || req.url).origin;
    return req.headers.get('origin') === expected;
  } catch { return false; }
}
