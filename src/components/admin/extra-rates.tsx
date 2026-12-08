'use client';

import {useState} from 'react';
import {missingConstructionExtras} from '@/lib/construction-extra-options';
import type {Catalog} from '@/lib/estimate';

type Extra=Catalog['extras'][number];
export function paise(value:string):number|null {
  const match=/^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(value);
  if(!match)return value===''?null:-1;
  return Number(match[1])*100+Number((match[2]??'').padEnd(2,'0'));
}
function empty():Extra {
  return {id:'',name:'',description:'',unit:'fixed',ratePaise:null,min:'1',max:'1',area:'none',
    included:[],overrides:{},free:false,brackets:[],tax:{mode:'unknown',bps:0}};
}
export function ExtraRates({items,onChange,markDirty,tierIds}:{items:Extra[];onChange:(items:Extra[])=>void;markDirty:()=>void;tierIds:string[]}) {
  const [keys,setKeys]=useState(items.map((_,i)=>String(i)));
  const [raw,setRaw]=useState(JSON.stringify(items.map(item=>({id:item.id,overrides:item.overrides,brackets:item.brackets})),null,2));
  const [error,setError]=useState('');
  function update(i:number,fields:Partial<Extra>){
    onChange(items.map((item,n)=>n===i?{...item,...fields}:item));
    markDirty();
  }
  const suggestions=missingConstructionExtras(items);
  return <fieldset><legend>Construction extras</legend>
    {items.map((item,i)=><div className="panel form-stack" key={keys[i]}>
      <div className="form-grid">
        <label>Extra name<input value={item.name} onChange={e=>update(i,{name:e.target.value})}/></label>
        <label>Extra ID<input value={item.id} onChange={e=>update(i,{id:e.target.value})}/></label>
        <label>Unit<select value={item.unit} onChange={e=>{const unit=e.target.value as Extra['unit'];update(i,{unit,area:unit==='sqft'?item.area:'none',useTierRate:unit==='sqft'&&item.useTierRate,...(unit==='fixed'?{min:'1',max:'1'}:{})});}}>
          <option value="fixed">Fixed charge</option><option value="sqft">Square foot</option><option value="rft">Running foot</option><option value="litre">Litre</option><option value="household">Household size</option>
        </select></label>
        {item.useTierRate?<p>Rate follows the selected construction package.</p>:<label>Default rate in INR (blank for custom quote)<input type="text" inputMode="decimal" defaultValue={item.ratePaise===null?'':(item.ratePaise/100).toString()} onChange={e=>update(i,{ratePaise:paise(e.target.value)})}/></label>}
        {item.unit!=='fixed'&&<><label>Minimum quantity<input inputMode="decimal" value={item.min} onChange={e=>update(i,{min:e.target.value})}/></label><label>Maximum quantity<input inputMode="decimal" value={item.max} onChange={e=>update(i,{max:e.target.value})}/></label></>}
        {item.unit==='sqft'&&<label>Area treatment<select value={item.area} onChange={e=>update(i,{area:e.target.value as Extra['area']})}><option value="none">No floor-area adjustment</option><option value="parking">Covered parking</option><option value="open-parking">Open parking</option><option value="headroom">Headroom</option></select></label>}
        <label>Alternative group (optional)<input value={item.group??''} onChange={e=>update(i,{group:e.target.value||undefined})}/></label>
        <label>Required extra (optional)<select value={item.requires??''} onChange={e=>update(i,{requires:e.target.value||undefined})}><option value="">None</option>{items.filter((x,n)=>i!==n&&x.id).map(x=><option key={x.id} value={x.id}>{x.name||x.id}</option>)}</select></label>
        <label>Tax treatment<select value={item.tax.mode} onChange={e=>update(i,{tax:{mode:e.target.value as Extra['tax']['mode'],bps:e.target.value==='unknown'?0:item.tax.bps}})}><option value="unknown">Not configured</option><option value="included">Included</option><option value="exclusive">Additional</option></select></label>
        {item.tax.mode!=='unknown'&&<label>Tax percentage<input inputMode="decimal" defaultValue={String(item.tax.bps/100)} onChange={e=>update(i,{tax:{...item.tax,bps:paise(e.target.value)??-1}})}/></label>}
      </div>
      {item.unit==='sqft'&&<label className="check"><input type="checkbox" checked={Boolean(item.useTierRate)} onChange={e=>update(i,{useTierRate:e.target.checked})}/>Use the selected package rate per sq.ft</label>}
      <label>Description<textarea value={item.description} onChange={e=>update(i,{description:e.target.value})}/></label>
      <label className="check"><input type="checkbox" checked={item.free} onChange={e=>update(i,{free:e.target.checked})}/>Zero charge approved if configured</label>
      {tierIds.length>0&&<fieldset><legend>Included in packages</legend>{tierIds.map(tier=><label className="check" key={tier}><input type="checkbox" checked={item.included.includes(tier)} onChange={e=>update(i,{included:e.target.checked?[...item.included,tier]:item.included.filter(x=>x!==tier)})}/>{tier}</label>)}</fieldset>}
      <button type="button" className="text-button" onClick={()=>{onChange(items.filter((_,n)=>n!==i));setKeys(keys.filter((_,n)=>n!==i));markDirty();}}>Remove extra</button>
    </div>)}
    <div><button className="button button-outline" type="button" onClick={()=>{onChange([...items,empty()]);setKeys([...keys,crypto.randomUUID()]);markDirty();}}>Add extra</button>
      {suggestions.length>0&&<button className="button button-outline" type="button" onClick={()=>{
        onChange([...items,...suggestions]);setKeys([...keys,...suggestions.map(()=>crypto.randomUUID())]);markDirty();
      }}>Add common construction extras</button>}
      <p>Review quantity limits, rates and package rules before publishing. Blank rates are shown as custom quotes.</p></div>
    <details><summary>Tier overrides and household brackets</summary>
      <p>Load the current rules, then edit their precise paise values. Each entry must match an extra ID.</p>
      <button className="button button-outline button-small" onClick={()=>setRaw(JSON.stringify(items.map(item=>({id:item.id,overrides:item.overrides,brackets:item.brackets})),null,2))}>Load current rules</button>
      <label>Extra pricing overrides (JSON)<textarea className="code-input" value={raw} rows={6} onChange={e=>setRaw(e.target.value)}/></label>
      <button className="button button-outline button-small" onClick={()=>{
        setError('');
        try {
          const rules=JSON.parse(raw) as Pick<Extra,'id'|'overrides'|'brackets'>[];
          if(!Array.isArray(rules)||rules.some(rule=>!items.some(item=>item.id===rule.id)))throw new Error();
          onChange(items.map(item=>{const rule=rules.find(rule=>rule.id===item.id);return rule?{...item,overrides:rule.overrides,brackets:rule.brackets}:item;}));markDirty();
        }catch{setError('Enter an array of rules using existing extra IDs.');}
      }}>Apply advanced rates</button>
      {error&&<p role="alert" className="error">{error}</p>}
    </details>
  </fieldset>;
}
