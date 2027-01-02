import {revalidatePath} from 'next/cache';
import {cookies} from 'next/headers';
import {z} from 'zod';
import {audit,db,hasDb} from '@/lib/db';
import {cookieName,requireActor,sessionCookie} from '@/lib/auth';
import {changeApplication,changeContent,changeLead,changeRate,changeStaff,csvCell,deleteLead,mediaState,readLeadFilters,redeem,selectLeads,signIn} from '@/lib/admin';
import {digest,handle,HttpError,json,limit,multipart,opaque,privateHeaders,reply,sameOrigin} from '@/lib/http';
import {assetObject,uploadImage} from '@/lib/storage';

type Context={params:Promise<{action:string}>};
export async function POST(request:Request,{params}:Context) {
  return handle(async ()=>{
    sameOrigin(request);
    if(!hasDb())throw new HttpError(503,'The workspace database is unavailable.');
    const {action}=await params;
    const jar=await cookies();
    if(action==='login'){
      await limit(request,'login',25,900);
      const value=await json(request,4096);
      const candidate=z.object({email:z.string().max(200)}).safeParse(value);
      if(candidate.success)await limit(request,'login-subject',8,900,candidate.data.email.trim().toLowerCase());
      const token=await signIn(value);
      const existing=jar.get(cookieName())?.value;
      if(existing)await db()`DELETE FROM sessions WHERE token_hash=${digest(existing)}`;
      jar.set(cookieName(),token,sessionCookie());
      return reply({ok:true});
    }
    if(action==='accept-invite'){
      await limit(request,'accept-invite',10,900);
      await redeem(await json(request,4096));
      return reply({ok:true});
    }
    const user=await requireActor();
    if(action==='logout'){
      const token=jar.get(cookieName())?.value;
      if(token)await db()`DELETE FROM sessions WHERE token_hash=${digest(token)}`;
      jar.set(cookieName(),'',{...sessionCookie(),maxAge:0});
      return reply({ok:true});
    }
    if(action==='upload'){
      await requireActor('media');
      await limit(request,'image-upload',30,3600,user.id);
      const data=await multipart(request,10*1024*1024+20000);
      const file=data.get('file');
      const fields=z.object({alt:z.string().trim().min(2).max(180),caption:z.string().trim().min(2).max(300),rights:z.string().trim().min(3).max(240)}).safeParse(Object.fromEntries(data));
      if(!fields.success || !(file instanceof File))throw new HttpError(422,'Provide a file, alt text, caption and rights record.');
      const id=await uploadImage(file,user.id,fields.data);
      await db().begin(tx=>audit(tx,user.id,'upload','media',id));
      return reply({id});
    }
    if(action==='content'){const res=await changeContent(user,await json(request,128_000));revalidatePath('/','layout');return reply(res);}
    if(action==='rates'){const res=await changeRate(user,await json(request,128_000));revalidatePath('/','layout');return reply(res);}
    if(action==='lead')return reply(await changeLead(user,await json(request,16_000)));
    if(action==='lead-delete')return reply(await deleteLead(user,await json(request,4096)));
    if(action==='application')return reply(await changeApplication(user,await json(request,8192)));
    if(action==='staff')return reply(await changeStaff(user,await json(request,8192)));
    if(action==='media')return reply(await mediaState(user,await json(request,8192)));
    throw new HttpError(404,'Action not found.');
  });
}
export async function GET(request:Request,{params}:Context) {
  return handle(async()=>{
    const {action}=await params;
    if (request.headers.get('sec-fetch-site')==='cross-site') throw new HttpError(403,'Access denied.');
    const query=new URL(request.url).searchParams;
    if(action==='export'){
      const user=await requireActor('export');
      await limit(request,'lead-export',5,3600,user.id);
      const rows=await selectLeads(user,readLeadFilters(key=>query.get(key)??''),1,5000);
      await db().begin(tx=>audit(tx,user.id,'export','lead','filtered',{count:rows.length}));
      const headings=['Reference','Name','Phone','Locality','Email','Type','Status','Area','Source','Created'];
      const csv=[headings.map(csvCell).join(','),...rows.map(row=>[row.reference,row.name,row.phone,row.locality,row.email,row.type,row.status,row.area,row.source,row.created_at.toISOString()].map(csvCell).join(','))].join('\r\n');
      return new Response(csv,{headers:{...privateHeaders,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="fm-enquiries.csv"'}});
    }
    if(action==='resume'){
      const user=await requireActor('jobs');
      await limit(request,'resume-access',30,3600,user.id);
      const id=query.get('id')??'';
      if(!opaque.test(id))throw new HttpError(404,'Application not found.');
      const [row]=await db()`SELECT m.object_key FROM applications a JOIN media m ON a.media_id=m.id WHERE a.id=${id} AND m.kind='RESUME' AND m.state='CLEAN'`;
      if(!row)throw new HttpError(404,'Resume not found.');
      const file=await assetObject('QUARANTINE',row.object_key);
      await db().begin(tx=>audit(tx,user.id,'resume-download','application',id));
      return new Response(file,{headers:{...privateHeaders,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="resume.pdf"'}});
    }
    throw new HttpError(404,'Action not found.');
  });
}
