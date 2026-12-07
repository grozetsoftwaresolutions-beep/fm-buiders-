import postgres from 'postgres';
import {access} from 'node:fs/promises';

const {APP_ORIGIN,DATABASE_URL,R2_ENDPOINT,CLAMAV_HOST,JOB_SECRET,NOTIFICATION_FROM,NOTIFICATION_TO,RESEND_API_KEY}=process.env;
const problems=[];
let app;
try { app=new URL(APP_ORIGIN); } catch { problems.push('Set APP_ORIGIN to the approved HTTPS origin.'); }
if(app&&(app.protocol!=='https:'||app.origin!==APP_ORIGIN))problems.push('APP_ORIGIN must be the approved HTTPS origin without a trailing slash.');
if(!DATABASE_URL)problems.push('Set the pooled Neon runtime connection.');
if(!R2_ENDPOINT || !['R2_MEDIA_BUCKET','R2_QUARANTINE_BUCKET','R2_MEDIA_ACCESS_KEY_ID','R2_MEDIA_SECRET_ACCESS_KEY','R2_RESUME_ACCESS_KEY_ID','R2_RESUME_SECRET_ACCESS_KEY'].every(key=>process.env[key]))problems.push('Set the isolated Cloudflare R2 buckets and credentials.');
if(!CLAMAV_HOST)problems.push('Set the private file scanner endpoint.');
if(!JOB_SECRET||JOB_SECRET.length<32)problems.push('Set a high-entropy maintenance secret.');
if(!NOTIFICATION_FROM||!NOTIFICATION_TO||!RESEND_API_KEY)problems.push('Set approved notification sender, recipient and provider credentials.');
for(const key of ['RETENTION_DAYS_LEADS','RETENTION_DAYS_APPLICATIONS'])if(!/^\d{1,4}$/.test(process.env[key]??'')||Number(process.env[key])<1||Number(process.env[key])>3650)problems.push('Set approved '+key+'.');
if(DATABASE_URL){
  const sql=postgres(DATABASE_URL,{max:1,connect_timeout:8,prepare:false});
  try {
    const [owner]=await sql`SELECT 1 FROM staff WHERE role='OWNER' AND active AND password_hash IS NOT NULL`;
    if(!owner)problems.push('Bootstrap the approved owner.');
    const [settings]=await sql`SELECT published FROM content WHERE kind='company' AND slug='company' AND archived_at IS NULL`;
    const c=settings?.published;
    if(!c?.approved||(!c?.phone&&!c?.email))problems.push('Publish verified company contact details.');
    for (const [name,field,path] of [['logo','logo','fm-builders-logo.svg'],['portrait','portrait','farith-ahamed-1120.webp']]) {
      if(c?.[field])continue;
      try { await access(new URL('../public/images/'+path,import.meta.url)); }
      catch { problems.push('Supply the company '+name+' through Company settings or restore the bundled artwork.'); }
    }
    const legal=await sql`SELECT slug FROM content WHERE kind='legal' AND archived_at IS NULL AND published IS NOT NULL AND coalesce(published->>'policyVersion','')<>''`;
    for(const slug of ['privacy','terms','estimate-disclaimer'])if(!legal.some(row=>row.slug===slug))problems.push('Publish the reviewed '+slug+' document.');
  } catch {problems.push('The runtime database schema or connection could not be verified.');}
  finally {await sql.end();}
}
if(problems.length){
  for(const problem of problems)console.error(problem);
  process.exitCode=1;
}else console.log('Configuration and content gates passed. Complete the live smoke tests and approval checklist before release.');
