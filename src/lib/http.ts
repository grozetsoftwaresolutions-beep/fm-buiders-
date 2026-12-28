import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { db } from './db';

export const digest = (text: string) => createHash('sha256').update(text).digest('hex');
export const secretToken = () => randomBytes(32).toString('base64url');
export const opaque = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;
export const origin = () => process.env.APP_ORIGIN || 'http://localhost:3000';
export const publicOrigin = () => {
  const configured = process.env.APP_ORIGIN;
  if (configured && !configured.includes('localhost') && !configured.includes('127.0.0.1') && !configured.includes('.workers.dev')) {
    return configured;
  }
  return process.env.PUBLIC_SITE_URL || 'https://myfmbuilders.site';
};
export function isProductionSiteHost(hostHeader: string | null): boolean {
  const host = (hostHeader || '').split(',')[0].trim().toLowerCase().split(':')[0];
  return host === 'myfmbuilders.site' || host === 'www.myfmbuilders.site';
}
const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const privateHeaders = {'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow'};
export const reply = (data: unknown, status = 200) => Response.json(data, {status, headers: privateHeaders});

export async function handle(fn: () => Promise<Response>) {
  try { return await fn(); }
  catch (error) {
    if (error instanceof HttpError) return reply({error: error.message}, error.status);
    const id = randomUUID();
    const code=typeof error==='object' && error!==null && 'code' in error && typeof error.code==='string' && /^[A-Z0-9_]{1,40}$/.test(error.code) ? error.code : '';
    console.error('Request failed', id, error instanceof Error ? error.name : 'Unknown', code);
    return reply({error: 'The request could not be completed. Please try again.', reference: id}, 503);
  }
}

export function sameOrigin(request: Request) {
  const configured = new URL(origin());
  const supplied = request.headers.get('origin');
  if (supplied === configured.origin) return;

  const local = supplied ? URL.parse(supplied) : null;
  if (configured.protocol === 'http:' && loopbackHosts.has(configured.hostname) &&
      local?.protocol === 'http:' && loopbackHosts.has(local.hostname) &&
      supplied === local.origin && request.headers.get('host') === local.host &&
      (process.env.NODE_ENV === 'development' || local.port === configured.port)) return;

  const requestHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    URL.parse(request.url)?.host ||
    ''
  ).split(',')[0].trim().toLowerCase();
  if (local?.protocol === 'https:' && supplied === local.origin && requestHost &&
      local.host.toLowerCase() === requestHost &&
      (local.hostname === 'myfmbuilders.site' ||
        local.hostname === 'www.myfmbuilders.site' ||
        local.hostname.endsWith('.workers.dev'))) return;

  throw new HttpError(403, 'Request origin could not be verified.');
}

export async function readRequest(request: Request, max = 128_000) {
  if (Number(request.headers.get('content-length')) > max) throw new HttpError(413, 'The request is too large.');
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, 'A request body is required.');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      size += item.value.byteLength;
      if (size > max) {
        await reader.cancel();
        throw new HttpError(413, 'The request is too large.');
      }
      chunks.push(item.value);
    }
  } finally { reader.releaseLock(); }
  return Buffer.concat(chunks);
}

export async function json(request: Request, max?: number): Promise<unknown> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'Expected JSON.');
  const body = await readRequest(request, max);
  try { return JSON.parse(body.toString('utf8')); }
  catch { throw new HttpError(400, 'Invalid request body.'); }
}

export async function multipart(request: Request, max: number) {
  const type = request.headers.get('content-type');
  if (!type?.startsWith('multipart/form-data;')) throw new HttpError(415, 'Expected a file upload.');
  const body = await readRequest(request, max);
  try { return await new Response(new Uint8Array(body), {headers: {'Content-Type': type}}).formData(); }
  catch { throw new HttpError(400, 'Invalid file upload.'); }
}

export async function limit(request: Request, action: string, maximum: number, seconds: number, subject?: string) {
  // Set X-Real-IP at the trusted ingress. Strip the incoming client value before forwarding.
  const source = request.headers.get('x-real-ip') ?? 'shared';
  const key = digest(action + ':' + (subject ?? source));
  const [row] = await db()`INSERT INTO rate_limits(key,counter,until) VALUES (${key},1,now()+${seconds}*interval '1 second')
    ON CONFLICT(key) DO UPDATE SET
      counter=CASE WHEN rate_limits.until<=now() THEN 1 ELSE least(rate_limits.counter+1,1000000) END,
      until=CASE WHEN rate_limits.until<=now() THEN excluded.until ELSE rate_limits.until END RETURNING counter`;
  if (row.counter > maximum) throw new HttpError(429, 'Too many requests. Please try again later.');
}
