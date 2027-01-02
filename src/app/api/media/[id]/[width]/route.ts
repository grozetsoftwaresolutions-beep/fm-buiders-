import { actor } from '@/lib/auth';
import { db, hasDb } from '@/lib/db';
import { handle,HttpError,opaque } from '@/lib/http';
import { assetObject,variantKey,type Asset } from '@/lib/storage';

export async function GET(_:Request,{params}:{params:Promise<{id:string;width:string}>}) {
  return handle(async()=>{
    const {id,width}=await params;
    if (!hasDb() || !opaque.test(id) || !['480','768','1200','1800'].includes(width)) throw new HttpError(404,'Image not found.');
    const admin=await actor().catch(()=>null);
    const [asset]=admin
      ?await db()<Asset[]>`SELECT m.* FROM media m WHERE m.id=${id} AND m.kind='IMAGE' AND m.state IN ('CLEAN','APPROVED') AND m.archived_at IS NULL`
      :await db()<Asset[]>`SELECT m.* FROM media m WHERE m.id=${id} AND m.kind='IMAGE' AND m.state='APPROVED'
        AND EXISTS(SELECT 1 FROM content c WHERE c.archived_at IS NULL AND c.published IS NOT NULL AND (
          (c.published->'images') ? m.id::text OR c.published->>'logo'=m.id::text OR c.published->>'portrait'=m.id::text))`;
    if (!asset) throw new HttpError(404,'Image not found.');
    if (asset.metadata?.data) {
      return new Response(new Uint8Array(Buffer.from(asset.metadata.data,'base64')),{headers:{
        'Content-Type':asset.metadata.mime||'image/webp','Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff',
      }});
    }
    return new Response(await assetObject('MEDIA',variantKey(asset.object_key,Number(width))),{headers:{
      'Content-Type':'image/webp','Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff',
    }});
  });
}
