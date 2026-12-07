import { z } from 'zod';
import { db, hasDb } from '@/lib/db';
import { activeRate } from '@/lib/rates';
import { estimateReport, inputSchema } from '@/lib/estimate';
import { digest, handle, HttpError, json, limit, multipart, opaque, privateHeaders, reply, sameOrigin, secretToken } from '@/lib/http';
import { entry, company, intakeEnabled, policyVersion } from '@/lib/content';
import { snapshot, submitLead } from '@/lib/intake';
import { estimatePdf } from '@/lib/pdf';
import { phone, slugSchema } from '@/lib/content-schema';
import { reportLogo, resumeReady, uploadResume } from '@/lib/storage';

type Context = {params:Promise<{action:string}>};
export async function POST(request:Request,{params}:Context) {
  return handle(async ()=>{
    sameOrigin(request);
    const {action}=await params;
    if (!hasDb()) throw new HttpError(503,'This service is temporarily unavailable.');
    if (action==='enquiry') {
      await limit(request,'enquiry',18,3600);
      const result=await submitLead(await json(request,16_000));
      return reply(result,'errors' in result?422:201);
    }
    if (action==='estimate') {
      await limit(request,'estimate',80,3600);
      const data=z.object({version:z.uuid(),input:inputSchema}).safeParse(await json(request,20_000));
      if (!data.success) throw new HttpError(422,'Check the area, package and extras you entered.');
      const payload=data.data;
      const token=secretToken();
      const saved=await db().begin(async tx=>{
        await tx`SELECT pg_advisory_xact_lock_shared(hashtext('fm-rate-residential'))`;
        const version=await activeRate('residential',tx);
        if (!version || payload.version!==version.id) throw new HttpError(409,'Pricing has changed. Refresh the calculator before generating a new estimate.');
        let report;
        try { report=estimateReport(payload.input,version.config); }
        catch(error) {throw new HttpError(422,error instanceof Error?error.message:'Review the selected options.');}
        const [row]=await tx`INSERT INTO estimates(rate_id,inputs,report,token_hash,expires_at)
          VALUES (${version.id},${tx.json(payload.input)},${tx.json(report)},${digest(token)},now()+interval '24 hours')
          RETURNING id,expires_at`;
        return {...row,report,version:version.id,effective:version.effective_at,rateExpires:version.expires_at};
      });
      return reply({...saved,token},201);
    }
    if (action==='pdf') {
      await limit(request,'estimate-pdf',40,3600);
      const data=z.object({id:z.uuid(),token:z.string()}).safeParse(await json(request,4096));
      if (!data.success) throw new HttpError(404,'Estimate not found.');
      const row=await snapshot(data.data.token,data.data.id);
      const brand=await company();
      const pdf=await estimatePdf(row.report,{id:row.id,version:row.rate_id,date:row.created_at,expires:row.expires_at,company:brand.title,contact:[brand.phone,brand.email].filter(Boolean).join(' | '),logo:await reportLogo(brand.logo),rateEffective:row.effective_at,rateExpiry:row.rate_expires_at});
      return new Response(pdf.buffer as ArrayBuffer,{headers:{...privateHeaders,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="fm-builders-estimate.pdf"'}});
    }
    if (action==='application') {
      if (!await intakeEnabled() || !resumeReady()) throw new HttpError(503,'Online applications are currently unavailable.');
      await limit(request,'job-application',10,3600);
      const form=await multipart(request,5*1024*1024+24000);
      const data=z.object({job:slugSchema,name:z.string().trim().min(2).max(100),phone:z.string().max(30),email:z.email().or(z.literal('')),
        experience:z.string().max(100),notes:z.string().max(1500),consent:z.literal('yes')}).safeParse(Object.fromEntries(form));
      if (!data.success) throw new HttpError(422,'Check your name, contact information and consent.');
      const v=data.data;
      const tel=phone(v.phone);
      if ((!tel&&!v.email) || (v.phone&&!tel)) throw new HttpError(422,'Enter a valid phone number or email.');
      const file=form.get('resume');
      if (!(file instanceof File)) throw new HttpError(422,'Attach a PDF resume.');
      const job=await entry('job',v.job);
      if (!job) throw new HttpError(404,'This vacancy is unavailable.');
      const policy=await policyVersion();
      if (!policy) throw new HttpError(503,'The privacy policy is unavailable.');
      const sql=db();
      const [open]=await sql`SELECT id FROM content WHERE id=${job.id} AND published IS NOT NULL AND archived_at IS NULL
        AND nullif(published->>'closing','')::date>=(now() AT TIME ZONE 'Asia/Kolkata')::date`;
      if (!open) throw new HttpError(409,'Applications have closed.');
      const mediaId=await uploadResume(file);
      try {
        const id=await sql.begin(async tx=>{
          const [stillOpen]=await tx`SELECT id FROM content WHERE id=${job.id} AND published IS NOT NULL AND archived_at IS NULL
            AND nullif(published->>'closing','')::date>=(now() AT TIME ZONE 'Asia/Kolkata')::date FOR SHARE`;
          if (!stillOpen) throw new HttpError(409,'Applications have closed.');
          const [row]=await tx`INSERT INTO applications(job_id,media_id,name,phone,email,experience,notes,consent_version)
            VALUES (${job.id},${mediaId},${v.name},${tel},${v.email||null},${v.experience||null},${v.notes||null},${policy}) RETURNING id`;
          return row.id;
        });
        if (!opaque.test(id)) throw new Error('Invalid application reference');
        return reply({reference:id},201);
      } catch(error) {
        await sql`UPDATE media SET archived_at=now(),state='ARCHIVED' WHERE id=${mediaId} AND NOT EXISTS(SELECT 1 FROM applications WHERE media_id=${mediaId})`;
        throw error;
      }
    }
    throw new HttpError(404,'Action not found.');
  });
}
