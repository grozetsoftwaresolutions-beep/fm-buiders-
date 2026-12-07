import { cookies } from 'next/headers';
import { db, hasDb } from './db';
import { digest, HttpError, origin } from './http';
import { permits, type Permission, type Role } from './policy';

export type Actor = { id: string; email: string; role: Role };
export const cookieName = () => new URL(origin()).protocol === 'https:' ? '__Host-fm_admin' : 'fm_admin';
export const sessionCookie = () => ({
  httpOnly: true, sameSite: 'lax' as const, secure: new URL(origin()).protocol === 'https:', path: '/', maxAge: 8 * 3600,
});

export async function actor(): Promise<Actor | null> {
  const token = (await cookies()).get(cookieName())?.value;
  if (!token || !/^[\w-]{43}$/.test(token) || !hasDb()) return null;
  const [staff] = await db()<Actor[]>`SELECT staff.id, staff.email, staff.role FROM sessions
    JOIN staff ON sessions.staff_id=staff.id WHERE token_hash=${digest(token)} AND expires_at>now() AND staff.active`;
  return staff ?? null;
}

export function allow(user: Actor, permission: Permission) {
  if (!permits(user.role, permission)) throw new HttpError(403, 'You do not have permission for this action.');
}

export async function requireActor(permission?: Permission) {
  const user = await actor();
  if (!user) throw new HttpError(401, 'Sign in to continue.');
  if (permission) allow(user, permission);
  return user;
}
