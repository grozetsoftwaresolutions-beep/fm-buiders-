import {db,hasDb} from './db';
import type {Asset} from './storage';

export type PublicImage={id:string;alt:string;caption:string;width:number;height:number};

export async function publicImages(ids:string[]):Promise<PublicImage[]> {
  if(!ids.length||!hasDb())return [];
  const sql=db();
  const assets=await sql<Asset[]>`SELECT m.* FROM media m WHERE m.id IN ${sql(ids)} AND m.kind='IMAGE' AND m.state='APPROVED'
    AND EXISTS(SELECT 1 FROM content c WHERE c.archived_at IS NULL AND c.published IS NOT NULL AND (
      c.published->'images' ? m.id::text OR c.published->>'logo'=m.id::text OR c.published->>'portrait'=m.id::text))`;
  const byId = new Map(assets.map(item=>[item.id,item]));
  return ids.flatMap(id=>{
    const item=byId.get(id);
    return item?[{id,alt:item.alt,caption:item.caption,width:item.metadata.width??768,height:item.metadata.height??512}]:[];
  });
}
