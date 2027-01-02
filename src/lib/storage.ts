import { createHash, randomUUID } from 'node:crypto';
import net from 'node:net';
import { GetObjectCommand, PutObjectCommand, DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { fileTypeFromBuffer } from 'file-type';
import { prepareUploadImage, resizeReportLogo } from './image-processing';
import { db } from './db';
import { HttpError } from './http';

type Bucket = 'MEDIA' | 'QUARANTINE';
export type Asset = {id:string; kind:'IMAGE'|'RESUME'; state:string; object_key:string; alt:string; caption:string; rights:string; metadata:{widths?:number[];width?:number;height?:number;bytes?:number;checksum?:string;data?:string;mime?:string}};
const widths = [480,768,1200,1800];
const clientPool = new Map<Bucket,S3Client>();

function hasStorage(kind: Bucket) {
  const bucket = process.env['R2_'+kind+'_BUCKET'];
  const scope = kind==='MEDIA' ? 'MEDIA' : 'RESUME';
  const accessKeyId = process.env['R2_'+scope+'_ACCESS_KEY_ID'];
  const secretAccessKey = process.env['R2_'+scope+'_SECRET_ACCESS_KEY'];
  const endpoint = process.env.R2_ENDPOINT;
  return Boolean(bucket && accessKeyId && secretAccessKey && endpoint && /^https:\/\/[a-z0-9.]+\.r2\.cloudflarestorage\.com$/i.test(endpoint));
}

function storage(kind: Bucket) {
  const bucket = process.env['R2_'+kind+'_BUCKET'];
  const scope = kind==='MEDIA' ? 'MEDIA' : 'RESUME';
  const accessKeyId = process.env['R2_'+scope+'_ACCESS_KEY_ID'];
  const secretAccessKey = process.env['R2_'+scope+'_SECRET_ACCESS_KEY'];
  const endpoint = process.env.R2_ENDPOINT;
  if (!bucket || !accessKeyId || !secretAccessKey || !endpoint || !/^https:\/\/[a-z0-9.]+\.r2\.cloudflarestorage\.com$/i.test(endpoint)) {
    throw new HttpError(503,'File storage is unavailable.');
  }
  const client = clientPool.get(kind) ?? new S3Client({region:'auto',endpoint,forcePathStyle:true,credentials:{accessKeyId,secretAccessKey}});
  clientPool.set(kind,client);
  return {client,bucket};
}
export function resumeReady() {
  return Boolean(process.env.CLAMAV_HOST && process.env.R2_QUARANTINE_BUCKET && process.env.R2_RESUME_ACCESS_KEY_ID && process.env.R2_RESUME_SECRET_ACCESS_KEY && process.env.R2_ENDPOINT);
}
export const variantKey=(key:string,width:number) => key+'/'+width+'.webp';

async function put(kind:Bucket,key:string,bytes:Buffer,mime:string) {
  const {client,bucket}=storage(kind);
  await client.send(new PutObjectCommand({Bucket:bucket,Key:key,Body:bytes,ContentType:mime,CacheControl:'private, no-store'}));
}
export async function remove(kind:Bucket,key:string) {
  const {client,bucket}=storage(kind);
  await client.send(new DeleteObjectCommand({Bucket:bucket,Key:key}));
}
export async function removeAsset(asset:{kind:'IMAGE'|'RESUME';object_key:string;metadata?:{widths?:number[];data?:string}|null}) {
  if(asset.metadata?.data || (asset.kind==='IMAGE' && !hasStorage('MEDIA'))) return;
  if(asset.kind==='RESUME'){
    await remove('QUARANTINE',asset.object_key).catch(()=>{});
    return;
  }
  const sizes=asset.metadata?.widths?.length?asset.metadata.widths:widths;
  await Promise.all(sizes.map(width=>remove('MEDIA',variantKey(asset.object_key,width)).catch(()=>{})));
}
export async function assetObject(kind:Bucket,key:string) {
  const {client,bucket}=storage(kind);
  const object=await client.send(new GetObjectCommand({Bucket:bucket,Key:key}));
  if (!object.Body) throw new HttpError(404,'File not found.');
  return object.Body.transformToWebStream();
}
export async function scan(bytes: Buffer) {
  const host=process.env.CLAMAV_HOST;
  if (!host) return;
  const port=Number(process.env.CLAMAV_PORT||3310);
  if (!Number.isInteger(port)) throw new HttpError(503,'File scanning is unavailable.');
  await new Promise<void>((resolve,reject)=>{
    const socket=net.createConnection({host,port});
    let reply='';
    socket.setTimeout(15000);
    socket.on('connect',()=>{
      const size=Buffer.alloc(4);
      size.writeUInt32BE(bytes.length);
      socket.write(Buffer.concat([Buffer.from('zINSTREAM\0'),size,bytes,Buffer.alloc(4)]));
    });
    socket.on('data',chunk=>{
      reply+=chunk.toString();
      if (reply.length>2048) socket.destroy(new Error('Unexpected scanner response'));
      if (!reply.includes('\0')) return;
      socket.end();
      if (/^stream: OK\0$/.test(reply)) resolve();
      else reject(new HttpError(/ FOUND\0$/.test(reply)?422:503,'File could not pass scanning.'));
    });
    socket.on('timeout',()=>socket.destroy(new Error('Scanner timed out')));
    socket.on('error',()=>reject(new HttpError(503,'File scanning is unavailable.')));
    socket.on('end',()=>reject(new HttpError(503,'File scanning is unavailable.')));
  });
}
function checksum(bytes:Buffer) {return createHash('sha256').update(bytes).digest('hex');}

export async function uploadImage(file: File, actor:string,fields:{alt:string;caption:string;rights:string}) {
  if (file.size<16 || file.size>10*1024*1024) throw new HttpError(413,'Choose an image up to 10 MB.');
  const bytes=Buffer.from(await file.arrayBuffer());
  const type=await fileTypeFromBuffer(bytes);
  if (!type || !['image/jpeg','image/png','image/webp','image/avif'].includes(type.mime)) throw new HttpError(415,'Choose a JPEG, PNG, WebP or AVIF image.');
  await scan(bytes);
  const key='images/'+randomUUID();
  const sql=db();
  if (!hasStorage('MEDIA')) {
    const [asset]=await sql`INSERT INTO media(kind,state,object_key,alt,caption,rights,actor,metadata)
      VALUES ('IMAGE','CLEAN',${key},${fields.alt},${fields.caption},${fields.rights},${actor},
        ${sql.json({widths,bytes:bytes.length,checksum:checksum(bytes),mime:type.mime,data:bytes.toString('base64')})}) RETURNING id`;
    return asset.id as string;
  }
  let image;
  try { image=await prepareUploadImage(bytes,widths[0]); }
  catch { throw new HttpError(422,'The image could not be decoded.'); }
  const [asset]=await sql`INSERT INTO media(kind,state,object_key,alt,caption,rights,actor,metadata)
    VALUES ('IMAGE','PENDING',${key},${fields.alt},${fields.caption},${fields.rights},${actor},
      ${sql.json({widths,width:image.width,height:image.height,bytes:bytes.length,checksum:checksum(bytes)})}) RETURNING id`;
  try {
    for (const width of widths) {
      const variant=await image.variant(width);
      await put('MEDIA',variantKey(key,width),variant,'image/webp');
    }
    await sql`UPDATE media SET state='CLEAN' WHERE id=${asset.id}`;
    return asset.id as string;
  } catch (error) {
    await sql`UPDATE media SET state='REJECTED',archived_at=now() WHERE id=${asset.id}`;
    throw error;
  }
}
export async function uploadResume(file:File) {
  if (file.size<12 || file.size>5*1024*1024) throw new HttpError(413,'Choose a PDF resume up to 5 MB.');
  const bytes=Buffer.from(await file.arrayBuffer());
  const type=await fileTypeFromBuffer(bytes);
  if (type?.mime!=='application/pdf') throw new HttpError(415,'Choose a valid PDF resume.');
  const sql=db();
  const key='resumes/'+randomUUID();
  const [asset]=await sql`INSERT INTO media(kind,state,object_key,metadata)
    VALUES ('RESUME','PENDING',${key},${sql.json({bytes:bytes.length,checksum:checksum(bytes)})}) RETURNING id`;
  try {
    await put('QUARANTINE',key,bytes,'application/pdf');
    await scan(bytes);
    await sql`UPDATE media SET state='CLEAN' WHERE id=${asset.id}`;
    return asset.id as string;
  } catch (error) {
    await sql`UPDATE media SET state='REJECTED',archived_at=now() WHERE id=${asset.id}`;
    throw error;
  }
}

export async function reportLogo(id:string) {
  if(!id)return undefined;
  const [asset]=await db()<Asset[]>`SELECT * FROM media WHERE id=${id} AND kind='IMAGE' AND state='APPROVED'`;
  if(!asset)return undefined;
  const stream=await assetObject('MEDIA',variantKey(asset.object_key,480));
  const data=await new Response(stream).arrayBuffer();
  return resizeReportLogo(Buffer.from(data));
}
