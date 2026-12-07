import { readdir, readFile } from 'node:fs/promises';
import postgres from 'postgres';

const connection = process.env.DIRECT_DATABASE_URL;
if (!connection) throw new Error('DIRECT_DATABASE_URL is required');
const db = postgres(connection, {max:1});
try {
  await db.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(759741)`;
    await tx`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())`;
    const dir = new URL('../migrations/', import.meta.url);
    for (const name of (await readdir(dir)).filter(name => /^\d+.*\.sql$/.test(name)).sort()) {
      const [existing] = await tx`SELECT 1 FROM schema_migrations WHERE name=${name}`;
      if (existing) continue;
      await tx.unsafe(await readFile(new URL(name, dir), 'utf8'));
      await tx`INSERT INTO schema_migrations(name) VALUES (${name})`;
      console.log('Applied', name);
    }
  });
} finally { await db.end(); }
