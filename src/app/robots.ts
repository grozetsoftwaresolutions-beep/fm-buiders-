import type {MetadataRoute} from 'next';
import {origin} from '@/lib/http';
export const dynamic='force-dynamic';
export default function robots():MetadataRoute.Robots {
  if(process.env.PUBLIC_INDEXING!=='true')return {rules:{userAgent:'*',disallow:'/'}};
  return {rules:{userAgent:'*',allow:'/',disallow:['/admin','/api','/preview']},sitemap:new URL('/sitemap.xml',origin()).href};
}
