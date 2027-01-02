'use client';
import {useState} from 'react';
import Link from 'next/link';
import {inr,sqft,designFee,tierUpperFloorRatePaise,type Catalog,type Report} from '@/lib/estimate';
import {CALC_TEXT,type CalcLang} from '@/lib/calculator-i18n';

export function ReportView({report,lang='en'}:{report:Report;lang?:CalcLang}) {
  const t=CALC_TEXT[lang];
  const partial=report.taxUnconfigured||report.unknown.length>0;
  const base=report.lines[0]?.paise??0;
  const extraCost=report.subtotalPaise-base;
  const monthly=report.duration?Math.round(report.totalPaise/((report.duration.min+report.duration.max)/2/30.4375)):null;
  return <>
    <section className="estimate-total">
      <span>{partial?t.knownCost:t.estimatedCost}</span>
      <strong>{inr(report.totalPaise)}</strong>
      <dl><div><dt>{t.baseConstruction}</dt><dd>{inr(base)}</dd></div><div><dt>{t.pricedExtras}</dt><dd>{inr(extraCost)}</dd></div>
        <div><dt>{t.configuration}</dt><dd>{report.floors.length===1?t.groundOnly:t.groundPlus(report.floors.length-1)}</dd></div>
      </dl>
    </section>
    <div className="metrics"><div><small>{t.measuredBuiltUp}</small><strong>{sqft(report.measuredArea)} sq.ft</strong></div><div><small>{t.baseBillable}</small><strong>{sqft(report.baseArea)} sq.ft</strong></div><div><small>{t.sidebarPlotArea}</small><strong>{report.plot===null?'—':sqft(report.plot)+' sq.ft'}</strong></div></div>
    {report.coverage!=null&&<p>Approximate plot coverage {report.coverage}% · Built-up to plot ratio {report.areaRatio}. These describe the entered areas. Ask the engineer about approval requirements.</p>}
    {report.separatelyRatedArea>0&&<p>Separately rated area {sqft(report.separatelyRatedArea)} sq.ft</p>}
    <h3>{t.costBreakdown}</h3><div className="table-scroll"><table><thead><tr><th scope="col">{t.itemCol}</th><th scope="col">{t.amountCol}</th></tr></thead><tbody>
      {report.lines.map((l,i)=><tr key={i}><td>{l.name}</td><td>{inr(l.paise)}</td></tr>)}
      {report.includedTaxPaise>0&&<tr><td>{t.taxIncluded}</td><td>{inr(report.includedTaxPaise)}</td></tr>}
      {report.addedTaxPaise>0&&<tr><td>{t.additionalTax}</td><td>{inr(report.addedTaxPaise)}</td></tr>}
    </tbody></table></div>
    {report.taxUnconfigured&&<p className="notice">{t.taxPending}</p>}
    {report.unknown.length>0&&<p className="notice">{t.customQuoteRequired(report.unknown.join(', '))}</p>}
    {report.phase.length>0&&<section className="estimate-phases"><h3>{t.costByPhase}</h3>
      <ol>{report.phase.map((phase,i)=>{
        const share=base>0?phase.paise/base*100:0;
        return <li key={i}><div><strong>{phase.name}</strong><span>{inr(phase.paise)} · {share.toFixed(1)}%</span></div>
          <meter aria-label={phase.name+' share of base cost'} min={0} max={100} value={share}/></li>;
      })}</ol>
    </section>}
    <section className="estimate-schedule"><h3>{t.constructionTimeframe}</h3>
      <p>{report.duration?t.indicativeDuration(report.duration.min,report.duration.max):t.discussSchedule}</p>
      {!!report.schedule?.length&&<ol>{report.schedule.map((phase,i)=><li key={i}>{phase.name} <strong>{t.dayRange(phase.fromDay,phase.throughDay)}</strong></li>)}</ol>}
      {monthly!==null&&<p>Average {partial?'known costs':'estimated costs'} over the midpoint of that range: <strong>{inr(monthly)} per month</strong>. Actual milestone payments vary.</p>}
    </section>
    {report.compare.length>0&&<><h3>{t.otherPackages}</h3><table><tbody>{report.compare.map(x=><tr key={x.tier}><th scope="row">{x.tier}</th><td>{x.totalPaise===null?t.unavailable:inr(x.totalPaise)+(x.qualified?' (known amount)':'')}</td></tr>)}</tbody></table></>}
    {!!report.materials?.length&&<section className="estimate-phases"><h3>{t.materialAllowances}</h3><p>{t.materialAllowancesNote}</p><ul>{report.materials.map((m,i)=><li key={i}>{m.name} <strong>{sqft(m.quantityHundredths)} {m.unit}</strong></li>)}</ul></section>}
    {!!report.specs?.length&&<section><h3>{t.materialSpecs} ({report.tier})</h3>
      {Array.from(report.specs.reduce((map,item)=>{const list=map.get(item.group)??[];list.push(item);map.set(item.group,list);return map;},new Map<string,typeof report.specs>())).map(([group,items])=>
        <div key={group} style={{marginBottom:'14px'}}>
          <h4 style={{margin:'8px 0 6px'}}>{group}</h4>
          <table><tbody>{items.map((item,idx)=><tr key={idx}><th scope="row">{item.name}</th><td>{item.brand}</td></tr>)}</tbody></table>
        </div>
      )}
    </section>}
    {report.includes.length>0&&<><h3>{t.inclusions}</h3><ul>{report.includes.map(x=><li key={x}>{x}</li>)}</ul></>}
    {report.excludes.length>0&&<><h3>{t.exclusions}</h3><ul>{report.excludes.map(x=><li key={x}>{x}</li>)}</ul></>}
    <p>{report.disclaimer} <Link href="/estimate-disclaimer">{t.estimateConditions}</Link></p>
  </>;
}

export function PackageCompare({config,family,version}:{config:Catalog;family:string;version:string}) {
  const [diff,setDiff]=useState(false);
  const [compare,setCompare]=useState<string[]>([]);
  const [value,setValue]=useState(String(config.designArea.min));
  const {min,max,step}=config.designArea;
  const area=Number(value);
  const valid=Number.isInteger(area)&&area>=min&&area<=max&&(area-min)%step===0;
  const tiers=config.tiers.filter(t=>!compare.length||compare.includes(t.id));
  const specRows=config.specs.filter(s=>!diff||new Set(tiers.map(t=>(t.specs[s.id]??'').trim().toLowerCase())).size>1);
  return <div className="pricing-body">
    {family==='design'&&<div className="panel form-stack"><h2>Estimate design fees</h2><label>Built-up area in sq.ft<input type="number" min={min} max={max} step={step} value={value} onChange={e=>setValue(e.target.value)}/></label><label>Adjust built-up area<input type="range" min={min} max={max} step={step} value={valid?area:min} onChange={e=>setValue(e.target.value)}/></label>{!valid&&<p className="error">Enter a supported area from {min} to {max} sq.ft in increments of {step}.</p>}</div>}
    <div className="entry-grid">{config.tiers.map(t=>{const upperRate=t.ratePaise!==null?tierUpperFloorRatePaise(t):null;return <article className="panel" key={t.id}><h2>{t.name}</h2><p>{t.description}</p>
      <p><strong>{t.ratePaise===null?'Custom quote':inr(t.ratePaise)+(t.unit==='area'?(upperRate!==null?' / sq.ft (Ground)':' / sq.ft'):' fixed')}{upperRate!==null?' · '+inr(upperRate)+' / sq.ft (1st–3rd floors)':''}</strong></p>
      <p>{t.tax.mode==='unknown'?'Tax treatment pending':(t.tax.bps/100)+'% tax '+(t.tax.mode==='included'?'included':'additional')}</p>
      {family==='design'&&valid&&designFee(t,area)!==null&&<p><strong>{inr(designFee(t,area)!)}</strong> indicative design fee</p>}
      {t.includes.length>0&&<><h3>Includes</h3><ul>{t.includes.map(x=><li key={x}>{x}</li>)}</ul></>}
      {t.excludes.length>0&&<><h3>Excludes</h3><ul>{t.excludes.map(x=><li key={x}>{x}</li>)}</ul></>}
      <div className="actions"><Link className="button button-outline" href={'/contact?tier='+t.id+'&version='+version+(family==='design'&&valid?'&area='+area:'')}>Enquire</Link>{family==='residential'&&t.eligible&&t.unit==='area'&&<Link href={'/cost-calculator?tier='+t.id} className="text-link">Estimate</Link>}</div>
    </article>;})}</div>
    {config.specs.length>0&&<><h2>Compare specifications</h2><div className="filter-row">
      <label>First package<select value={compare[0]||''} onChange={e=>setCompare(e.target.value?[e.target.value,compare[1]||''].filter(Boolean):[])}><option value="">All packages</option>{config.tiers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label>Second package<select disabled={!compare.length} value={compare[1]||''} onChange={e=>setCompare([compare[0],e.target.value].filter(Boolean))}><option value="">Choose package</option>{config.tiers.filter(t=>t.id!==compare[0]).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label className="check"><input type="checkbox" checked={diff} onChange={e=>setDiff(e.target.checked)}/>Only differences</label>
    </div><div className="table-scroll" tabIndex={0} aria-label="Package specification comparison"><table><thead><tr><th scope="col">Specification</th>{tiers.map(t=><th scope="col" key={t.id}>{t.name}</th>)}</tr></thead><tbody>
      {specRows.map(s=><tr key={s.id}><th scope="row"><small>{s.group}</small><br/>{s.name}</th>{tiers.map(t=><td key={t.id}>{t.specs[s.id]||'Ask for details'}</td>)}</tr>)}
    </tbody></table></div>{!specRows.length&&<p>No differences in the selected specifications.</p>}</>}
    <p className="muted">{config.disclaimer}</p>
  </div>;
}
