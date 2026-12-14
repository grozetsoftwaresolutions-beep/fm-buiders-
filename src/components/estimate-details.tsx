'use client';
import {useState} from 'react';
import {Building2,CarFront,Check,CirclePlus,Droplets,Grid2X2,House,MoveUp,SolarPanel,Video,Workflow} from 'lucide-react';
import {areaUnits,inr,tierUpperFloorRatePaise,type Catalog,type EstimateInput} from '@/lib/estimate';
import {CALC_TEXT,type CalcLang} from '@/lib/calculator-i18n';

const format=new Intl.NumberFormat('en-IN',{maximumFractionDigits:2});

export function AreaConversions({value,unit,label,lang='en'}:{value:string;unit:EstimateInput['unit'];label:string;lang?:CalcLang}) {
  const t=CALC_TEXT[lang];
  const feet=Number(value)*areaUnits[unit].factor;
  return <dl className="estimate-readouts" aria-label={label}>
    {(['sqft','sqyd','cent'] as const).map(key=><div key={key}><dt>{t.units[key]}</dt>
      <dd>{feet>0?format.format(feet/areaUnits[key].factor):'—'}</dd></div>)}
  </dl>;
}

export function FloorDrawing({floors}:{floors:number}) {
  const bottom=70, top=bottom-13*floors;
  return <svg className="floor-drawing" viewBox="0 0 86 80" aria-hidden="true" fill="none">
    <rect x="16" y={top} width="54" height={13*floors} rx="2" fill="var(--floor-fill,#e0f2f8)" stroke="currentColor" strokeWidth="1.5"/>
    {floors===1?<path d={`M11 ${top+1} L43 ${top-17} 75 ${top+1} Z`} fill="var(--floor-roof,#aacfe2)" stroke="currentColor" strokeWidth="1.5"/>:
      <path d={`M12 ${top}h62m-49-4h36`} stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>}
    {Array.from({length:floors},(_,i)=>{const y=top+i*13;return <g key={i} stroke="currentColor" strokeWidth="1.3">
      {i>0&&<path d={`M16 ${y}h54`}/>}
      <rect x="22" y={y+4} width="9" height="5" rx="1" fill="white"/>
      {i===floors-1?<path d={`M39 ${bottom}v-8h8v8`} fill="var(--floor-roof,#aacfe2)"/>:<rect x="38" y={y+4} width="10" height="5" rx="1" fill="white"/>}
      <rect x="55" y={y+4} width="9" height="5" rx="1" fill="white"/>
    </g>;})}
    <path d="M7 72h72" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>;
}

export function ExtraIcon({extra}:{extra:Catalog['extras'][number]}) {
  const key=extra.id.toLowerCase();
  const Icon=extra.area.includes('parking')?CarFront:extra.area==='headroom'?MoveUp:key.includes('solar')?SolarPanel:
    key.includes('cctv')?Video:key.includes('automation')?Workflow:key.includes('lift')?Building2:
    extra.unit==='litre'||extra.unit==='household'?Droplets:extra.unit==='rft'||key.includes('gate')?Grid2X2:CirclePlus;
  return <span className="estimate-icon" aria-hidden="true"><Icon size={18}/></span>;
}

type Tier=Catalog['tiers'][number];
export function PackageDetails({tier,specs,duration,planning=false,lang='en'}:{tier:Tier;specs:Catalog['specs'];duration?:string;planning?:boolean;lang?:CalcLang}) {
  const t=CALC_TEXT[lang];
  const rows=specs.filter(spec=>Boolean(tier.specs[spec.id]?.trim()));
  const groups=Array.from(new Set(rows.map(spec=>spec.group)));
  const [group,setGroup]=useState<string|null>(()=>typeof window!=='undefined'&&window.innerWidth<=720?null:(groups[0]??null));
  const upperRate=tierUpperFloorRatePaise(tier);
  return <section className="package-detail" data-tier={tier.id} aria-label={tier.name+' package details'}>
    <div className="package-detail-rate">
      <House size={24} aria-hidden="true"/><h3>{t.tierNames[tier.id]??tier.name}</h3><strong>{inr(tier.ratePaise!)} <small>{t.perSqft}{upperRate!==null?` (${t.groundTag})`:''}</small></strong>
      {upperRate!==null&&<strong>{inr(upperRate)} <small>{t.perSqft} ({t.upperFloorsTag})</small></strong>}
      {duration&&<p>{duration}</p>}{!planning&&tier.description&&<p>{tier.description}</p>}
    </div>
    <div className="package-detail-scope">
      {planning&&tier.description&&<p>{tier.description}</p>}
      {groups.length>0&&<>
        <div className="package-groups" role="group" aria-label="Specification groups">{groups.map(name=><button type="button" key={name} aria-pressed={group===name} onClick={()=>setGroup(group===name?null:name)}>{t.specGroups[name]??name}</button>)}</div>
        {group&&<dl className="package-specs">{rows.filter(row=>row.group===group).map(row=><div key={row.id}><dt><Grid2X2 aria-hidden="true" size={15}/>{row.name}</dt><dd>{tier.specs[row.id]}</dd></div>)}</dl>}
      </>}
      {tier.includes.length>0&&<><h4>{t.includedWork}</h4><ul className="package-includes">{tier.includes.map((item,i)=><li key={i}><Check size={14} aria-hidden="true"/>{item}</li>)}</ul></>}
      {tier.excludes.length>0&&<><h4>{t.quotedSeparately}</h4><p>{tier.excludes.join(' · ')}</p></>}
      {groups.length===0&&tier.includes.length===0&&tier.excludes.length===0&&<p>{t.askForScope}</p>}
    </div>
  </section>;
}
