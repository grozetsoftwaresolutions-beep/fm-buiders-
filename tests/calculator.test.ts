import assert from 'node:assert/strict';
import {test} from 'vitest';
import {calculate,catalogSchema,estimateReport,inputSchema} from '../src/lib/estimate';
import {catalog,extra} from './fixtures';
const base={unit:'sqft' as const,floors:['1000'],tier:'demo-tier',extras:[]};

test('charges the floor area and adds known extras in Indian currency minor units',()=>{
  const cfg=catalogSchema.parse({...catalog(),extras:[extra()]});
  const result=calculate({...base,floors:['1000','1000'],extras:[{id:'wall',quantity:'100'}]},cfg);
  assert.equal(result.lines[0].paise,400_000_000);
  assert.equal(result.totalPaise,405_000_000);
  assert.equal(result.taxUnconfigured,true);
});
test('bills covered parking once for inside and additional area',()=>{
  const cfg=catalogSchema.parse({...catalog(),extras:[extra({id:'parking',unit:'sqft',area:'parking',ratePaise:100_000})]});
  const inside=calculate({...base,extras:[{id:'parking',quantity:'200',placement:'inside'}]},cfg);
  assert.equal(inside.baseArea,80_000);
  assert.equal(inside.measuredArea,100_000);
  assert.equal(inside.totalPaise,180_000_000);
  const additional=calculate({...base,extras:[{id:'parking',quantity:'200',placement:'additional'}]},cfg);
  assert.equal(additional.baseArea,100_000);
  assert.equal(additional.measuredArea,120_000);
  assert.equal(additional.totalPaise,220_000_000);
});
test('deducts separately rated headroom once and respects included scope',()=>{
  const raw=extra({id:'headroom',unit:'sqft',area:'headroom',ratePaise:100_000});
  const selection={...base,extras:[{id:'headroom',quantity:'50',placement:'inside' as const}]};
  assert.equal(calculate(selection,catalogSchema.parse({...catalog(),extras:[raw]})).totalPaise,195_000_000);
  const result=calculate(selection,catalogSchema.parse({...catalog(),extras:[{...raw,included:['demo-tier']}]}));
  assert.equal(result.totalPaise,200_000_000);
  assert.equal(result.baseArea,100_000);
});
test('reports non-priceable extras without substituting a zero rate',()=>{
  const result=calculate({...base,extras:[{id:'wall',quantity:'100'}]},catalogSchema.parse({...catalog(),extras:[extra({ratePaise:null})]}));
  assert.deepEqual(result.unknown,['Compound wall']);
  assert.equal(result.lines.length,1);
  assert.equal(catalogSchema.safeParse({...catalog(),extras:[extra({ratePaise:0})]}).success,false);
});
test('reconciles fractional line rounding and included versus added tax',()=>{
  const cfg=catalog(120);
  cfg.tiers[0].tax={mode:'included',bps:2000};
  cfg.phase=[{name:'A',bps:3333},{name:'B',bps:3333},{name:'C',bps:3334}];
  const result=calculate({...base,floors:['10.01'],extras:[{id:'wall',quantity:'1.01'}]},catalogSchema.parse({...cfg,extras:[extra({ratePaise:100,tax:{mode:'exclusive',bps:1000}})]}));
  assert.equal(result.lines[0].paise,1201);
  assert.equal(result.includedTaxPaise,200);
  assert.equal(result.addedTaxPaise,10);
  assert.equal(result.totalPaise,1312);
  assert.equal(result.phase.reduce((sum,p)=>sum+p.paise,0),1201);
});
test('compares another tier against the same area and included scope',()=>{
  const cfg=catalog();
  cfg.tiers.push({...cfg.tiers[0],id:'other',name:'Other',ratePaise:220_000});
  const good=catalogSchema.parse({...cfg,extras:[extra({included:['other']})]});
  const result=estimateReport({...base,extras:[{id:'wall',quantity:'100'}]},good);
  assert.equal(result.totalPaise,205_000_000);
  assert.equal(result.compare[0]?.totalPaise,220_000_000);
});
test('rejects injected, ambiguous, duplicated and out-of-range quantities',()=>{
  const cfg=catalogSchema.parse({...catalog(),extras:[extra({id:'parking',unit:'sqft',area:'parking'})]});
  assert.throws(()=>calculate({...base,extras:[{id:'fake',quantity:'1'}]},cfg));
  assert.throws(()=>calculate({...base,extras:[{id:'parking',quantity:'20'}]},cfg));
  assert.throws(()=>calculate({...base,floors:['10'],extras:[{id:'parking',quantity:'11',placement:'inside'}]},cfg));
  assert.throws(()=>calculate({...base,extras:[{id:'parking',quantity:'10'},{id:'parking',quantity:'10'}]},cfg));
  for(const value of ['-1','0','9999999999','1.234','1e4'])assert.equal(inputSchema.safeParse({...base,floors:[value]}).success,false);
  assert.equal(inputSchema.safeParse({...base,floors:['1','1','1','1','1']}).success,false);
});
test('normalises square metres with controlled decimal precision',()=>{
  assert.equal(calculate({...base,unit:'sqm',floors:['100']},catalog()).baseArea,107639);
});
test('rejects mutually exclusive and missing required extras',()=>{
  const cfg=catalogSchema.parse({...catalog(),extras:[extra({id:'first',group:'mutual'}),extra({id:'second',group:'mutual'}),extra({id:'third',requires:'first'})]});
  assert.throws(()=>calculate({...base,extras:[{id:'first',quantity:'10'},{id:'second',quantity:'10'}]},cfg));
  assert.throws(()=>calculate({...base,extras:[{id:'third',quantity:'10'}]},cfg));
});

test('normalises square yards and cents and reports approximate coverage',()=>{
  const result=calculate({...base,unit:'sqyd',plot:'200',floors:['100','80']},catalog());
  assert.equal(result.plot,180000);
  assert.equal(result.coverage,50);
  assert.equal(result.areaRatio,.9);
  assert.equal(calculate({...base,unit:'cent',floors:['2']},catalog()).baseArea,87120);
  assert.throws(()=>calculate({...base,unit:'cent',plot:'1',floors:['2']},catalog()),/ground footprint/);
});
test('validates geo bounds and tier eligibility and keeps open parking out of built-up area',()=>{
  const cfg=catalog();
  cfg.tiers[0].eligibility={minArea:500,maxArea:4000,floors:{min:1,max:2}};
  cfg.geometry.floors.max=2;
  const input={...base,extras:[{id:'open-parking',quantity:'200'}]};
  const validated=catalogSchema.parse({...cfg,extras:[extra({id:'open-parking',unit:'sqft',area:'open-parking',ratePaise:1000})]});
  const result=calculate(input,validated);
  assert.equal(result.measuredArea,100000);
  assert.equal(result.totalPaise,200200000);
  assert.throws(()=>calculate({...base,floors:['200']},validated),/available construction package/);
  assert.throws(()=>calculate({...base,floors:['1000','1000','1000']},validated));
});

test('includes selected package material and brand specs including admin-added rows',()=>{
  const cfg=catalog();
  cfg.specs=[{id:'cement',group:'Structure & Masonry',name:'Cement'},{id:'tiles',group:'Custom Category',name:'Designer Tiles'}];
  cfg.tiers[0].specs={cement:'Dalmia Bharat',tiles:'Kajaria'};
  const report=estimateReport(base,catalogSchema.parse(cfg));
  assert.deepEqual(report.specs,[
    {group:'Structure & Masonry',name:'Cement',brand:'Dalmia Bharat'},
    {group:'Custom Category',name:'Designer Tiles',brand:'Kajaria'},
  ]);
});
