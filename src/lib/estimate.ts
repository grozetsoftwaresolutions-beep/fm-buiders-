import { z } from 'zod';

export const families = ['residential','design','commercial'] as const;
export type Family = typeof families[number];
const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60);
const label = z.string().trim().min(1).max(160);
const words = z.array(z.string().trim().min(1).max(240)).max(30);
const decimal = z.string().regex(/^\d{1,9}(?:\.\d{1,2})?$/);
const positive = decimal.refine(x => Number(x) > 0, 'Enter a positive value.');
const rate = z.number().int().min(0).max(100_000_000_000);
const floorRange=z.object({min:z.number().int().min(1).max(4).default(1),max:z.number().int().min(1).max(4).default(4)}).refine(x=>x.min<=x.max);
const geometry=z.object({
  floors:floorRange.default({min:1,max:4}), minFloor:z.number().int().min(10).default(10),
  maxFloor:z.number().int().min(10).max(100000).default(100000), maxPlot:z.number().int().min(10).max(1000000).default(1000000),
}).refine(x=>x.minFloor<=x.maxFloor);
const eligibility=z.object({minArea:z.number().int().nonnegative(),maxArea:z.number().int().positive().max(400000),floors:floorRange})
 .refine(x=>x.minArea<=x.maxArea);
const tax = z.object({mode:z.enum(['unknown','included','exclusive']),bps:z.number().int().min(0).max(10_000)})
  .refine(x => x.mode !== 'unknown' || x.bps === 0);
export const defaultGeometry={floors:{min:1,max:4},minFloor:10,maxFloor:100000,maxPlot:1000000};
export const catalogSchema = z.object({
  tiers:z.array(z.object({
    id, name:label, description:z.string().max(1400), ratePaise:rate.nullable(), upperFloorRatePaise:rate.nullable().optional(), minimumPaise:rate.default(0),
    unit:z.enum(['area','fixed','custom']).default('area'), eligible:z.boolean().default(true),
    includes:words, excludes:words, tax, eligibility:eligibility.optional(), specs:z.record(id,z.string().max(300)).default({}),
  }).refine(t => t.unit === 'custom' ? t.ratePaise === null : Boolean(t.ratePaise), 'Enter a positive price, or choose custom quote.')).min(1).max(20),
  geometry:geometry.default(defaultGeometry),
  specs:z.array(z.object({id, group:label, name:label})).max(100).default([]),
  extras:z.array(z.object({
    id,name:label,description:z.string().max(400),unit:z.enum(['fixed','sqft','rft','litre','household']),
    ratePaise:rate.nullable(), min:positive, max:positive, useTierRate:z.boolean().optional(), area:z.enum(['none','parking','open-parking','headroom']).default('none'),
    group:id.optional(), requires:id.optional(), included:z.array(id).max(20).default([]),
    overrides:z.record(id,rate.nullable()).default({}), free:z.boolean().default(false),
    brackets:z.array(z.object({through:z.number().int().positive(),ratePaise:rate})).max(20).default([]), tax,
  })).max(30).default([]),
  phase:z.array(z.object({name:label,bps:z.number().int().min(0).max(10_000),scheduleBps:z.number().int().positive().max(10_000).optional()})).max(25).default([]),
  materials:z.array(z.object({name:label,unit:z.string().trim().min(1).max(25),quantityPer100Sqft:positive})).max(20).default([]),
  duration:z.object({min:z.number().int().positive(), max:z.number().int().positive(), perAdditionalFloor:z.number().int().min(0).max(365)}).refine(d=>d.min<=d.max).optional(),
  designArea:z.object({min:z.number().int().positive(),max:z.number().int().positive().max(100_000),step:z.number().int().positive()}).refine(d=>d.min<d.max),
  disclaimer:z.string().trim().min(20).max(1200),
}).superRefine((c, ctx) => {
  const invalid = (message: string) => ctx.addIssue({code:'custom',message});
  if (c.phase.length && c.phase.reduce((sum,p)=>sum+p.bps,0)!==10_000) invalid('Phase allocations must add up to 100%.');
  if (c.phase.some(p=>p.scheduleBps!==undefined) && (!c.duration || c.phase.some(p=>!p.scheduleBps) || c.phase.reduce((sum,p)=>sum+(p.scheduleBps??0),0)!==10_000)) invalid('Phase schedule shares must cover every phase, total 100% and use a configured project duration.');
  for (const items of [c.tiers,c.specs,c.extras]) if (new Set(items.map(t=>t.id)).size !== items.length) invalid('Each item needs a unique identifier.');
  const tierIds = c.tiers.map(t=>t.id);
  for (const t of c.tiers) if (Object.keys(t.specs).some(key=>!c.specs.some(s=>s.id===key))) invalid('A tier refers to an unknown specification.');
  for (const e of c.extras) {
    if (Number(e.min)>Number(e.max) || Number(e.max)>1_000_000) invalid('Extra quantity bounds are invalid.');
    if (e.area!=='none' && e.unit!=='sqft') invalid('Parking and headroom area must use square feet.');
    if (e.useTierRate && (e.unit!=='sqft' || e.brackets.length)) invalid('Package-rate extras must use a square-foot quantity without brackets.');
    if (e.ratePaise===0 || Object.values(e.overrides).includes(0) || e.brackets.some(b=>b.ratePaise===0)) {
      if (!e.free) invalid('Zero extra rates require explicit free approval.');
    }
    if ([...e.included,...Object.keys(e.overrides)].some(key=>!tierIds.includes(key))) invalid('An extra refers to an unknown tier.');
    const ancestry = new Set([e.id]);
    let parent = e.requires;
    while (parent) {
      const dependency = c.extras.find(item=>item.id===parent);
      if (!dependency || ancestry.has(parent)) { invalid('Extra dependencies must exist and cannot form cycles.'); break; }
      ancestry.add(parent);
      parent = dependency.requires;
    }
    if (e.brackets.length && (e.unit!=='household' || e.brackets.some((b,i)=>i>0 && b.through<=e.brackets[i-1].through) || e.brackets.at(-1)!.through<Number(e.max))) invalid('Household brackets must be ordered and cover every allowed quantity.');
  }
});
export type Catalog = z.infer<typeof catalogSchema>;
export const inputSchema = z.object({
  plot:positive.optional(), unit:z.enum(['sqft','sqyd','cent','sqm']), floors:z.array(positive).min(1).max(4),
  tier:id, extras:z.array(z.object({id, quantity:positive, placement:z.enum(['inside','additional']).optional()})).max(30),
});
export type EstimateInput = z.infer<typeof inputSchema>;
const hundred = (str: string) => {
  const [whole,fraction=''] = str.split('.');
  return BigInt(whole)*100n+BigInt(fraction.padEnd(2,'0'));
};
const round = (n:bigint,d:bigint) => (n+d/2n)/d;
const area = (str:string,unit:EstimateInput['unit']) => {
  const value=hundred(str);
  if(unit==='sqm')return round(value*107639104n,10000000n);
  if(unit==='sqyd')return value*9n;
  if(unit==='cent')return round(value*4356n,10n);
  return value;
};
const number = (n:bigint) => {
  if (n<0n || n>BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('The estimate is outside the supported range.');
  return Number(n);
};
const currency = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
export const inr = (paise:number) => currency.format(paise/100);
export const areaUnits:Record<EstimateInput['unit'],{label:string;symbol:string;factor:number}>={
  sqft:{label:'Square feet',symbol:'sq.ft',factor:1},sqyd:{label:'Square yards',symbol:'sq.yd',factor:9},
  cent:{label:'Cents',symbol:'cent',factor:435.6},sqm:{label:'Square metres',symbol:'m²',factor:10.7639104},
};
export const sqft = (hundredths:number) => new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(hundredths/100);

type Line = {name:string; paise:number; taxPaise:number; taxMode:'unknown'|'included'|'exclusive'};
function line(name:string, cost:bigint, taxRule:z.infer<typeof tax>): Line {
  const bps = BigInt(taxRule.bps);
  const taxPaise = taxRule.mode==='included' ? round(cost*bps,10000n+bps) : taxRule.mode==='exclusive' ? round(cost*bps,10000n) : 0n;
  return {name,paise:number(cost),taxPaise:number(taxPaise),taxMode:taxRule.mode};
}

type Extra=Catalog['extras'][number];
type TierRate=Pick<Catalog['tiers'][number],'id'|'ratePaise'>;

export function fixedExtraArea(extra:Extra) {
  return extra.unit==='sqft' && Number(extra.min)===Number(extra.max);
}

function extraUnits(extra:Extra,quantity:string,unit:EstimateInput['unit']) {
  return extra.unit==='sqft' && !fixedExtraArea(extra)?area(quantity,unit):hundred(quantity);
}

export function extraBaseRate(extra:Extra,tier?:TierRate) {
  if (tier&&Object.hasOwn(extra.overrides,tier.id)) return extra.overrides[tier.id];
  return extra.useTierRate?tier?.ratePaise??null:extra.ratePaise;
}

function extraRate(extra:Extra,tier:TierRate,units:bigint) {
  if (extra.brackets.length&&!Object.hasOwn(extra.overrides,tier.id)) {
    return extra.brackets.find(bracket=>units<=BigInt(bracket.through)*100n)?.ratePaise??null;
  }
  return extraBaseRate(extra,tier);
}

export function previewExtra(extra:Extra,tier:TierRate,quantity:string,unit:EstimateInput['unit']) {
  if(!positive.safeParse(quantity).success)return null;
  const units=extraUnits(extra,quantity,unit);
  if(units<hundred(extra.min)||units>hundred(extra.max)|| (extra.unit==='household'&&units%100n!==0n)) return null;
  if(extra.included.includes(tier.id))return 0;
  const rate=extraRate(extra,tier,units);
  if(rate===null)return null;
  const basis=extra.unit==='fixed'||extra.brackets.length?100n:units;
  try {
    const cost=line(extra.name,round(basis*BigInt(rate),100n),extra.tax);
    return number(BigInt(cost.paise)+BigInt(cost.taxMode==='exclusive'?cost.taxPaise:0));
  } catch {return null;}
}

export function tierUpperFloorRatePaise(tier:{id:string; unit?:string; upperFloorRatePaise?:number|null}) {
  if (tier.unit && tier.unit !== 'area') return null;
  if (tier.upperFloorRatePaise !== undefined) return tier.upperFloorRatePaise;
  return tier.id === 'standard' ? 220_000 : null;
}

export function eligibleTiers(catalog:Catalog,floorValues:string[],unit:EstimateInput['unit']){
  const amounts=floorValues.map(x=>positive.safeParse(x));
  const count=floorValues.length;
  const total=amounts.every(x=>x.success)?amounts.reduce((sum,x)=>sum+area(x.data!,unit),0n):null;
  return catalog.tiers.filter(t=>t.eligible&&t.unit==='area'&&(!t.eligibility||(
    count>=t.eligibility.floors.min&&count<=t.eligibility.floors.max&&(total===null||
      (total>=BigInt(t.eligibility.minArea)*100n&&total<=BigInt(t.eligibility.maxArea)*100n)))));
}
export function calculate(raw:EstimateInput, catalog:Catalog) {
  const input = inputSchema.parse(raw);
  const tier = eligibleTiers(catalog,input.floors,input.unit).find(t=>t.id===input.tier);
  if (!tier?.ratePaise) throw new Error('Select an available construction package.');
  const floors = input.floors.map(x=>area(x,input.unit));
  const stated = floors.reduce((sum,x)=>sum+x,0n);
  const plot = input.plot ? area(input.plot,input.unit) : null;
  const limits=catalog.geometry;
  if (floors.length<limits.floors.min || floors.length>limits.floors.max) throw new Error('Choose a floor count supported by this catalog.');
  if (floors.some(x=>x<BigInt(limits.minFloor)*100n || x>BigInt(limits.maxFloor)*100n) ||
    (plot!==null && (plot<1000n || plot>BigInt(limits.maxPlot)*100n))) throw new Error('Enter floor and plot areas within the displayed range.');
  let footprint=floors[0];
  let measured = stated;
  let base = stated;
  let separatelyRatedArea = 0n;
  let inside = 0n;
  const groups = new Set<string>();
  const areaTypes = new Set<string>();
  const selected = new Set(input.extras.map(x=>x.id));
  if (selected.size !== input.extras.length) throw new Error('An extra can only be selected once.');
  const extras: Line[] = [];
  const unknown: string[] = [];
  for (const selection of input.extras) {
    const extra = catalog.extras.find(x=>x.id===selection.id);
    if (!extra) throw new Error('An extra is unavailable.');
    if (extra.requires && !selected.has(extra.requires)) throw new Error(extra.name + ' requires another selection.');
    if (extra.group && groups.has(extra.group)) throw new Error('Choose only one extra from each alternative group.');
    if (extra.group) groups.add(extra.group);
    const units = extraUnits(extra,selection.quantity,input.unit);
    if (units<hundred(extra.min) || units>hundred(extra.max) || (extra.unit==='fixed' && units!==100n) || (extra.unit==='household' && units%100n!==0n)) throw new Error('Quantity outside the approved range for ' + extra.name + '.');
    const overlaps=extra.area==='parking'||extra.area==='headroom';
    if (overlaps) {
      if (!selection.placement || areaTypes.has(extra.area)) throw new Error('Clarify where each parking or headroom area is counted.');
      areaTypes.add(extra.area);
      if (selection.placement==='inside') inside += units;
    } else if (selection.placement) throw new Error('Area placement only applies to parking and headroom.');
    const included = extra.included.includes(tier.id);
    const unitRate = extraRate(extra,tier,units);
    if (overlaps) {
      if (selection.placement==='additional') {
        measured += units;
        if(extra.area==='parking')footprint+=units;
      }
      if (!included) {
        if (selection.placement==='inside') base -= units;
        if (unitRate!==null) separatelyRatedArea += units;
      }
    }
    if (included) continue;
    if (unitRate===null) { unknown.push(extra.name); continue; }
    const quantity = extra.unit==='fixed' || extra.brackets.length ? 100n : units;
    extras.push(line(extra.name,round(quantity*BigInt(unitRate),100n),extra.tax));
  }
  if (inside>stated || base<0n) throw new Error('Separately specified area exceeds the entered floor area.');
  if (plot!==null && footprint>plot) throw new Error('The ground footprint exceeds the plot area. Check your inputs or request an engineer review.');
  const coverage=plot===null?null:number(round(footprint*10000n,plot))/100;
  const areaRatio=plot===null?null:number(round(measured*100n,plot))/100;
  const groundRaw = floors[0];
  const upperRaw = stated - groundRaw;
  const groundDeduct = inside <= groundRaw ? inside : groundRaw;
  const upperDeduct = inside - groundDeduct;
  const groundBillable = groundRaw - groundDeduct;
  const upperBillable = upperRaw - upperDeduct;
  const upperFloorRatePaise = tierUpperFloorRatePaise(tier);
  const baseCost = upperFloorRatePaise !== null
    ? round(groundBillable * BigInt(tier.ratePaise) + upperBillable * BigInt(upperFloorRatePaise), 100n)
    : round(base * BigInt(tier.ratePaise), 100n);
  const baseLine = line(tier.name,baseCost,tier.tax);
  const lines = [baseLine,...extras];
  const subtotalPaise = number(lines.reduce((s,l)=>s+BigInt(l.paise),0n));
  const includedTaxPaise = number(lines.reduce((s,l)=>s+(l.taxMode==='included'?BigInt(l.taxPaise):0n),0n));
  const addedTaxPaise = number(lines.reduce((s,l)=>s+(l.taxMode==='exclusive'?BigInt(l.taxPaise):0n),0n));
  const taxUnconfigured = lines.some(l=>l.taxMode==='unknown');
  const totalPaise = number(BigInt(subtotalPaise)+BigInt(addedTaxPaise));
  let weight = 0;
  let allocated = 0n;
  const phase = catalog.phase.map(p=>{
    weight += p.bps;
    const cumulative = round(BigInt(baseLine.paise)*BigInt(weight),10000n);
    const paise = number(cumulative-allocated);
    allocated=cumulative;
    return {name:p.name,paise};
  });
  const increment = (floors.length-1)*(catalog.duration?.perAdditionalFloor??0);
  const duration=catalog.duration ? {min:catalog.duration.min+increment,max:catalog.duration.max+increment} : null;
  let scheduleWeight=0;
  const schedule=duration?catalog.phase.flatMap(p=>{
    if(!p.scheduleBps)return [];
    const from=scheduleWeight;
    scheduleWeight+=p.scheduleBps;
    return [{name:p.name,fromDay:Math.round(duration.min*from/10000),throughDay:Math.round(duration.max*scheduleWeight/10000)}];
  }):[];
  const materials=catalog.materials.map(m=>({
    name:m.name,unit:m.unit,quantityHundredths:number(round(base*hundred(m.quantityPer100Sqft),10000n)),
  }));
  const specs=catalog.specs
    .map(s=>({group:s.group,name:s.name,brand:(tier.specs[s.id]??'').trim()}))
    .filter(s=>s.brand.length>0);
  return {
    tier:tier.name, ratePaise:tier.ratePaise, upperFloorRatePaise, plot:plot===null?null:number(plot),
    floors:floors.map(number), coverage, areaRatio, measuredArea:number(measured), baseArea:number(base), separatelyRatedArea:number(separatelyRatedArea),
    lines, subtotalPaise, includedTaxPaise, addedTaxPaise, totalPaise, taxUnconfigured, unknown, phase,
    duration,schedule,materials,specs,
    includes:tier.includes, excludes:tier.excludes, disclaimer:catalog.disclaimer,
  };
}
export type Calculation = ReturnType<typeof calculate>;
export function estimateReport(input: EstimateInput, config: Catalog) {
  const result = calculate(input,config);
  const compare = eligibleTiers(config,input.floors,input.unit).filter(t=>t.id!==input.tier).map(t=>{
    try {
      const other = calculate({...input,tier:t.id},config);
      return {tier:t.name,totalPaise:other.totalPaise,qualified:other.taxUnconfigured || other.unknown.length>0,available:true};
    } catch { return {tier:t.name,totalPaise:null,qualified:true,available:false}; }
  });
  return {...result,compare};
}
export type Report = ReturnType<typeof estimateReport>;
export function designFee(tier:Catalog['tiers'][number], area: number) {
  if (tier.ratePaise===null) return null;
  const price = tier.unit==='fixed' ? BigInt(tier.ratePaise) : BigInt(area)*BigInt(tier.ratePaise);
  const minimum=BigInt(tier.minimumPaise);
  const cost=line(tier.name,price<minimum?minimum:price,tier.tax);
  return cost.paise+(cost.taxMode==='exclusive'?cost.taxPaise:0);
}
