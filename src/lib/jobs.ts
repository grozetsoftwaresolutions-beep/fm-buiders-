import {randomUUID} from 'node:crypto';
import {audit,db} from './db';
import {origin} from './http';
import {remove,variantKey,type Asset} from './storage';

type Notify = (event:{id:string;lead_id:string})=>Promise<void>;
async function sendNotification(event:{id:string;lead_id:string}) {
  const key=process.env.RESEND_API_KEY;
  const from=process.env.NOTIFICATION_FROM;
  const to=process.env.NOTIFICATION_TO;
  if (!key||!from||!to)throw new Error('Notification provider settings are missing');
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'fm-lead-'+event.id},
    body:JSON.stringify({from,to:[to],subject:'New FM Builders enquiry',text:'A new enquiry is available in the private workspace. '+new URL('/admin/enquiries/'+event.lead_id,origin()).href}),
    signal:AbortSignal.timeout(10000),
  });
  if(!response.ok)throw new Error('Notification provider refused the request');
}
export async function drainOutbox(notify:Notify=sendNotification) {
  const lease=randomUUID();
  const sql=db();
  await sql`UPDATE outbox SET state='DEAD',lease=NULL WHERE state='RUNNING' AND next_try<=now() AND attempts>=5`;
  const rows=await sql<{id:string;lead_id:string;attempts:number}[]>`UPDATE outbox AS o
    SET state='RUNNING',next_try=now()+interval '5 minutes',attempts=o.attempts+1,lease=${lease}
    FROM (SELECT id FROM outbox WHERE state IN ('QUEUED','RUNNING') AND next_try<=now() AND attempts<5
      ORDER BY next_try,id LIMIT 20 FOR UPDATE SKIP LOCKED) due
    WHERE o.id=due.id RETURNING o.id,o.lead_id,o.attempts`;
  let sent=0;
  let failed=0;
  for (const row of rows) {
    try {
      await notify(row);
      await sql`UPDATE outbox SET state='SENT',sent_at=now(),lease=NULL WHERE id=${row.id} AND lease=${lease}`;
      sent++;
    } catch {
      await sql`UPDATE outbox SET state=${row.attempts>=5?'DEAD':'QUEUED'},next_try=now()+${Math.pow(2,row.attempts)}*interval '1 minute',lease=NULL
        WHERE id=${row.id} AND lease=${lease}`;
      failed++;
    }
  }
  return {sent,failed};
}
const configuredDays=(input:string|undefined) => {
  const n=Number(input);
  return Number.isInteger(n)&&n>=1&&n<=3650?n:null;
};
export async function cleanup() {
  const sql=db();
  const leadDays=configuredDays(process.env.RETENTION_DAYS_LEADS);
  const applicationDays=configuredDays(process.env.RETENTION_DAYS_APPLICATIONS);
  const summary=await sql.begin(async tx=>{
    await tx`DELETE FROM rate_limits WHERE until<now()-interval '1 day'`;
    await tx`DELETE FROM sessions WHERE expires_at<now()`;
    await tx`DELETE FROM invites WHERE expires_at<now()-interval '1 day'`;
    const leads=leadDays?await tx`DELETE FROM leads WHERE id IN (SELECT id FROM leads WHERE created_at<now()-${leadDays}*interval '1 day' AND status='ARCHIVED' LIMIT 100) RETURNING id`:[];
    const applications=applicationDays?await tx`DELETE FROM applications WHERE id IN (SELECT id FROM applications WHERE created_at<now()-${applicationDays}*interval '1 day' AND status='ARCHIVED' LIMIT 100) RETURNING media_id`:[];
    if(applications.length)await tx`UPDATE media SET state='ARCHIVED',archived_at=now() WHERE id IN ${tx(applications.map(r=>r.media_id))}`;
    const estimates=await tx`DELETE FROM estimates e WHERE e.id IN (SELECT id FROM estimates x WHERE expires_at<now()-interval '1 day' AND NOT EXISTS(SELECT 1 FROM leads l WHERE l.estimate_id=x.id) LIMIT 500) RETURNING id`;
    await tx`UPDATE media m SET state='ARCHIVED',archived_at=now() WHERE removed_at IS NULL AND archived_at IS NULL
      AND created_at<now()-interval '1 day' AND (state='PENDING' OR (kind='RESUME' AND NOT EXISTS(SELECT 1 FROM applications a WHERE a.media_id=m.id)))`;
    if(leads.length||applications.length)await audit(tx,null,'retention-cleanup','privacy','scheduled',{leads:leads.length,applications:applications.length});
    return {leads:leads.length,applications:applications.length,estimates:estimates.length};
  });
  const items=await sql<Asset[]>`SELECT m.* FROM media m WHERE removed_at IS NULL AND archived_at<now()-interval '1 day'
    AND NOT EXISTS(SELECT 1 FROM applications WHERE media_id=m.id)
    AND NOT EXISTS(SELECT 1 FROM content c WHERE c.archived_at IS NULL AND
      (c.draft->'images' ? m.id::text OR c.published->'images' ? m.id::text OR c.draft->>'logo'=m.id::text OR c.published->>'logo'=m.id::text OR c.draft->>'portrait'=m.id::text OR c.published->>'portrait'=m.id::text))
    ORDER BY archived_at LIMIT 24`;
  let removed=0;
  let pending=0;
  for(const item of items){
    try {
      if(item.kind==='IMAGE')for(const width of item.metadata.widths??[480,768,1200,1800])await remove('MEDIA',variantKey(item.object_key,width));
      else await remove('QUARANTINE',item.object_key);
      await sql`UPDATE media SET removed_at=now() WHERE id=${item.id} AND archived_at IS NOT NULL`;
      removed++;
    }catch{pending++;}
  }
  return {...summary,objectsRemoved:removed,objectsPending:pending};
}
