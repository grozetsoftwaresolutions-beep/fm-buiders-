import type {MetadataRoute} from 'next';
import {company,entries,entry} from '@/lib/content';
import {services} from '@/lib/brochure';
import {corePaths,legalPaths} from '@/lib/paths';
import {origin} from '@/lib/http';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap> {
  if(process.env.PUBLIC_INDEXING!=='true') return [];
  const c=await company();
  const paths=[...corePaths,...services.filter(s=>s.slug!=='commercial-construction'||c.commercial).map(s=>'/services/'+s.slug)];
  if(c.commercial) paths.push('/pricing/commercial');
  for(const [slug,on] of [['joint-venture',c.jv],['referral',c.referral]] as const) if(on&&await entry('page',slug))paths.push('/'+slug);
  for(const legal of legalPaths) if(await entry('legal',legal))paths.push('/'+legal);
  const sitemap:MetadataRoute.Sitemap=paths.map(path=>({url:new URL(path,origin()).href}));
  for(const [kind,prefix] of [['project','projects'],['post','blog'],['job','careers'],['area','service-areas']] as const) {
    for(let page=1;;page++){
      const items=await entries(kind,{page,size:100});
      sitemap.push(...items.map(row=>({url:new URL('/'+prefix+'/'+row.slug,origin()).href,lastModified:row.published_at})));
      if(items.length<100)break;
    }
  }
  return sitemap;
}
