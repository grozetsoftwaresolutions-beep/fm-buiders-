import {timingSafeEqual} from 'node:crypto';
import {cleanup,drainOutbox} from '@/lib/jobs';
import {digest,handle,HttpError,reply} from '@/lib/http';

export async function POST(request:Request){
  return handle(async()=>{
    const secret=process.env.JOB_SECRET;
    const auth=request.headers.get('authorization')??'';
    if(!secret || secret.length<32 || !timingSafeEqual(Buffer.from(digest(auth)),Buffer.from(digest('Bearer '+secret)))) throw new HttpError(403,'Maintenance access denied.');
    const results=await cleanup();
    const notifications=process.env.NOTIFICATIONS_ENABLED==='true'?await drainOutbox():null;
    return reply({results,notifications});
  });
}
