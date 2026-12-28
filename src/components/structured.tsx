import {headers} from 'next/headers';
import {isProductionSiteHost,publicOrigin} from '@/lib/http';

export const absolute=(path:string)=>new URL(path,publicOrigin()).href;
export async function Structured({data}:{data:Record<string,unknown>}) {
  const h=await headers();
  const host=h.get('x-forwarded-host')||h.get('host');
  if(process.env.PUBLIC_INDEXING!=='true'&&!isProductionSiteHost(host))return null;
  const nonce=h.get('x-fm-nonce')??undefined;
  const value=JSON.stringify({'@context':'https://schema.org',...data}).replace(/</g,'\\u003c');
  return <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{__html:value}}/>;
}
