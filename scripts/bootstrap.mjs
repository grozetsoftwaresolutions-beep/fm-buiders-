import postgres from 'postgres';
import { hash } from '@node-rs/argon2';
const {DATABASE_URL, OWNER_EMAIL, OWNER_PASSWORD} = process.env;
if (!DATABASE_URL || !OWNER_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(OWNER_EMAIL) || !OWNER_PASSWORD || OWNER_PASSWORD.length < 16 || OWNER_PASSWORD.length > 128) {
  throw new Error('Set DATABASE_URL, OWNER_EMAIL and a unique 16–128 character OWNER_PASSWORD through your secret store.');
}
const db = postgres(DATABASE_URL, {max:1});
try {
  const password = await hash(OWNER_PASSWORD);
  await db.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(759742)`;
    const [owner] = await tx`SELECT 1 FROM staff WHERE role='OWNER'`;
    if (owner) throw new Error('Owner already initialized');
    await tx`INSERT INTO staff(email,password_hash,role) VALUES (${OWNER_EMAIL.toLowerCase()},${password},'OWNER')`;
    await tx`INSERT INTO audit(action,entity,entity_id) VALUES ('bootstrap','staff','owner')`;
  });
  console.log('Owner initialized. Remove the bootstrap password from the environment.');
} finally { await db.end(); }
