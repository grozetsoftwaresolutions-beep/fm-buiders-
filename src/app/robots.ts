import type {MetadataRoute} from 'next';
import {headers} from 'next/headers';
import {isProductionSiteHost,publicOrigin} from '@/lib/http';
export const dynamic='force-dynamic';
export default async function robots():Promise<MetadataRoute.Robots> {
  const h=await headers();
  const host=h.get('x-forwarded-host')||h.get('host');
  const allowIndexing=process.env.PUBLIC_INDEXING==='true'||isProductionSiteHost(host);
  if(!allowIndexing)return {rules:{userAgent:'*',disallow:'/'}};
  return {rules:{userAgent:'*',allow:'/',disallow:['/admin','/api','/preview']},sitemap:new URL('/sitemap.xml',publicOrigin()).href};
}
