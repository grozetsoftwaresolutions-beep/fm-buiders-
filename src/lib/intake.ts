import { z } from 'zod';
import { db, hasDb } from './db';
import { digest, HttpError } from './http';
import { company, entry, intakeEnabled, policyVersion } from './content';
import { leadSchema, phone } from './content-schema';
import { services } from './brochure';
import { activeRate } from './rates';
import { families, type Report } from './estimate';

export type Snapshot = {id:string; rate_id:string; report:Report; created_at:Date; expires_at:Date; effective_at:Date; rate_expires_at:Date|null};
export async function snapshot(token:string,reference?:string) {
  if (!/^[\w-]{43}$/.test(token)) throw new HttpError(404,'Estimate not found.');
  const [row]=await db()<Snapshot[]>`SELECT e.id,e.rate_id,e.report,e.created_at,e.expires_at,r.effective_at,r.expires_at AS rate_expires_at
    FROM estimates e JOIN rate_versions r ON e.rate_id=r.id
    WHERE e.token_hash=${digest(token)} AND e.expires_at>now() AND (${reference??null}::uuid IS NULL OR e.id=${reference??null}::uuid)`;
  if (!row) throw new HttpError(404,'This estimate is unavailable or has expired.');
  return row;
}

export async function submitLead(raw:unknown) {
  const isCalculator = typeof raw==='object' && raw!==null && 'source' in raw && (raw as {source?:unknown}).source==='calculator';
  if (!isCalculator && !await intakeEnabled()) throw new HttpError(503,'Online enquiries are currently unavailable.');
  if (isCalculator && !hasDb()) throw new HttpError(503,'Online enquiries are currently unavailable.');
  const parsed=leadSchema.safeParse(raw);
  if (!parsed.success) return {errors:z.flattenError(parsed.error).fieldErrors};
  const v=parsed.data;
  const signature=digest(JSON.stringify(v));
  const sql=db();
  const [retry]=await sql`SELECT reference,submission_hash FROM leads WHERE submission_key=${v.key}`;
  if(retry) {
    if (retry.submission_hash!==signature) throw new HttpError(409,'This submission changed. Start a new enquiry.');
    return {reference:retry.reference as string};
  }
  const settings=await company();
  if ((v.type==='JV' && (!settings.jv || !await entry('page','joint-venture'))) || (v.type==='REFERRAL' && (!settings.referral || !await entry('page','referral')))) throw new HttpError(404,'This form is unavailable.');
  if(v.service && !services.some(s=>s.slug===v.service)) throw new HttpError(400,'Select a valid service.');
  if(v.project && !await entry('project',v.project)) throw new HttpError(400,'This project is unavailable.');
  if (v.tier || v.rateId) {
    const versions=await Promise.all(families.map(active=>activeRate(active)));
    if (!versions.some(active=>active && active.id===v.rateId && (active.family!=='commercial' || settings.commercial) && active.config.tiers.some(t=>t.id===v.tier))) throw new HttpError(409,'The package has changed. Open pricing and select it again.');
  }
  const estimate=v.estimateToken ? await snapshot(v.estimateToken) : null;
  const consent=(await policyVersion()) || (isCalculator ? 'calculator-v1' : null);
  if(!consent) throw new HttpError(503,'The privacy policy is unavailable.');
  const context={
    ...(v.service?{service:v.service}:{}),...(v.project?{project:v.project}:{}),
    ...(v.tier?{tier:v.tier,version:v.rateId}:{}),...(v.type==='JV'?{access:v.access??'',ownership:v.ownership??''}:{}),
    ...(v.type==='REFERRAL'?{referredName:v.referredName!,referredPhone:phone(v.referredPhone!)!,permission:true}:{}),
  };
  return sql.begin(async tx=>{
    const matching=v.type==='REFERRAL'?phone(v.referredPhone!)!:v.phone;
    await tx`SELECT pg_advisory_xact_lock(hashtext(${matching}))`;
    const [previous]=await tx`SELECT id FROM leads WHERE
      (${v.type}='REFERRAL' AND type='REFERRAL' AND context->>'referredPhone'=${matching}
       OR ${v.type}<>'REFERRAL' AND phone=${matching})
      AND created_at>now()-interval '30 days' ORDER BY created_at DESC LIMIT 1`;
    const [row]=await tx`INSERT INTO leads(type,name,phone,locality,email,area,notes,context,source,consent_version,marketing,estimate_id,submission_key,submission_hash,duplicate_of)
      VALUES (${v.type},${v.name},${v.phone},${v.locality||null},${v.email||null},${v.area||null},${v.notes||null},${tx.json(context)},${v.source},${consent},${v.marketing},${estimate?.id??null},${v.key},${signature},${previous?.id??null})
      ON CONFLICT(submission_key) DO NOTHING RETURNING id,reference`;
    if (!row) {
      const [existing]=await tx`SELECT reference,submission_hash FROM leads WHERE submission_key=${v.key}`;
      if (existing.submission_hash!==signature) throw new HttpError(409,'This submission changed. Start a new enquiry.');
      return {reference:existing.reference as string};
    }
    await tx`INSERT INTO outbox(lead_id) VALUES (${row.id})`;
    return {reference:row.reference as string};
  });
}
