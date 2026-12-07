import {headers} from 'next/headers';
import {origin} from '@/lib/http';

export const absolute=(path:string)=>new URL(path,origin()).href;
export async function Structured({data}:{data:Record<string,unknown>}) {
  if(process.env.PUBLIC_INDEXING!=='true')return null;
  const nonce=(await headers()).get('x-fm-nonce')??undefined;
  const value=JSON.stringify({'@context':'https://schema.org',...data}).replace(/</g,'\\u003c');
  return <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{__html:value}}/>;
}
