'use client';

import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Building2,Calculator,Download,House,Layers3,Package,SlidersHorizontal,UserRound} from 'lucide-react';
import {areaUnits,calculate,defaultGeometry,eligibleTiers,estimateReport,extraBaseRate,fixedExtraArea,inr,previewExtra,sqft,tierUpperFloorRatePaise,type Catalog,type EstimateInput,type Report} from '@/lib/estimate';
import {LeadForm,post} from './forms';
import {EstimateProgress,QuantityField} from './estimate-controls';
import {AreaConversions,ExtraIcon,FloorDrawing,PackageDetails} from './estimate-details';
import pkgStyles from './calculator-packages.module.css';
import './calculator-page.css';
import {ReportView} from './calculator';

const OWNER_WHATSAPP='919791466531';
const titles=['Set your site dimensions','Choose how many floors','Choose a construction package','Any extra requirements?','Your contact details'];
const plotPresets=[600,800,1200,1500,2000,2400];
const floorPresets=[600,800,1200,1500,2000,2500];
const stageIcons=[House,Layers3,Package,SlidersHorizontal,UserRound];
const stageNotes=['Enter the plot size and the area to be built at ground level.','Choose a floor count and adjust upper floors if needed.','Compare the rates and review the scope for each package.','These add-ons are on top of the base construction estimate.','Enter your details to send your requirements and view your estimation report.'];
type Selection=EstimateInput['extras'][number];
type Saved={id:string;token:string;effective:string;report:Report};
type PlanningResult={report:Report;id?:never;token?:never;effective?:never};
const packageIcons=new Map([['standard',House],['premium',Building2]]);

export function CalculatorWizard({config,version,effective,preset,enabled}:{config?:Catalog;version?:string;effective?:string;preset?:string;enabled:boolean}) {
  const limits=config?.geometry??defaultGeometry;
  const [step,setStep]=useState(0);
  const [unit,setUnit]=useState<EstimateInput['unit']>('sqft');
  const [plot,setPlot]=useState('');
  const [count,setCount]=useState(limits.floors.min);
  const [equal,setEqual]=useState(true);
  const [areas,setAreas]=useState(['','','','']);
  const [tier,setTier]=useState(preset??config?.tiers.find(t=>t.eligible&&t.unit==='area')?.id??'');
  const [extras,setExtras]=useState<Selection[]>([]);
  const [clientName,setClientName]=useState('');
  const [clientPhone,setClientPhone]=useState('');
  const [clientLocation,setClientLocation]=useState('');
  const [clientNotes,setClientNotes]=useState('');
  const [result,setResult]=useState<Saved|PlanningResult|null>(null);
  const [quote,setQuote]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [stale,setStale]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const workspaceRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const el=workspaceRef.current;
    if(!el)return;
    let rafId=0;
    let cancelled=false;
    const cancel=()=>{cancelled=true;if(rafId)cancelAnimationFrame(rafId);};
    window.addEventListener('wheel',cancel,{passive:true,once:true});
    window.addEventListener('touchstart',cancel,{passive:true,once:true});
    const timer=window.setTimeout(()=>{
      if(cancelled)return;
      const targetY=Math.max(0,el.getBoundingClientRect().top+window.scrollY-88);
      if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        window.scrollTo(0,targetY);return;
      }
      const startY=window.scrollY;
      const distance=targetY-startY;
      if(Math.abs(distance)<12)return;
      const duration=950;
      const start=performance.now();
      const tick=(now:number)=>{
        if(cancelled)return;
        const t=Math.min(1,(now-start)/duration);
        const eased=1-Math.pow(1-t,4);
        window.scrollTo(0,startY+distance*eased);
        if(t<1)rafId=requestAnimationFrame(tick);
      };
      rafId=requestAnimationFrame(tick);
    },180);
    return ()=>{
      cancel();
      window.clearTimeout(timer);
      window.removeEventListener('wheel',cancel);
      window.removeEventListener('touchstart',cancel);
    };
  },[]);
  const floors=equal?Array.from({length:count},()=>areas[0]):areas.slice(0,count);
  const available=config?eligibleTiers(config,floors,unit):[];
  const activeTier=available.find(item=>item.id===tier);
  const StageIcon=stageIcons[step];
  const schedule=config?.duration;
  const duration=schedule?'Indicative duration: '+(schedule.min+(count-1)*schedule.perAdditionalFloor)+'–'+(schedule.max+(count-1)*schedule.perAdditionalFloor)+' days':undefined;
  const measure=areaUnits[unit];
  const minimum=(sqft:number)=>Math.ceil(sqft/measure.factor*100)/100;
  const maximum=(sqft:number)=>Math.floor(sqft/measure.factor*100)/100;
  const enteredArea=floors.reduce((sum,value)=>sum+Number(value),0);
  const parkingOptions=config?.extras.filter(item=>item.area==='parking'||item.area==='open-parking')??[];
  const addedCovered=parkingOptions.filter(item=>item.area==='parking').reduce((sum,item)=>{
    const selection=extras.find(extra=>extra.id===item.id&&extra.placement==='additional');
    return sum+Number(selection?.quantity??0)/(fixedExtraArea(item)?measure.factor:1);
  },0);
  const footprint=Number(areas[0])+addedCovered;
  const format=new Intl.NumberFormat('en-IN',{maximumFractionDigits:2});
  const input:EstimateInput={plot:plot||undefined,unit,floors,tier,extras};
  let draft:ReturnType<typeof calculate>|null=null;
  if(step>=2&&config&&activeTier) {
    try {draft=calculate(input,config);} catch { /* The final server action reports validation errors. */ }
  }

  function focusHeading() {requestAnimationFrame(()=>heading.current?.focus());}
  function navigate(next:number) {setStep(next);setError('');focusHeading();}
  function setArea(index:number,value:string) {setAreas(old=>old.map((area,i)=>i===index?value:area));}
  function changeUnit(next:EstimateInput['unit']) {
    const factor=measure.factor/areaUnits[next].factor;
    const convert=(value:string)=>value?String(Math.round(Number(value)*factor*100)/100):'';
    setPlot(convert(plot));
    setAreas(old=>old.map(convert));
    setExtras(old=>old.map(extra=>{
      const rule=config?.extras.find(item=>item.id===extra.id);
      return rule?.unit==='sqft'&&!fixedExtraArea(rule)?{...extra,quantity:convert(extra.quantity)}:extra;
    }));
    setUnit(next);
  }
  function advance() {
    if(step<=1&&plot&&footprint>Number(plot)){
      setError('The ground floor and any additional covered parking must fit within the plot.');return;
    }
    if(step===1&&!activeTier)setTier(available[0]?.id??'');
    navigate(step+1);
  }
  function sendWhatsAppReport(report:Report) {
    const floorLines=report.floors.map((areaHundredths,i)=>
      `  • ${i===0?'Ground Floor':`Floor ${i}`}: ${sqft(areaHundredths)} sq.ft`
    );
    const selectedExtras=extras.map(sel=>{
      const ex=config?.extras.find(e=>e.id===sel.id);
      return ex?`  • ${ex.name}${ex.unit!=='fixed'&&!fixedExtraArea(ex)?` (${sel.quantity} ${ex.unit})`:''}`:null;
    }).filter((item):item is string=>Boolean(item));
    const lines=[
      '*New Construction Estimate — FM Builders*',
      '',
      '*Client Details*',
      `• Name: ${clientName.trim()}`,
      `• Phone: ${clientPhone.trim()}`,
      `• Location: ${clientLocation.trim()}`,
      ...(clientNotes.trim()?[`• Notes: ${clientNotes.trim()}`]:[]),
      '',
      '*Project Summary*',
      `• Package: ${report.tier}`,
      ...(report.plot!==null?[`• Plot Area: ${sqft(report.plot)} sq.ft`]:[]),
      `• Floors: ${report.floors.length===1?'Ground only':`Ground + ${report.floors.length-1}`}`,
      ...floorLines,
      `• Total Built-up Area: ${sqft(report.measuredArea)} sq.ft`,
      ...(selectedExtras.length>0?['','*Selected Extras*',...selectedExtras]:[]),
      '',
      '*Estimated Cost*',
      `• Total: ${inr(report.totalPaise)}`,
    ];
    window.open(`https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`,'_blank','noopener,noreferrer');
  }
  async function generate() {
    if(!config)return;
    const digits=clientPhone.replace(/\D/g,'');
    if(!clientName.trim()||digits.length<10||!clientLocation.trim()){
      setError('Please enter your name, a valid 10-digit mobile number, and your location.');
      return;
    }
    setError('');
    if(!version){
      try {
        const report=estimateReport(input,config);
        sendWhatsAppReport(report);
        setResult({report});
        focusHeading();
      } catch (error) {
        setError(error instanceof Error?error.message:'Could not generate the estimate.');
      }
      return;
    }
    setBusy(true);setError('');setStale(false);
    try {
      const {response,data}=await post('/api/public/estimate',{version,input});
      if(!response.ok){setError(data.error||'Could not generate the estimate.');setStale(response.status===409);return;}
      sendWhatsAppReport(data.report);
      setResult(data);setQuote(false);focusHeading();
    } catch {setError('Could not generate the estimate. Please retry.');}
    finally {setBusy(false);}
  }
  async function download() {
    if(!result?.token)return;
    setBusy(true);setError('');
    try {
      const response=await fetch('/api/public/pdf',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:result.id,token:result.token})});
      if(!response.ok)throw new Error();
      const url=URL.createObjectURL(await response.blob());
      const anchor=document.createElement('a');anchor.href=url;anchor.download='fm-builders-estimate.pdf';anchor.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch {setError('Could not download the PDF. You can retry or print this estimate.');}
    finally {setBusy(false);}
  }

  function extraCard(extra:Catalog['extras'][number],showPrice:boolean) {
    const selection=extras.find(item=>item.id===extra.id);
    const area=extra.unit==='sqft';
    const fixedArea=fixedExtraArea(extra);
    const overlap=extra.area==='parking'||extra.area==='headroom';
    const exclusive=extras.some(item=>{
      const chosen=config?.extras.find(e=>e.id===item.id);
      return chosen?.id!==extra.id&&(Boolean(extra.group&&extra.group===chosen?.group)||Boolean(overlap&&extra.area===chosen?.area));
    });
    const overridden=Object.hasOwn(extra.overrides,tier);
    const price=extraBaseRate(extra,activeTier);
    const parking=extra.area==='parking'||extra.area==='open-parking';
    const parkingFeet=Number(selection?.quantity??0)*(fixedArea?1:measure.factor);
    const quoted=selection&&activeTier?previewExtra(extra,activeTier,selection.quantity,unit):null;
    const included=extra.included.includes(tier);
    const fixedCost=fixedArea&&activeTier?previewExtra(extra,activeTier,extra.min,unit):null;
    const amount=included?'Included in package':extra.brackets.length&&!overridden?'By household size':price===null?'Custom quote':
      fixedCost!==null?format.format(Number(extra.min))+' sq.ft × '+inr(price)+'/sq.ft = '+inr(fixedCost):
      extra.unit==='fixed'?'+'+inr(price):inr(price)+' per '+({sqft:'sq.ft',rft:'running foot',litre:'litre',household:'person'}[extra.unit]);
    const min=area?minimum(Number(extra.min)):Number(extra.min);
    const max=area?maximum(Number(extra.max)):Number(extra.max);
    return <div className="estimate-extra" key={extra.id} data-selected={Boolean(selection)}>
      <label className="check"><input type="checkbox" checked={Boolean(selection)} disabled={!selection&&exclusive}
        onChange={event=>{
          const checked=event.target.checked;
          setExtras(old=>checked?[...old,{id:extra.id,quantity:extra.unit==='fixed'?'1':fixedArea?extra.min:String(min),...(overlap?{placement:'additional' as const}:{})}]:old.filter(item=>item.id!==extra.id));
        }}/><ExtraIcon extra={extra}/><span className="estimate-extra-label"><strong>{extra.name}</strong>{(showPrice||parking&&activeTier)&&<span className="estimate-rate">{amount}</span>}</span></label>
      {extra.description&&<p>{extra.description}</p>}
      {exclusive&&<p>Clear the other selected option to choose this one.</p>}
      {selection&&extra.unit!=='fixed'&&!fixedArea&&<QuantityField label={extra.name+' quantity ('+(area?measure.symbol:extra.unit)+')'} min={min} max={max}
        increment={extra.unit==='household'?1:.01} value={selection.quantity}
        choices={parking&&unit==='sqft'?[200,400,600,800]:[]} choiceLabel={choice=>choice/200+' '+(choice===200?'car':'cars')+' ('+choice+' sq.ft)'}
        onChange={quantity=>setExtras(old=>old.map(item=>item.id===extra.id?{...item,quantity}:item))}/>}
      {selection&&overlap&&!(fixedArea&&extra.area==='headroom')&&<label>How is {extra.name.toLowerCase()} measured?<select value={selection.placement}
        onChange={event=>{const placement=event.target.value as Selection['placement'];setExtras(old=>old.map(item=>item.id===extra.id?{...item,placement}:item));}}>
          <option value="additional">Additional to the entered floor area</option><option value="inside">Already included in the entered floor area</option>
        </select></label>}
      {selection&&parking&&<><dl className="estimate-readouts" aria-label={extra.name+' summary'}>
        <div><dt>Parking area</dt><dd>{format.format(parkingFeet)} sq.ft</dd></div>
        <div><dt>Car spaces (approx.)</dt><dd>{Math.floor(parkingFeet/200)}</dd></div>
        <div><dt>Known parking cost</dt><dd>{quoted===null?'—':inr(quoted)}</dd></div>
      </dl><p>Space count uses 200 sq.ft per car for planning. Actual parking layout depends on the site.</p></>}
      {selection&&!parking&&!fixedArea&&quoted!==null&&<p className="extra-total">Known cost for this selection <strong>{inr(quoted)}</strong></p>}
    </div>;
  }

  if(result)return <div className="estimate-workspace"><EstimateProgress step={5}/><div className="calculator-panel estimate-report">
    <h2 ref={heading} tabIndex={-1}>Your construction estimate</h2>
    <p>{result.report.tier} · {inr(result.report.ratePaise)} per sq.ft{result.report.upperFloorRatePaise && result.report.floors.length > 1 ? ` (Ground) · ${inr(result.report.upperFloorRatePaise)} per sq.ft (1st–3rd floors)` : ''} {result.effective?'· Rate effective '+new Date(result.effective).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'}):'· Planning estimate'}</p>
    {result.id&&<p>Reference <span className="wrap-word">{result.id}</span></p>}
    <ReportView report={result.report}/>
    {error&&<p className="notice error" role="alert">{error}</p>}
    <div className="actions no-print">{result.token?<><button className="button" disabled={busy} onClick={download}><Download size={17}/> Download PDF</button><button className="button button-outline" onClick={()=>setQuote(v=>!v)} aria-expanded={quote}>Request a detailed quote</button></>:<Link className="button" href="/contact?service=estimation-budgeting">Request a detailed quote</Link>}<button className="button button-outline" onClick={()=>{setResult(null);navigate(0);}}>Edit estimate</button><button className="text-button" onClick={()=>window.print()}>{result.token?'Print':'Print or save as PDF'}</button></div>
    {quote&&<div className="inset"><LeadForm source="calculator" type="ESTIMATE" enabled={enabled} estimateToken={result.token}/></div>}
  </div></div>;

  const blocked=step===2&&!activeTier;
  return <div className="estimate-workspace" ref={workspaceRef}>
    <EstimateProgress step={step}/>
    <div className="estimate-layout">
      <form className="estimate-stage form-stack" onSubmit={event=>{event.preventDefault();if(blocked||busy)return;if(step<4)advance();else void generate();}}>
        <div key={step} className="calc-step-stage">
        <header className="estimate-stage-heading"><span className="estimate-icon" aria-hidden="true"><StageIcon size={23}/></span><div>
          <h2 ref={heading} tabIndex={-1}>{titles[step]}</h2><p>{stageNotes[step]}</p>
        </div></header>
        {step===0&&<>
          <label>Area unit<select value={unit} onChange={event=>changeUnit(event.target.value as typeof unit)}>{Object.entries(areaUnits).map(([key,value])=><option key={key} value={key}>{value.label}</option>)}</select></label>
          <div className="estimate-area-fields">
            <div><QuantityField label={'Plot area in '+measure.symbol+' (optional)'} optional value={plot} onChange={setPlot} min={minimum(10)} max={maximum(limits.maxPlot)} choices={unit==='sqft'?plotPresets:[]} placeholder={unit==='sqft'?'e.g. 1200':undefined}/>
              <AreaConversions label="Plot area conversion" value={plot} unit={unit}/></div>
            <div><QuantityField label={'Ground floor area in '+measure.symbol} value={areas[0]} onChange={value=>setArea(0,value)} min={minimum(limits.minFloor)} max={maximum(limits.maxFloor)} choices={unit==='sqft'?floorPresets:[]} placeholder={unit==='sqft'?'e.g. 1000':undefined}/>
              <AreaConversions label="Ground floor area conversion" value={areas[0]} unit={unit}/></div>
          </div>
          {Number(plot)>0&&footprint>0&&<p className="estimate-ratios">Ground coverage <strong>{format.format(footprint/Number(plot)*100)}%</strong> · Floor area ratio <strong>{format.format((enteredArea+addedCovered)/Number(plot))}</strong></p>}
          {parkingOptions.length>0&&<fieldset><legend>Parking (optional)</legend>{parkingOptions.map(item=>extraCard(item,false))}<p>Parking prices depend on the package selected in step 3.</p></fieldset>}
        </>}
        {step===1&&<>
          <div className="selected-floor"><FloorDrawing floors={count}/><div><strong>{count===1?'Ground only':'Ground + '+(count-1)}</strong><span>{count} {count===1?'floor':'floors'} · {format.format(enteredArea)} {measure.symbol}</span>{duration&&<p>{duration}</p>}</div></div>
          <fieldset><legend>Number of floors</legend><div className="estimate-options floor-options">
            {Array.from({length:limits.floors.max-limits.floors.min+1},(_,i)=>limits.floors.min+i).map(n=><label className="estimate-option" key={n}>
              <input type="radio" name="floors" checked={count===n} onChange={()=>setCount(n)}/><FloorDrawing floors={n}/><span><strong>{n===1?'Ground only':'Ground + '+(n-1)}</strong><small>{n} {n===1?'floor':'floors'}</small></span>
            </label>)}
          </div></fieldset>
          {count>1&&<label className="check"><input type="checkbox" checked={equal} onChange={event=>setEqual(event.target.checked)}/>Use the ground floor area for every floor</label>}
          {!equal&&areas.slice(1,count).map((value,index)=><QuantityField key={index} label={'Floor '+(index+1)+' area in '+measure.symbol}
            value={value} onChange={next=>setArea(index+1,next)} min={minimum(limits.minFloor)} max={maximum(limits.maxFloor)}/>)}
        </>}
        {step===2&&(available.length>0?<fieldset><legend>{version?'Published residential packages':'Residential planning packages'}</legend><div className={pkgStyles.packageGrid} data-tiers={available.filter(i=>i.id!=='luxury').length}>
          {available.filter(i=>i.id!=='luxury').map(item=>{
            const Icon=packageIcons.get(item.id)??Package;
            const themeClass=item.id==='standard'?pkgStyles.standard:item.id==='premium'?pkgStyles.premium:'';
            const badgeText=item.id==='premium'?'Most Popular':'Practical Build';
            const selectedClass=tier===item.id?pkgStyles.selected:'';
            const upperRate=tierUpperFloorRatePaise(item);
            return <label className={`${pkgStyles.packageCard} ${themeClass} ${selectedClass}`} key={item.id}>
              <input type="radio" name="tier" checked={tier===item.id} onChange={()=>setTier(item.id)}/>
              <span className={pkgStyles.cardTop}>
                <span className={pkgStyles.iconWrap} aria-hidden="true"><Icon size={20}/></span>
                <span className={pkgStyles.badge}>{badgeText}</span>
              </span>
              <strong className={pkgStyles.tierName}>{item.name}</strong>
              <small className={pkgStyles.tierRate}>{upperRate!==null?`${inr(item.ratePaise!)}/sq.ft Ground · ${inr(upperRate)}/sq.ft 1st–3rd`:`${inr(item.ratePaise!)} per sq.ft`}</small>
            </label>;})}
        </div>{activeTier&&config&&<PackageDetails key={activeTier.id} tier={activeTier} specs={config.specs} duration={duration} planning={!version}/>}{version&&<Link href="/pricing/residential" target="_blank" rel="noopener">Compare package specifications (opens in a new tab)</Link>}</fieldset>:
          <div className="notice"><h3>{config?'No package covers these inputs':'Construction rates are awaiting publication'}</h3><p>Use the area summary to discuss your project with FM Builders.</p><Link href="/contact?service=estimation-budgeting">Request a tailored estimate</Link></div>)}
        {step===3&&<>
          {parkingOptions.filter(item=>extras.some(selection=>selection.id===item.id)).map(item=>extraCard(item,true))}
          <div className="extras-grid">{config?.extras.filter(item=>!parkingOptions.includes(item)).map(item=>extraCard(item,true))}</div>
          {config?.extras.every(item=>parkingOptions.includes(item))&&<p>Any other requirements can be priced in your detailed quote.</p>}
          <p className="muted">{config?.disclaimer}</p>
        </>}
        {step===4&&<div className="form-stack">
          <div className="form-grid">
            <label>Your full name<input type="text" required placeholder="e.g. Rajesh Kumar" value={clientName} onChange={e=>setClientName(e.target.value)}/></label>
            <label>Mobile / WhatsApp number<input type="tel" required inputMode="tel" placeholder="e.g. 9876543210" value={clientPhone} onChange={e=>setClientPhone(e.target.value)}/></label>
          </div>
          <label>Site location / Town / District<input type="text" required placeholder="e.g. Kumbakonam, Thanjavur" value={clientLocation} onChange={e=>setClientLocation(e.target.value)}/></label>
          <label>Additional notes (optional)<textarea rows={3} placeholder="Any specific site details or timeline preferences" value={clientNotes} onChange={e=>setClientNotes(e.target.value)}/></label>
        </div>}
        </div>
        {error&&<p className="notice error" role="alert">{error} {stale&&<button type="button" className="text-button" onClick={()=>location.reload()}>Refresh rates</button>}</p>}
        <div className="actions">{step>0&&<button className="button button-outline" type="button" onClick={()=>navigate(step-1)}>Back</button>}
          {!blocked&&<button className="button" disabled={busy}>{step<4?['Continue to floors','Continue to packages','Continue to extras','Continue to your details'][step]:busy?'Calculating…':<><Calculator size={17}/> Next — View Report</>}</button>}</div>
      </form>
      <aside className="estimate-summary"><h3>Your project at a glance</h3><dl>
        <div><dt>Plot area</dt><dd>{plot?format.format(Number(plot))+' '+measure.symbol:'—'}</dd></div>
        <div><dt>Floors</dt><dd>{count}</dd></div>
        <div><dt>Total floor area</dt><dd>{enteredArea>0?format.format(enteredArea)+' '+measure.symbol:'—'}</dd></div>
        {step>0&&Number(plot)>0&&footprint>0&&<><div><dt>Ground coverage</dt><dd>{format.format(footprint/Number(plot)*100)}%</dd></div>
          <div><dt>Floor area ratio</dt><dd>{format.format((enteredArea+addedCovered)/Number(plot))}</dd></div></>}
        {activeTier&&step>=2&&<div><dt>Package</dt><dd>{activeTier.name}</dd></div>}
      </dl>
      {draft&&<div className="estimate-preview"><small>{draft.taxUnconfigured||draft.unknown.length?'Known cost preview':'Cost preview'}</small><strong>{inr(draft.totalPaise)}</strong><p>{sqft(draft.measuredArea)} sq.ft measured built-up</p></div>}
      {effective&&<p>Rates effective {new Date(effective).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</p>}
      </aside>
    </div>
  </div>;
}
