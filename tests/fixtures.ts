import { catalogSchema } from '../src/lib/estimate';

export const catalog=(rate=200_000)=>catalogSchema.parse({
  tiers:[{id:'demo-tier',name:'Test fixture tier',description:'Fictional QA fixture.',ratePaise:rate,includes:['Test scope'],excludes:['Test exclusions'],tax:{mode:'unknown',bps:0}}],
  designArea:{min:100,max:10000,step:10},disclaimer:'Fictional fixture. This rate is only used in automated testing.',
});
export const extra=(change:Record<string,unknown>={})=>({
  id:'wall',name:'Compound wall',description:'Test fixture',unit:'rft',ratePaise:50_000,min:'1',max:'1000',
  tax:{mode:'unknown',bps:0},...change,
});
