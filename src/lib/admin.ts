import {z} from 'zod';
import {hash,verify} from '@node-rs/argon2';
import {db,audit,hasDb} from './db';
import {allow,type Actor} from './auth';
import {catalogSchema,estimateReport,families,inputSchema} from './estimate';
import {activeRate,type Rate} from './rates';
import {appStatuses,companySchema,contentSchema,dateOnly,kinds,leadStatuses,movableKinds,phone,slugSchema,type Company,type Kind} from './content-schema';
import {digest,HttpError,secretToken} from './http';
import {roles} from './policy';

export const entryPermission=(kind:Kind)=>kind==='company'?'company':kind==='job'?'jobs':'content';
function parse<T>(schema:z.ZodType<T>,value:unknown):T {
  const result=schema.safeParse(value);
  if(!result.success)throw new HttpError(422,result.error.issues.map(i=>(i.path.join('.')?i.path.join('.')+': ':'')+i.message).slice(0,7).join(' '));
  return result.data;
}
const idRevision={id:z.uuid().optional(),revision:z.number().int().positive().optional()};
const contentCommand=z.object({...idRevision,kind:z.enum(kinds),slug:slugSchema,action:z.enum(['save','publish','unpublish','archive']),data:z.unknown()});
const rateCommand=z.object({...idRevision,family:z.enum(families),action:z.enum(['save','preview','publish','suspend']),
  config:z.unknown().optional(),effective:z.iso.datetime({offset:true}).optional(),expires:z.iso.datetime({offset:true}).nullable().optional(),approved:z.boolean().optional(),input:z.unknown().optional()});

export async function changeContent(user:Actor,value:unknown) {
  const cmd=parse(contentCommand,value);
  allow(user,entryPermission(cmd.kind));
  if(cmd.action!=='save')allow(user,'publish');
  const data=cmd.kind==='company'?parse(companySchema,cmd.data):parse(contentSchema,cmd.data);
  if(cmd.kind==='company'&&cmd.slug!=='company')throw new HttpError(422,'Use the company settings record.');
  if(cmd.action==='publish'){
    if(!data.approved)throw new HttpError(422,'Confirm the content and permission review before publishing.');
    if('consent' in data){
      if(['project','testimonial'].includes(cmd.kind) && !data.consent)throw new HttpError(422,'Provide a record of publication permission.');
      if(!data.summary && ['project','post','faq','testimonial','job','area'].includes(cmd.kind))throw new HttpError(422,'Add a summary or answer.');
      if(cmd.kind==='job'&&(!data.closing||!data.locality||!data.type||!data.blocks.length))throw new HttpError(422,'Add workplace, job type, closing date and role details.');
      if(cmd.kind==='legal'&&(!data.blocks.length||!data.policyVersion))throw new HttpError(422,'Add policy text and a version.');
      if(data.compareImages&&(cmd.kind!=='service'||!['elevation-design','renovation-repairs'].includes(cmd.slug)||data.images.length<2||!data.consent))throw new HttpError(422,'Approved before-and-after views need two images and documented permission.');
      if(cmd.kind==='area'&&(!data.locality||!data.blocks.length))throw new HttpError(422,'Add a locality and specific local information.');
    }
  }
  return db().begin(async tx=>{
    await tx`SELECT pg_advisory_xact_lock(754290)`;
    const [old]=cmd.id ? await tx`SELECT * FROM content WHERE id=${cmd.id} AND kind=${cmd.kind} FOR UPDATE` : [];
    if(cmd.id && (!old || old.revision!==cmd.revision))throw new HttpError(409,'This item has changed. Reload before saving.');
    const move=Boolean(old&&old.slug!==cmd.slug);
    if(move&&(!movableKinds.includes(cmd.kind)||!['save','publish'].includes(cmd.action)))throw new HttpError(422,'This record uses a fixed slug.');
    if(move&&old.published_at&&cmd.action!=='publish')throw new HttpError(422,'Publish the approved revision to change a live URL.');
    if(move)allow(user,'publish');
    if(move||!old){
      const [conflict]=await tx`SELECT id FROM content WHERE kind=${cmd.kind} AND slug=${cmd.slug} UNION ALL
        SELECT content_id FROM content_aliases WHERE kind=${cmd.kind} AND slug=${cmd.slug} AND content_id<>coalesce(${old?.id??null}::uuid,'00000000-0000-0000-0000-000000000000') LIMIT 1`;
      if(conflict)throw new HttpError(409,'This slug is already in use.');
    }
    if(move&&old.published_at){
      await tx`DELETE FROM content_aliases WHERE kind=${cmd.kind} AND slug=${cmd.slug} AND content_id=${old.id}`;
      await tx`INSERT INTO content_aliases(kind,slug,content_id) VALUES (${cmd.kind},${old.slug},${old.id}) ON CONFLICT DO NOTHING`;
    }
    if(!old && (cmd.action==='archive'||cmd.action==='unpublish'))throw new HttpError(422,'Save the item first.');
    if(cmd.action==='publish') {
      const ids='images' in data?data.images:[data.logo,data.portrait].filter(Boolean);
      if(ids.length){
        const found=await tx`SELECT id FROM media WHERE id IN ${tx(ids)} AND state='APPROVED' AND kind='IMAGE'`;
        if(found.length!==new Set(ids).size)throw new HttpError(422,'Approve every selected image before publishing.');
      }
      if('category' in data && cmd.kind==='post' && data.category && !(await tx`SELECT 1 FROM content WHERE kind='category' AND slug=${data.category} AND published IS NOT NULL AND archived_at IS NULL`).length)throw new HttpError(422,'Publish the referenced category first.');
      if(cmd.kind==='company'){
        const settings=data as Company;
        for(const [enabled,slug] of [[settings.jv,'joint-venture'],[settings.referral,'referral']] as const){
          if(enabled&&!(await tx`SELECT 1 FROM content WHERE kind='page' AND slug=${slug} AND published IS NOT NULL AND archived_at IS NULL`).length)throw new HttpError(422,'Publish the '+slug+' page before enabling its feature.');
        }
      }
    }
    if((cmd.action==='archive'||cmd.action==='unpublish')&&cmd.kind==='category'&&(await tx`SELECT 1 FROM content WHERE kind='post' AND published->>'category'=${cmd.slug} AND archived_at IS NULL LIMIT 1`).length)throw new HttpError(409,'Move published articles to another category first.');
    const stored=tx.json(data);
    const publish=cmd.action==='publish';
    const [row]=old?await tx`UPDATE content SET slug=${cmd.slug},draft=${stored}, revision=revision+1, updated_at=now(),
      published=CASE WHEN ${publish} THEN ${stored}::jsonb WHEN ${cmd.action==='unpublish'||cmd.action==='archive'} THEN NULL ELSE published END,
      published_at=CASE WHEN ${publish} THEN now() ELSE published_at END,
      archived_at=CASE WHEN ${cmd.action==='archive'} THEN now() WHEN ${publish} THEN NULL ELSE archived_at END
      WHERE id=${old.id} RETURNING id,revision`:await tx`INSERT INTO content(kind,slug,draft,published,published_at)
      VALUES (${cmd.kind},${cmd.slug},${stored},CASE WHEN ${publish} THEN ${stored}::jsonb ELSE NULL END,CASE WHEN ${publish} THEN now() END) RETURNING id,revision`;
    await tx`INSERT INTO content_revisions(content_id,revision,snapshot,actor) VALUES (${row.id},${row.revision},${stored},${user.id})`;
    await audit(tx,user.id,cmd.action,cmd.kind,row.id,{revision:row.revision,slug:cmd.slug});
    return {id:row.id,revision:row.revision};
  });
}

export async function changeRate(user:Actor,value:unknown) {
  allow(user,'rates');
  const cmd=parse(rateCommand,value);
  const config=cmd.action==='suspend'?null:parse(catalogSchema,cmd.config);
  if(cmd.action==='preview'){
    if(!config || cmd.family!=='residential')throw new HttpError(422,'Select a residential draft.');
    try{return {report:estimateReport(parse(inputSchema,cmd.input),config)};}
    catch(error){throw new HttpError(422,error instanceof Error?error.message:'This sample cannot be calculated.');}
  }
  if(cmd.action!=='suspend'&&(!cmd.effective||(cmd.expires&&Date.parse(cmd.expires)<=Date.parse(cmd.effective))))throw new HttpError(422,'Select a valid effective interval.');
  if(cmd.action==='publish'&&!cmd.approved)throw new HttpError(422,'Confirm commercial and engineering approval before publishing.');
  return db().begin(async tx=>{
    await tx`SELECT pg_advisory_xact_lock(hashtext(${'fm-rate-'+cmd.family}))`;
    const [old]=cmd.id?await tx<Rate[]>`SELECT * FROM rate_versions WHERE id=${cmd.id} AND family=${cmd.family} FOR UPDATE`:[];
    if(cmd.id&&(!old || old.revision!==cmd.revision))throw new HttpError(409,'The rate version changed. Reload the rates page.');
    if(cmd.action==='suspend'){
      if(!old?.published_at||old.suspended_at)throw new HttpError(422,'Select a published rate version.');
      await tx`UPDATE rate_versions SET suspended_at=now(),revision=revision+1,updated_at=now() WHERE id=${old.id}`;
      await audit(tx,user.id,'suspend','rates',old.id,{family:cmd.family});
      return {id:old.id,revision:old.revision+1};
    }
    if(old?.published_at)throw new HttpError(409,'Clone the published version to make a new draft.');
    const start=new Date(cmd.effective!);
    const end=cmd.expires ? new Date(cmd.expires) : null;
    const previous=await activeRate(cmd.family,tx);
    const publish=cmd.action==='publish';
    if(publish){
      if(cmd.family==='residential' && !config!.tiers.some(t=>t.eligible&&t.unit==='area'))throw new HttpError(422,'Add at least one eligible area-based residential package.');
      const [clash]=await tx`SELECT id FROM rate_versions WHERE family=${cmd.family} AND published_at IS NOT NULL AND suspended_at IS NULL
        AND (effective_at=${start} OR (effective_at>${start} AND ${end}::timestamptz IS NOT NULL AND effective_at<${end})
          OR (effective_at<${start} AND expires_at IS NOT NULL AND expires_at>${start})) LIMIT 1`;
      if(clash)throw new HttpError(409,'The proposed interval overlaps another published version. Adjust the dates.');
    }
    const stored=tx.json(config!);
    const [row]=old?await tx`UPDATE rate_versions SET config=${stored},effective_at=${start},expires_at=${end},actor=${user.id},revision=revision+1,updated_at=now(),
      published_at=CASE WHEN ${publish} THEN now() ELSE NULL END WHERE id=${old.id} RETURNING id,revision`:
      await tx`INSERT INTO rate_versions(family,config,effective_at,expires_at,actor,published_at)
      VALUES (${cmd.family},${stored},${start},${end},${user.id},CASE WHEN ${publish} THEN now() END) RETURNING id,revision`;
    await audit(tx,user.id,cmd.action,'rates',row.id,{family:cmd.family,oldVersion:previous?.id,
      oldRates:previous?.config.tiers.map(t=>({id:t.id,rate:t.ratePaise})),newRates:config!.tiers.map(t=>({id:t.id,rate:t.ratePaise})),effective:cmd.effective});
    return {id:row.id,revision:row.revision};
  });
}
const leadUpdate=z.object({id:z.uuid(),status:z.enum(leadStatuses),note:z.string().trim().max(2000),followUp:dateOnly.or(z.literal('')),assignee:z.uuid().or(z.literal('')),
  name:z.string().trim().min(2).max(100),phone:z.string().max(30),locality:z.string().trim().max(120),email:z.email().or(z.literal('')),
});
export async function changeLead(user:Actor,value:unknown) {
  allow(user,'leads');
  const v=parse(leadUpdate,value);
  const tel=phone(v.phone);
  if(!tel)throw new HttpError(422,'Enter a valid phone number.');
  return db().begin(async tx=>{
    const [lead]=await tx`SELECT * FROM leads WHERE id=${v.id} FOR UPDATE`;
    if(!lead)throw new HttpError(404,'Enquiry not found.');
    if(lead.type!=='GENERAL'&&v.locality.length<2)throw new HttpError(422,'Enter a project locality.');
    const contactChanged=lead.name!==v.name||lead.phone!==tel||(lead.locality??'')!==v.locality||(lead.email??'')!==v.email;
    if(contactChanged && user.role!=='OWNER')throw new HttpError(403,'Only the owner can correct customer details.');
    if(v.assignee&&!(await tx`SELECT 1 FROM staff WHERE id=${v.assignee} AND active AND role IN ('OWNER','LEAD_MANAGER')`).length)throw new HttpError(422,'Select an active lead assignee.');
    await tx`UPDATE leads SET status=${v.status},follow_up=${v.followUp||null},assignee=${v.assignee||null},
      name=${v.name},phone=${tel},locality=${v.locality||null},email=${v.email||null} WHERE id=${v.id}`;
    if(v.note)await tx`INSERT INTO lead_activity(lead_id,actor,kind,detail) VALUES (${v.id},${user.id},'NOTE',${v.note})`;
    if(lead.status!==v.status)await tx`INSERT INTO lead_activity(lead_id,actor,kind,detail) VALUES (${v.id},${user.id},'STATUS',${lead.status+' → '+v.status})`;
    await audit(tx,user.id,'update','lead',v.id,{status:v.status,contactCorrected:contactChanged});
    return {id:v.id};
  });
}
export async function changeApplication(user:Actor,value:unknown) {
  allow(user,'jobs');
  const v=parse(z.object({id:z.uuid(),status:z.enum(appStatuses)}),value);
  return db().begin(async tx=>{
    const [row]=await tx`UPDATE applications SET status=${v.status} WHERE id=${v.id} RETURNING id`;
    if(!row)throw new HttpError(404,'Application not found.');
    await audit(tx,user.id,'update','application',v.id,{status:v.status});
    return {id:v.id};
  });
}
export async function mediaState(user:Actor,value:unknown) {
  allow(user,'publish');
  const v=parse(z.object({id:z.uuid(),action:z.enum(['approve','archive'])}),value);
  return db().begin(async tx=>{
    await tx`SELECT pg_advisory_xact_lock(754290)`;
    const [asset]=await tx`SELECT * FROM media WHERE id=${v.id} AND kind='IMAGE' FOR UPDATE`;
    if(!asset)throw new HttpError(404,'Image not found.');
    if(v.action==='approve'&&(asset.state!=='CLEAN'||!asset.rights||!asset.alt||!asset.caption))throw new HttpError(422,'An image must be clean and have alt text, a caption and documented rights.');
    if(v.action==='archive'){
      const [usage]=await tx`SELECT id FROM content WHERE archived_at IS NULL AND (
        draft->'images' ? ${v.id} OR published->'images' ? ${v.id} OR draft->>'logo'=${v.id} OR published->>'logo'=${v.id} OR draft->>'portrait'=${v.id} OR published->>'portrait'=${v.id}) LIMIT 1`;
      if(usage)throw new HttpError(409,'Remove the image from all drafts and published content before archiving it.');
    }
    await tx`UPDATE media SET state=${v.action==='approve'?'APPROVED':'ARCHIVED'},archived_at=CASE WHEN ${v.action==='archive'} THEN now() ELSE NULL END WHERE id=${v.id}`;
    await audit(tx,user.id,v.action,'media',v.id);
    return {id:v.id};
  });
}

let dummy:Promise<string>|undefined;
const email=z.email().max(200).transform(v=>v.toLowerCase());
export async function signIn(value:unknown) {
  const v=parse(z.object({email,password:z.string().min(1).max(128)}),value);
  const [staff]=await db()`SELECT id,password_hash,active FROM staff WHERE email=${v.email}`;
  const fallback=staff?.password_hash??await (dummy??=hash(secretToken()));
  const match=await verify(fallback,v.password);
  if(!staff?.active || !staff.password_hash || !match)throw new HttpError(401,'The email or password is incorrect.');
  const token=secretToken();
  await db().begin(async tx=>{
    const [account]=await tx`SELECT active,password_hash FROM staff WHERE id=${staff.id} FOR UPDATE`;
    if(!account?.active || account.password_hash!==staff.password_hash)throw new HttpError(401,'The email or password is incorrect.');
    await tx`INSERT INTO sessions(token_hash,staff_id,expires_at) VALUES (${digest(token)},${staff.id},now()+interval '8 hours')`;
    await audit(tx,staff.id,'sign-in','staff',staff.id);
  });
  return token;
}
export async function redeem(value:unknown) {
  const v=parse(z.object({token:z.string().regex(/^[\w-]{43}$/),password:z.string().min(16).max(128)}),value);
  const key=digest(v.token);
  const password=await hash(v.password);
  await db().begin(async tx=>{
    const [invite]=await tx`UPDATE invites SET used_at=now() WHERE token_hash=${key} AND used_at IS NULL AND expires_at>now() RETURNING staff_id`;
    if(!invite)throw new HttpError(422,'The invitation is invalid or has expired.');
    const [staff]=await tx`UPDATE staff SET password_hash=${password} WHERE id=${invite.staff_id} AND active AND password_hash IS NULL RETURNING id`;
    if(!staff)throw new HttpError(422,'The invitation is unavailable.');
    await audit(tx,staff.id,'accept-invite','staff',staff.id);
  });
}
export async function changeStaff(user:Actor,value:unknown) {
  allow(user,'staff');
  const v=parse(z.discriminatedUnion('action',[
    z.object({action:z.literal('invite'),email,role:z.enum(roles).exclude(['OWNER'])}),
    z.object({action:z.literal('revoke'),id:z.uuid()}),
    z.object({action:z.literal('role'),id:z.uuid(),role:z.enum(roles).exclude(['OWNER'])}),
    z.object({action:z.literal('sessions'),id:z.uuid()}),
  ]),value);
  return db().begin(async tx=>{
    if(v.action==='invite'){
      const token=secretToken();
      const [row]=await tx`INSERT INTO staff(email,role) VALUES (${v.email},${v.role}) ON CONFLICT(email) DO NOTHING RETURNING id`;
      if(!row)throw new HttpError(409,'An account already exists for this email.');
      await tx`INSERT INTO invites(token_hash,staff_id,expires_at) VALUES (${digest(token)},${row.id},now()+interval '24 hours')`;
      await audit(tx,user.id,'invite','staff',row.id,{role:v.role});
      return {token};
    }
    const [staff]=await tx`SELECT id,role FROM staff WHERE id=${v.id} FOR UPDATE`;
    if(!staff||((v.action==='revoke'||v.action==='role')&&staff.role==='OWNER'))throw new HttpError(422,'This account cannot be changed.');
    if(v.action==='revoke'){
      await tx`UPDATE staff SET active=false WHERE id=${v.id}`;
      await tx`UPDATE invites SET used_at=now() WHERE staff_id=${v.id} AND used_at IS NULL`;
    }
    if(v.action==='role')await tx`UPDATE staff SET role=${v.role} WHERE id=${v.id}`;
    await tx`DELETE FROM sessions WHERE staff_id=${v.id}`;
    await audit(tx,user.id,v.action,'staff',v.id,{role:v.action==='role'?v.role:staff.role});
    return {id:v.id};
  });
}
export function windowPage(raw:string) {return /^\d{1,4}$/.test(raw)?Math.max(1,Number(raw)):1;}
export async function selectLeads(user:Actor,filters:{q:string;status:string;type:string;start:string;end:string;service:string;source:string;assignee:string},page:number,size=20) {
  allow(user,'leads');
  if(!hasDb())return [];
  const sql=db();
  const q='%'+filters.q.slice(0,100).replace(/[\\%_]/g,'\\$&')+'%';
  const start=dateOnly.safeParse(filters.start);
  const end=dateOnly.safeParse(filters.end);
  const assignee=z.uuid().safeParse(filters.assignee);
  return sql`SELECT id,reference,name,phone,locality,email,type,status,area,source,created_at,context FROM leads
    WHERE true
    ${filters.q?sql`AND (name ILIKE ${q} OR phone ILIKE ${q} OR phone=${phone(filters.q)??''} OR locality ILIKE ${q})`:sql``}
    ${filters.status?sql`AND status=${filters.status}`:sql``} ${filters.type?sql`AND type=${filters.type}`:sql``}
    ${start.success?sql`AND created_at >= ${start.data}::date`:sql``}
    ${end.success?sql`AND created_at < ${end.data}::date+interval '1 day'`:sql``}
    ${filters.service?sql`AND context->>'service'=${filters.service}`:sql``}
    ${filters.source?sql`AND source=${filters.source}`:sql``}
    ${assignee.success?sql`AND assignee=${assignee.data}`:sql``}
    ORDER BY created_at DESC,id LIMIT ${size} OFFSET ${(page-1)*20}`;
}
export const readLeadFilters=(get:(key:string)=>string)=>({q:get('q'),status:get('status'),type:get('type'),start:get('start'),end:get('end'),service:get('service'),source:get('source'),assignee:get('assignee')});
export function csvCell(value:unknown){
  const raw=value==null?'':String(value);
  const safe=/^[\s\ufeff]*[=+\-@]|^[\t\r\n]/.test(raw)?"'"+raw:raw;
  return '"'+safe.replaceAll('"','""')+'"';
}
