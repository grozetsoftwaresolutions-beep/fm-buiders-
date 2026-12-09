import { NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== 'production';
  const csp = [
    "default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'none'", "form-action 'self'",
    "img-src 'self' data:", "font-src 'self'",
    ...(['/', '/about'].includes(request.nextUrl.pathname) ? ["frame-src https://www.youtube-nocookie.com"] : []),
    "script-src 'self' 'nonce-" + nonce + "'" + (dev ? " 'unsafe-eval'" : ''),
    "style-src 'self' 'unsafe-inline'", "connect-src 'self'" + (dev ? ' ws: wss:' : ''),
  ].join('; ');
  const headers = new Headers(request.headers);
  headers.set('Content-Security-Policy', csp);
  headers.set('x-fm-nonce', nonce);
  const response = NextResponse.next({request:{headers}});
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (request.nextUrl.protocol === 'https:') response.headers.set('Strict-Transport-Security', 'max-age=31536000');
  if (process.env.PUBLIC_INDEXING !== 'true' || request.nextUrl.pathname.startsWith('/admin') || request.nextUrl.pathname.startsWith('/api')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
}
export const config = {matcher: ['/((?!_next/static|_next/image|images/).*)']};
