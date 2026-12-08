import { cache } from 'react';
import { db, hasDb } from './db';
import { type Kind, type Content, type Company, defaultCompany } from './content-schema';

export type Entry = {id:string; slug:string; kind:Kind; published:Content; published_at:Date};
export const company = cache(async (): Promise<Company> => {
  if (!hasDb()) return defaultCompany;
  try {
    const [row]=await db()<[{published:Company}]>`SELECT published FROM content WHERE kind='company' AND slug='company' AND archived_at IS NULL AND published IS NOT NULL`;
    const settings=row?.published ?? defaultCompany;
    if (settings.tagline==='Dream it! Believe it! Build it!') return {...settings,tagline:defaultCompany.tagline};
    return settings;
  } catch { return defaultCompany; }
});
export const entry = cache(async (kind:Kind,slug:string):Promise<Entry|null> => {
  if (!hasDb()) return null;
  const [row] = await db()<Entry[]>`SELECT id,slug,kind,published,published_at FROM content WHERE kind=${kind} AND slug=${slug} AND published IS NOT NULL AND archived_at IS NULL`;
  return row??null;
});
export async function entries(kind: Kind, options: {q?:string;category?:string;status?:string;type?:string;page?:number;size?:number;withLink?:boolean} = {}) {
  if (!hasDb()) return [];
  const sql = db();
  const {q,category,status,type,page=1,size=12,withLink} = options;
  return sql<Entry[]>`SELECT id,slug,kind,published,published_at FROM content
    WHERE kind=${kind} AND published IS NOT NULL AND archived_at IS NULL
    ${kind==='job' ? sql`AND (published->>'closing'='' OR (published->>'closing')::date >= (now() AT TIME ZONE 'Asia/Kolkata')::date)` : sql``}
    ${q ? sql`AND to_tsvector('simple', published::text) @@ websearch_to_tsquery('simple', ${q})` : sql``}
    ${category ? sql`AND published->>'category'=${category}` : sql``}
    ${status ? sql`AND published->>'status'=${status}` : sql``}
    ${type ? sql`AND published->>'type'=${type}` : sql``}
    ${withLink ? sql`AND coalesce(published->>'link','') <> ''` : sql``}
    ORDER BY (published->>'order')::int,published_at DESC,id
    LIMIT ${size} OFFSET ${(page-1)*size}`;
}
export function openJob(job: Entry) {
  const indiaToday = new Intl.DateTimeFormat('en-CA',{ timeZone:'Asia/Kolkata',dateStyle:'short' }).format(new Date());
  return !job.published.closing || job.published.closing>=indiaToday;
}
export async function policyVersion() {
  const legal = await entry('legal','privacy');
  if (legal?.published.policyVersion) return legal.published.policyVersion;
  return process.env.LIVE_INTAKE==='true' ? null : 'local-preview-v1';
}
export async function intakeEnabled() {
  const href = process.env.APP_ORIGIN || 'http://localhost:3000';
  const preview = ['localhost','127.0.0.1','[::1]'].includes(new URL(href).hostname);
  return hasDb() && Boolean(await policyVersion()) && (preview || process.env.LIVE_INTAKE==='true');
}

export async function publishedAlias(kind:Kind,slug:string) {
  if(!hasDb())return null;
  const [row]=await db()<[{slug:string}]>`SELECT c.slug FROM content_aliases a JOIN content c ON c.id=a.content_id
    WHERE a.kind=${kind} AND a.slug=${slug} AND c.published IS NOT NULL AND c.archived_at IS NULL`;
  return row?.slug??null;
}
