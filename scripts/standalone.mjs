import { cp, mkdir } from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const here=(path)=>new URL(path,root);
await mkdir(here('.next/standalone/.next/'),{recursive:true});
await cp(here('public/'),here('.next/standalone/public/'),{recursive:true});
await cp(here('.next/static/'),here('.next/standalone/.next/static/'),{recursive:true});
