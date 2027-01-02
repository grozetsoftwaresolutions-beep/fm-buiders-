import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {PGLiteSocketServer} from '@electric-sql/pglite-socket';
import {afterAll,beforeAll,test} from 'vitest';
import {db} from '../src/lib/db';
import {submitLead} from '../src/lib/intake';
import {cleanup,drainOutbox} from '../src/lib/jobs';
import {readRequest,HttpError} from '../src/lib/http';
import {changeRate} from '../src/lib/admin';
import {residentialPlanningRates} from '../src/lib/planning-rates';

let pg:PGlite;
let socket:PGLiteSocketServer;
let connected=false;
const now=Date.now();
beforeAll(async()=>{
  pg=await PGlite.create();
  const migrations=new URL('../migrations/',import.meta.url);
  for(const name of (await readdir(migrations)).filter(x=>x.endsWith('.sql')).sort())await pg.exec(await readFile(new URL(name,migrations),'utf8'));
  socket=new PGLiteSocketServer({db:pg,port:0,host:'127.0.0.1'});
  await socket.start();
  process.env.DATABASE_URL='postgres://postgres:postgres@'+socket.getServerConn()+'/postgres';
  process.env.TEST_DB_SINGLE_CONNECTION='true';
  process.env.APP_ORIGIN='http://127.0.0.1:3210';
  process.env.LIVE_INTAKE='false';
  connected=true;
});
afterAll(async()=>{
  if(connected)await db().end();
  if(socket)await socket.stop();
  if(pg)await pg.close();
});

test('persists one retry-safe enquiry and keeps it during outbox failure and recovery',async()=>{
  const sql=db();
  const data={name:'Synthetic QA',phone:'+12025550101',locality:'Fixture village',type:'SERVICE',consent:true,key:randomUUID()};
  const first=await submitLead(data);
  const retry=await submitLead(data);
  assert.ok('reference' in first);
  assert.deepEqual(retry,first);
  const [lead]=await sql`SELECT id,phone,locality,consent_version FROM leads WHERE submission_key=${data.key}`;
  assert.equal(lead.phone,data.phone);
  assert.equal(lead.locality,data.locality);
  assert.equal(lead.consent_version,'local-preview-v1');
  const [queued]=await sql`SELECT id,state FROM outbox WHERE lead_id=${lead.id}`;
  assert.equal(queued.state,'QUEUED');
  assert.deepEqual(await drainOutbox(async()=>{throw new Error('Mock provider unavailable');}),{sent:0,failed:1});
  const [failed]=await sql`SELECT state,attempts FROM outbox WHERE id=${queued.id}`;
  assert.equal(failed.state,'QUEUED');
  assert.equal(failed.attempts,1);
  await sql`UPDATE outbox SET next_try=now()-interval '1 second' WHERE id=${queued.id}`;
  assert.deepEqual(await drainOutbox(async event=>assert.equal(event.lead_id,lead.id)),{sent:1,failed:0});
  const [sent]=await sql`SELECT state,attempts FROM outbox WHERE id=${queued.id}`;
  assert.equal(sent.state,'SENT');
  assert.equal(sent.attempts,2);
  assert.equal((await sql`SELECT id FROM leads WHERE id=${lead.id}`).length,1);

  process.env.RETENTION_DAYS_LEADS='3';
  await sql`UPDATE leads SET created_at=${new Date(now-5*86400000)},status='ARCHIVED' WHERE id=${lead.id}`;
  const found=await cleanup();
  assert.equal(found.leads,1);
  assert.equal((await sql`SELECT 1 FROM outbox WHERE lead_id=${lead.id}`).length,0);
});

test('rejects oversized upload streams with or without content length',async()=>{
  await assert.rejects(()=>readRequest(new Request('http://localhost',{method:'POST',body:'abc',headers:{'content-length':'9'}}),4),err=>err instanceof HttpError&&err.status===413);
  await assert.rejects(()=>readRequest(new Request('http://localhost',{method:'POST',body:'12345'}),4),err=>err instanceof HttpError&&err.status===413);
  assert.equal((await readRequest(new Request('http://localhost',{method:'POST',body:'abc'}),4)).toString(),'abc');
});

test('suspends active residential rate and publishes updated material specs',async()=>{
  const sql=db();
  const [staff]=await sql`INSERT INTO staff(email,role,password_hash,active)
    VALUES ('owner@test.local','OWNER','hash',true) RETURNING id`;
  const actor={id:String(staff.id),role:'OWNER' as const,email:'owner@test.local'};
  const first=await changeRate(actor,{
    action:'publish',
    family:'residential',
    config:residentialPlanningRates,
    effective:new Date(Date.now()-120_000).toISOString(),
    expires:null,
    approved:true,
  });
  assert.ok('id' in first);
  const suspended=await changeRate(actor,{
    action:'suspend',
    family:'residential',
    id:first.id,
    revision:first.revision,
  });
  assert.ok('id' in suspended);
  assert.equal(suspended.id,first.id);
  const nextConfig={
    ...residentialPlanningRates,
    specs:[...residentialPlanningRates.specs,{id:'tileeeee',group:'Structure & Masonry',name:'tileeeee'}],
  };
  const second=await changeRate(actor,{
    action:'publish',
    family:'residential',
    config:nextConfig,
    effective:new Date(Date.now()-60_000).toISOString(),
    expires:null,
    approved:true,
  });
  assert.ok('id' in second && second.id);
});

test('persists calculator enquiries even when LIVE_INTAKE is false on hosted origins',async()=>{
  const prevOrigin=process.env.APP_ORIGIN;
  const prevIntake=process.env.LIVE_INTAKE;
  process.env.APP_ORIGIN='https://myfmbuilders.site';
  process.env.LIVE_INTAKE='false';
  try {
    const sql=db();
    const [rateRow]=await sql`SELECT id,config FROM rate_versions WHERE family='residential' AND published_at IS NOT NULL AND suspended_at IS NULL LIMIT 1`;
    const {digest,secretToken}=await import('../src/lib/http');
    const {estimateReport}=await import('../src/lib/estimate');
    const token=secretToken();
    const report=estimateReport({unit:'sqft',floors:['1200','1200'],tier:'standard',extras:[]},rateRow.config);
    await sql`INSERT INTO estimates(rate_id,inputs,report,token_hash,expires_at)
      VALUES (${rateRow.id},${sql.json({unit:'sqft',floors:['1200','1200'],tier:'standard',extras:[]})},${sql.json(report)},${digest(token)},now()+interval '24 hours')`;
    const key=randomUUID();
    const res=await submitLead({
      key,
      type:'ESTIMATE',
      source:'calculator',
      name:'Test Client',
      phone:'9876543210',
      locality:'Thanjavur',
      area:'2400',
      notes:'',
      estimateToken:token,
      consent:true,
    });
    assert.ok('reference' in res);
    const [lead]=await sql`SELECT name,source,locality,type,estimate_id FROM leads WHERE submission_key=${key}`;
    assert.equal(lead.name,'Test Client');
    assert.equal(lead.source,'calculator');
    assert.equal(lead.type,'ESTIMATE');
    assert.ok(lead.estimate_id);
  } finally {
    process.env.APP_ORIGIN=prevOrigin;
    process.env.LIVE_INTAKE=prevIntake;
  }
});
