'use client';

import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Building2,Calculator,Download,House,Layers3,Package,SlidersHorizontal,UserRound} from 'lucide-react';
import {areaUnits,calculate,defaultGeometry,eligibleTiers,estimateReport,extraBaseRate,fixedExtraArea,inr,previewExtra,sqft,tierUpperFloorRatePaise,type Catalog,type EstimateInput,type Report} from '@/lib/estimate';
import {CALC_TEXT,type CalcLang} from '@/lib/calculator-i18n';
import {TAMIL_NADU_DISTRICTS} from './contact-whatsapp-wizard';
import {LeadForm,post} from './forms';
import {EstimateProgress,QuantityField} from './estimate-controls';
import {AreaConversions,ExtraIcon,FloorDrawing,PackageDetails} from './estimate-details';
import pkgStyles from './calculator-packages.module.css';
import './calculator-page.css';
import {ReportView} from './calculator';

const OWNER_WHATSAPP='919566305001';
const plotPresets=[600,800,1200,1500,2000,2400];
const floorPresets=[600,800,1200,1500,2000,2500];
const stageIcons=[House,Layers3,Package,SlidersHorizontal,UserRound];
type Selection=EstimateInput['extras'][number];
type Saved={id:string;token:string;effective:string;report:Report};
type PlanningResult={report:Report;id?:never;token?:never;effective?:never};
const packageIcons=new Map([['standard',House],['premium',Building2]]);

export function CalculatorWizard({config,version,effective,preset,enabled,districts}:{config?:Catalog;version?:string;effective?:string;preset?:string;enabled:boolean;districts?:string[]}) {
  const districtList=districts?.length?districts:[...TAMIL_NADU_DISTRICTS];
  const limits=config?.geometry??defaultGeometry;
  const [lang,setLang]=useState<CalcLang>('en');
  const t=CALC_TEXT[lang];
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
  const [pendingResult,setPendingResult]=useState<Saved|PlanningResult|null>(null);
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
  const duration=schedule?t.indicativeDuration(schedule.min+(count-1)*schedule.perAdditionalFloor,schedule.max+(count-1)*schedule.perAdditionalFloor):undefined;
  const measure=areaUnits[unit];
  const unitSymbol=t.unitSymbols[unit];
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

  useEffect(()=>{
    if(!pendingResult)return;
    let leftAt:number|null=null;
    const onVis=()=>{
      if(document.visibilityState==='hidden'){
        leftAt=Date.now();
      } else if(document.visibilityState==='visible'&&leftAt!==null&&Date.now()-leftAt>=1200){
        setResult(pendingResult);
        setPendingResult(null);
        setQuote(false);
        requestAnimationFrame(()=>heading.current?.focus());
      }
    };
    document.addEventListener('visibilitychange',onVis);
    return ()=>{
      document.removeEventListener('visibilitychange',onVis);
    };
  },[pendingResult]);

  function focusHeading() {requestAnimationFrame(()=>heading.current?.focus());}
  function navigate(next:number) {setStep(next);setPendingResult(null);setError('');focusHeading();}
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
      setError(t.plotFitError);return;
    }
    if(step===1&&!activeTier)setTier(available[0]?.id??'');
    navigate(step+1);
  }
  function openWhatsApp(report:Report) {
    const floorLines=report.floors.map((areaHundredths,i)=>
      `  • ${i===0?'Ground Floor':`Floor ${i}`}: ${sqft(areaHundredths)} sq.ft`
    );
    const selectedExtras=extras.map(sel=>{
      const ex=config?.extras.find(e=>e.id===sel.id);
      return ex?`  • ${ex.name}${ex.unit!=='fixed'&&!fixedExtraArea(ex)?` (${sel.quantity} ${ex.unit})`:''}`:null;
    }).filter((item):item is string=>Boolean(item));
    const resolvedSpecs=report.specs?.length
      ?report.specs
      :(config?.specs??[]).map(s=>({group:s.group,name:s.name,brand:(activeTier?.specs[s.id]??'').trim()})).filter(s=>s.brand.length>0);
    const specLines:string[]=[];
    if(resolvedSpecs.length>0){
      const grouped=new Map<string,typeof resolvedSpecs>();
      for(const item of resolvedSpecs){
        const list=grouped.get(item.group)??[];
        list.push(item);
        grouped.set(item.group,list);
      }
      specLines.push('',`*Material & Brand Specifications (${report.tier})*`);
      for(const [group,items] of grouped){
        specLines.push(`${group}:`);
        for(const item of items) specLines.push(`  • ${item.name}: ${item.brand}`);
      }
    }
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
      ...specLines,
      '',
      '*Estimated Cost*',
      `• Total: ${inr(report.totalPaise)}`,
    ];
    const encoded=encodeURIComponent(lines.join('\n'));
    const webUrl=`https://wa.me/${OWNER_WHATSAPP}?text=${encoded}`;
    if(/Android/i.test(navigator.userAgent)){
      const intentUrl=`intent://send?phone=${OWNER_WHATSAPP}&text=${encoded}#Intent;scheme=whatsapp;package=com.whatsapp;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
      window.location.assign(intentUrl);
      return;
    }
    window.open(webUrl,'_blank','noopener,noreferrer');
  }
  async function saveAdminEnquiry(report:Report,estimateToken?:string) {
    if(!enabled)return true;
    const measuredSqft=String(Math.round(Number(sqft(report.measuredArea).replace(/,/g,''))||enteredArea||0));
    const summaryNote=`Planning estimate: ${report.tier}, ${sqft(report.measuredArea)} sq.ft, Total ${inr(report.totalPaise)}`;
    const notes=[clientNotes.trim(),estimateToken?'':summaryNote].filter(Boolean).join(' · ');
    const {response,data}=await post('/api/public/enquiry',{
      key:crypto.randomUUID(),
      type:estimateToken?'ESTIMATE':'GENERAL',
      source:'calculator',
      name:clientName.trim(),
      phone:clientPhone.trim(),
      locality:clientLocation.trim(),
      area:measuredSqft==='0'?'':measuredSqft,
      notes,
      ...(estimateToken?{estimateToken}:{}),
      consent:true,
    });
    if(response.ok||response.status===503)return true;
    const firstFieldError=data.errors?Object.values(data.errors).flat()[0]:undefined;
    setError(firstFieldError||data.error||'Please check your name, mobile number, and location.');
    return false;
  }
  async function generate() {
    if(!config)return;
    const digits=clientPhone.replace(/\D/g,'');
    if(!clientName.trim()||digits.length<10||!clientLocation.trim()){
      setError(t.validationError);
      return;
    }
    setError('');
    if(!version){
      setBusy(true);
      try {
        const report=estimateReport(input,config);
        const savedLead=await saveAdminEnquiry(report);
        if(!savedLead)return;
        setPendingResult({report});
        openWhatsApp(report);
      } catch (error) {
        setError(error instanceof Error?error.message:'Could not generate the estimate.');
      } finally {setBusy(false);}
      return;
    }
    setBusy(true);setError('');setStale(false);
    try {
      const {response,data}=await post('/api/public/estimate',{version,input});
      if(!response.ok){setError(data.error||'Could not generate the estimate.');setStale(response.status===409);return;}
      const savedLead=await saveAdminEnquiry(data.report,data.token);
      if(!savedLead)return;
      setPendingResult(data);
      openWhatsApp(data.report);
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
    const amount=included?t.includedInPackage:extra.brackets.length&&!overridden?t.byHouseholdSize:price===null?t.customQuote:
      fixedCost!==null?format.format(Number(extra.min))+' sq.ft × '+inr(price)+'/sq.ft = '+inr(fixedCost):
      extra.unit==='fixed'?'+'+inr(price):inr(price)+' / '+({sqft:t.unitSymbols.sqft,rft:'rft',litre:'L',household:'person'}[extra.unit]);
    const min=area?minimum(Number(extra.min)):Number(extra.min);
    const max=area?maximum(Number(extra.max)):Number(extra.max);
    return <div className="estimate-extra" key={extra.id} data-selected={Boolean(selection)}>
      <label className="check"><input type="checkbox" checked={Boolean(selection)} disabled={!selection&&exclusive}
        onChange={event=>{
          const checked=event.target.checked;
          setExtras(old=>checked?[...old,{id:extra.id,quantity:extra.unit==='fixed'?'1':fixedArea?extra.min:String(min),...(overlap?{placement:'additional' as const}:{})}]:old.filter(item=>item.id!==extra.id));
        }}/><ExtraIcon extra={extra}/><span className="estimate-extra-label"><strong>{extra.name}</strong>{(showPrice||parking&&activeTier)&&<span className="estimate-rate">{amount}</span>}</span></label>
      {extra.description&&<p>{extra.description}</p>}
      {exclusive&&<p>{t.clearOtherOption}</p>}
      {selection&&extra.unit!=='fixed'&&!fixedArea&&<QuantityField lang={lang} label={t.quantityLabel(extra.name,area?unitSymbol:extra.unit)} min={min} max={max}
        increment={extra.unit==='household'?1:.01} value={selection.quantity}
        choices={parking&&unit==='sqft'?[200,400,600,800]:[]} choiceLabel={choice=>choice/200+' '+(choice===200?'car':'cars')+' ('+choice+' sq.ft)'}
        onChange={quantity=>setExtras(old=>old.map(item=>item.id===extra.id?{...item,quantity}:item))}/>}
      {selection&&overlap&&!(fixedArea&&extra.area==='headroom')&&<label>{t.howMeasured(extra.name)}<select value={selection.placement}
        onChange={event=>{const placement=event.target.value as Selection['placement'];setExtras(old=>old.map(item=>item.id===extra.id?{...item,placement}:item));}}>
          <option value="additional">{t.additionalToArea}</option><option value="inside">{t.includedInArea}</option>
        </select></label>}
      {selection&&parking&&<><dl className="estimate-readouts" aria-label={extra.name+' summary'}>
        <div><dt>{t.parkingArea}</dt><dd>{format.format(parkingFeet)} {t.unitSymbols.sqft}</dd></div>
        <div><dt>{t.carSpaces}</dt><dd>{Math.floor(parkingFeet/200)}</dd></div>
        <div><dt>{t.knownParkingCost}</dt><dd>{quoted===null?'—':inr(quoted)}</dd></div>
      </dl><p>{t.parkingNote}</p></>}
      {selection&&!parking&&!fixedArea&&quoted!==null&&<p className="extra-total">{t.knownExtraCost} <strong>{inr(quoted)}</strong></p>}
    </div>;
  }

  const langDropdown=<label className="estimate-lang-picker">
    <span>{t.langLabel}</span>
    <select value={lang} onChange={e=>setLang(e.target.value as CalcLang)} aria-label="Calculator language">
      <option value="en">English</option>
      <option value="ta">தமிழ் (Tamil)</option>
    </select>
  </label>;

  if(result)return <div className="estimate-workspace"><EstimateProgress step={5} lang={lang}/><div className="calculator-panel estimate-report">
    <div className="estimate-report-head"><h2 ref={heading} tabIndex={-1}>{t.reportTitle}</h2>{langDropdown}</div>
    <p>{t.tierNames[result.report.tier.toLowerCase()]??result.report.tier} · {inr(result.report.ratePaise)} {t.perSqft}{result.report.upperFloorRatePaise && result.report.floors.length > 1 ? ` (${t.groundTag}) · ${inr(result.report.upperFloorRatePaise)} ${t.perSqft} (${t.upperFloorsTag})` : ''} {result.effective?t.rateEffective(new Date(result.effective).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})):t.planningEstimate}</p>
    {result.id&&<p>{t.reference} <span className="wrap-word">{result.id}</span></p>}
    <ReportView report={result.report} lang={lang}/>
    {error&&<p className="notice error" role="alert">{error}</p>}
    <div className="actions no-print">{result.token?<><button className="button" disabled={busy} onClick={download}><Download size={17}/> {t.downloadPdf}</button><button className="button button-outline" onClick={()=>setQuote(v=>!v)} aria-expanded={quote}>{t.requestDetailedQuote}</button></>:<Link className="button" href="/contact?service=estimation-budgeting">{t.requestDetailedQuote}</Link>}<button className="button button-outline" onClick={()=>{setResult(null);navigate(0);}}>{t.editEstimate}</button><button className="text-button" onClick={()=>window.print()}>{result.token?t.print:t.printOrPdf}</button></div>
    {quote&&<div className="inset"><LeadForm source="calculator" type="ESTIMATE" enabled={enabled} estimateToken={result.token}/></div>}
  </div></div>;

  const blocked=step===2&&!activeTier;
  return <div className="estimate-workspace" ref={workspaceRef}>
    <EstimateProgress step={step} lang={lang}/>
    <div className="estimate-layout">
      <form className="estimate-stage form-stack" onSubmit={event=>{event.preventDefault();if(blocked||busy)return;if(step<4)advance();else void generate();}}>
        <div key={step} className="calc-step-stage">
        <header className="estimate-stage-heading"><span className="estimate-icon" aria-hidden="true"><StageIcon size={23}/></span><div className="estimate-stage-title-wrap">
          <h2 ref={heading} tabIndex={-1}>{t.titles[step]}</h2><p>{t.stageNotes[step]}</p>
        </div>{langDropdown}</header>
        {step===0&&<>
          <label>{t.areaUnit}<select value={unit} onChange={event=>changeUnit(event.target.value as typeof unit)}>{Object.entries(areaUnits).map(([key])=><option key={key} value={key}>{t.units[key as keyof typeof t.units]}</option>)}</select></label>
          <div className="estimate-area-fields">
            <div><QuantityField lang={lang} label={t.plotAreaLabel(unitSymbol)} optional value={plot} onChange={setPlot} min={minimum(10)} max={maximum(limits.maxPlot)} choices={unit==='sqft'?plotPresets:[]} placeholder={unit==='sqft'?'e.g. 1200':undefined}/>
              <AreaConversions lang={lang} label="Plot area conversion" value={plot} unit={unit}/></div>
            <div><QuantityField lang={lang} label={t.groundFloorAreaLabel(unitSymbol)} value={areas[0]} onChange={value=>setArea(0,value)} min={minimum(limits.minFloor)} max={maximum(limits.maxFloor)} choices={unit==='sqft'?floorPresets:[]} placeholder={unit==='sqft'?'e.g. 1000':undefined}/>
              <AreaConversions lang={lang} label="Ground floor area conversion" value={areas[0]} unit={unit}/></div>
          </div>
          {Number(plot)>0&&footprint>0&&<p className="estimate-ratios">{t.sidebarCoverage} <strong>{format.format(footprint/Number(plot)*100)}%</strong> · {t.sidebarFar} <strong>{format.format((enteredArea+addedCovered)/Number(plot))}</strong></p>}
          {parkingOptions.length>0&&<fieldset><legend>Parking (optional)</legend>{parkingOptions.map(item=>extraCard(item,false))}<p>Parking prices depend on the package selected in step 3.</p></fieldset>}
        </>}
        {step===1&&<>
          <div className="selected-floor"><FloorDrawing floors={count}/><div><strong>{count===1?t.groundOnly:t.groundPlus(count-1)}</strong><span>{count} {t.sidebarFloors} · {format.format(enteredArea)} {unitSymbol}</span>{duration&&<p>{duration}</p>}</div></div>
          <fieldset><legend>{t.numberOfFloors}</legend><div className="estimate-options floor-options">
            {Array.from({length:limits.floors.max-limits.floors.min+1},(_,i)=>limits.floors.min+i).map(n=><label className="estimate-option" key={n}>
              <input type="radio" name="floors" checked={count===n} onChange={()=>setCount(n)}/><FloorDrawing floors={n}/><span><strong>{n===1?t.groundOnly:t.groundPlus(n-1)}</strong><small>{n} {t.sidebarFloors}</small></span>
            </label>)}
          </div></fieldset>
          {count>1&&<label className="check"><input type="checkbox" checked={equal} onChange={event=>setEqual(event.target.checked)}/>{t.sameAreaForAllFloors}</label>}
          {!equal&&areas.slice(1,count).map((value,index)=><QuantityField lang={lang} key={index} label={t.floorAreaLabel(index+1,unitSymbol)}
            value={value} onChange={next=>setArea(index+1,next)} min={minimum(limits.minFloor)} max={maximum(limits.maxFloor)}/>)}
        </>}
        {step===2&&(available.length>0?<fieldset><legend>{version?t.publishedPackages:t.planningPackages}</legend><div className={pkgStyles.packageGrid} data-tiers={available.filter(i=>i.id!=='luxury').length}>
          {available.filter(i=>i.id!=='luxury').map(item=>{
            const Icon=packageIcons.get(item.id)??Package;
            const themeClass=item.id==='standard'?pkgStyles.standard:item.id==='premium'?pkgStyles.premium:'';
            const badgeText=item.id==='premium'?t.badges.popular:t.badges.practical;
            const selectedClass=tier===item.id?pkgStyles.selected:'';
            const upperRate=tierUpperFloorRatePaise(item);
            return <label className={`${pkgStyles.packageCard} ${themeClass} ${selectedClass}`} key={item.id}>
              <input type="radio" name="tier" checked={tier===item.id} onChange={()=>setTier(item.id)}/>
              <span className={pkgStyles.cardTop}>
                <span className={pkgStyles.iconWrap} aria-hidden="true"><Icon size={20}/></span>
                <span className={pkgStyles.badge}>{badgeText}</span>
              </span>
              <strong className={pkgStyles.tierName}>{t.tierNames[item.id]??item.name}</strong>
              <small className={pkgStyles.tierRate}>{upperRate!==null?`${inr(item.ratePaise!)}/${unitSymbol} ${t.groundTag} · ${inr(upperRate)}/${unitSymbol} ${t.upperFloorsTag}`:`${inr(item.ratePaise!)} ${t.perSqft}`}</small>
            </label>;})}
        </div>{activeTier&&config&&<PackageDetails lang={lang} key={activeTier.id} tier={activeTier} specs={config.specs} duration={duration} planning={!version}/>}{version&&<Link href="/pricing/residential" target="_blank" rel="noopener">Compare package specifications (opens in a new tab)</Link>}</fieldset>:
          <div className="notice"><h3>{config?'No package covers these inputs':'Construction rates are awaiting publication'}</h3><p>Use the area summary to discuss your project with FM Builders.</p><Link href="/contact?service=estimation-budgeting">{t.requestDetailedQuote}</Link></div>)}
        {step===3&&<>
          {parkingOptions.filter(item=>extras.some(selection=>selection.id===item.id)).map(item=>extraCard(item,true))}
          <div className="extras-grid">{config?.extras.filter(item=>!parkingOptions.includes(item)).map(item=>extraCard(item,true))}</div>
          {config?.extras.every(item=>parkingOptions.includes(item))&&<p>{t.otherRequirementsNote}</p>}
          <p className="muted">{config?.disclaimer}</p>
        </>}
        {step===4&&<div className="form-stack">
          <div className="form-grid">
            <label>{t.fullName}<input type="text" required placeholder={t.fullNamePlaceholder} value={clientName} onChange={e=>setClientName(e.target.value)}/></label>
            <label>{t.mobileNumber}<input type="tel" required inputMode="numeric" maxLength={10} placeholder={t.mobilePlaceholder} value={clientPhone} onChange={e=>setClientPhone(e.target.value.replace(/\D/g,'').slice(0,10))}/></label>
          </div>
          <label>{t.siteLocation}<select required value={clientLocation} onChange={e=>setClientLocation(e.target.value)}>
            <option value="">{t.siteLocationPlaceholder}</option>
            {districtList.map(district=><option key={district} value={district}>{district}</option>)}
          </select></label>
          <label>{t.additionalNotes}<textarea rows={3} placeholder={t.additionalNotesPlaceholder} value={clientNotes} onChange={e=>setClientNotes(e.target.value)}/></label>
          <p className="muted">{t.consentNote}</p>
        </div>}
        </div>
        {error&&<p className="notice error" role="alert">{error} {stale&&<button type="button" className="text-button" onClick={()=>location.reload()}>Refresh rates</button>}</p>}
        <div className="actions">{step>0&&<button className="button button-outline" type="button" onClick={()=>navigate(step-1)}>{t.back}</button>}
          {!blocked&&<button className="button" disabled={busy}>{step<4?t.nextButtons[step]:busy?t.preparing:pendingResult?t.waitingWhatsApp:<><Calculator size={17}/> {t.sendWhatsAppBtn}</>}</button>}</div>
      </form>
      <aside className="estimate-summary"><h3>{t.sidebarTitle}</h3><dl>
        <div><dt>{t.sidebarPlotArea}</dt><dd>{plot?format.format(Number(plot))+' '+unitSymbol:'—'}</dd></div>
        <div><dt>{t.sidebarFloors}</dt><dd>{count}</dd></div>
        <div><dt>{t.sidebarTotalArea}</dt><dd>{enteredArea>0?format.format(enteredArea)+' '+unitSymbol:'—'}</dd></div>
        {step>0&&Number(plot)>0&&footprint>0&&<><div><dt>{t.sidebarCoverage}</dt><dd>{format.format(footprint/Number(plot)*100)}%</dd></div>
          <div><dt>{t.sidebarFar}</dt><dd>{format.format((enteredArea+addedCovered)/Number(plot))}</dd></div></>}
        {activeTier&&step>=2&&<div><dt>{t.sidebarPackage}</dt><dd>{t.tierNames[activeTier.id]??activeTier.name}</dd></div>}
      </dl>
      {draft&&<div className="estimate-preview"><small>{t.quotationTotal}</small><strong>{step===2?t.unlockStep2:step===3?t.unlockStep3:pendingResult?t.unlockAlmost:t.unlockFinal}</strong><p>{t.unlockNote(sqft(draft.measuredArea))}</p></div>}
      {effective&&<p>{t.ratesEffective(new Date(effective).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'}))}</p>}
      </aside>
    </div>
  </div>;
}
