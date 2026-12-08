import { db, hasDb } from './db';
import type { Sql, TransactionSql } from 'postgres';
import {catalogSchema,type Catalog,type Family} from './estimate';

export type Rate = {id:string; family:Family; config:Catalog; revision:number; effective_at:Date; expires_at:Date|null; published_at:Date|null; suspended_at:Date|null; updated_at:Date; actor:string};
export async function activeRate(family: Family, query?: Sql | TransactionSql): Promise<Rate | null> {
  if (!query && !hasDb()) return null;
  const sql = query ?? db();
  // A superseded or suspended version never silently reappears.
  const [row] = await sql<Rate[]>`SELECT * FROM (
    SELECT * FROM rate_versions WHERE family=${family} AND published_at IS NOT NULL AND effective_at<=now()
    ORDER BY effective_at DESC LIMIT 1
  ) latest WHERE suspended_at IS NULL AND (expires_at IS NULL OR expires_at>now())`;
  return row?{...row,config:catalogSchema.parse(row.config)}:null;
}

export async function hasEffectivePublishedRate(family: Family): Promise<boolean> {
  if (!hasDb()) return false;
  const [row] = await db()<[{exists:boolean}]>`SELECT EXISTS (
    SELECT 1 FROM rate_versions WHERE family=${family} AND published_at IS NOT NULL AND effective_at<=now()
  )`;
  return row.exists;
}
