import { readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { hash } from '@node-rs/argon2';

const port=Number(process.env.FM_TEST_DB_PORT||55439);
const db=await PGlite.create(process.env.FM_TEST_DB_DIR||undefined);
const migrations=new URL('../migrations/',import.meta.url);
await db.exec('CREATE TABLE IF NOT EXISTS test_migrations(name text PRIMARY KEY)');
for(const migration of (await readdir(migrations)).filter(x=>x.endsWith('.sql')).sort()){
  const existing=await db.query('SELECT 1 FROM test_migrations WHERE name=$1',[migration]);
  if(existing.rows.length)continue;
  await db.exec(await readFile(new URL(migration,migrations),'utf8'));
  await db.query('INSERT INTO test_migrations(name) VALUES ($1)',[migration]);
}
const owner=process.env.FM_TEST_OWNER||'owner@example.test';
const password=process.env.FM_TEST_PASSWORD||'local-fixture-only-previously-unused';
await db.query('INSERT INTO staff(id,email,password_hash,role) VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING',
  [randomUUID(),owner,await hash(password),'OWNER']);
const server=new PGLiteSocketServer({db,host:'127.0.0.1',port,maxConnections:4});
await server.start();
console.log('Isolated PostgreSQL test database ready on 127.0.0.1:'+port);
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{
  await server.stop();
  await db.close();
  process.exit(0);
});
