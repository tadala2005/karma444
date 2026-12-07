import {NextResponse,type NextRequest} from 'next/server';
export function middleware(req:NextRequest){
 const nonce=btoa(crypto.randomUUID());
 const dev=process.env.NODE_ENV!=='production';
 const policy=["default-src 'self'",`script-src 'self' 'nonce-${nonce}' https://challenges.cloudflare.com${dev?" 'unsafe-eval'":""}`,"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","img-src 'self' data: blob: https:","font-src 'self' data: https://fonts.gstatic.com","connect-src 'self' https://challenges.cloudflare.com https://*.sentry.io https://*.ingest.sentry.io"+(dev?' ws: http://localhost:*':''),"frame-src https://challenges.cloudflare.com https://open.spotify.com https://www.youtube-nocookie.com https://embed.music.apple.com https://w.soundcloud.com","object-src 'none'","base-uri 'self'","form-action 'self'","frame-ancestors 'none'","worker-src 'self' blob:",...(dev?[]:['upgrade-insecure-requests'])].join('; ');
 const headers=new Headers(req.headers);headers.set('x-nonce',nonce);headers.set('Content-Security-Policy',policy);
 const res=NextResponse.next({request:{headers}});res.headers.set('Content-Security-Policy',policy);return res;
}
export const config={matcher:['/((?!api/|_next/|favicon.ico|brand/|icon.svg|manifest.webmanifest|sw.js|offline.html|robots.txt|sitemap.xml).*)']};
