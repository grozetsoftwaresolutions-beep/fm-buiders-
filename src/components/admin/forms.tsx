'use client';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {useEffect,useState,type FormEvent} from 'react';
import {post} from '@/components/forms';
import {ReportView} from '@/components/calculator';
import {ExtraRates,paise} from './extra-rates';
import {inr,type Catalog,type Family,type Report} from '@/lib/estimate';
import {appStatuses,leadStatuses,kinds,movableKinds,type Company,type Content,type Kind} from '@/lib/content-schema';
import {roles,type Role} from '@/lib/policy';

function useAdminCommand(endpoint:string) {
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  async function send(value:unknown,success='Saved.',refresh=true){
    setBusy(true);setError('');setMessage('');
    try {
      const {response,data}=await post('/api/admin/'+endpoint,value);
      if(!response.ok){setError(data.error||'This action failed.');return null;}
      setMessage(success);
      if(refresh)router.refresh();
      return data;
    } catch {setError('The action could not be completed. Try again.');return null;}
    finally {setBusy(false);}
  }
  return {send,busy,setError,status:<>{error&&<p role="alert" className="notice error">{error}</p>}{message&&<p role="status" className="notice">{message}</p>}</>};
}
function useDirty(dirty:boolean) {
  useEffect(()=>{
    if(!dirty)return;
    const warn=(event:BeforeUnloadEvent)=>event.preventDefault();
    const clicks=(event:MouseEvent)=>{
      const link=(event.target as HTMLElement).closest('a[href]');
      if(link && link.getAttribute('target')!=='_blank'&&!window.confirm('Leave and discard unsaved changes?'))event.preventDefault();
    };
    window.addEventListener('beforeunload',warn);
    document.addEventListener('click',clicks,true);
    return ()=>{window.removeEventListener('beforeunload',warn);document.removeEventListener('click',clicks,true);};
  },[dirty]);
}
export function AccountForm({invite=false,available}:{invite?:boolean;available:boolean}) {
  const command=useAdminCommand(invite?'accept-invite':'login');
  const router=useRouter();
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(await command.send(Object.fromEntries(new FormData(e.currentTarget)),invite?'Invitation accepted.':'Signed in.',false)){
      router.replace(invite?'/admin/login':'/admin');
      router.refresh();
    }
  }
  return <form className="form-stack" onSubmit={submit}>{!available&&<p className="notice">Connect the workspace database before signing in.</p>}{command.status}
    {invite?<label>Invitation code<input name="token" required pattern="[A-Za-z0-9_\-]{43}" autoComplete="off"/></label>:<label>Email<input name="email" type="email" required maxLength={200} autoComplete="username"/></label>}
    <label>Password<input name="password" type="password" required minLength={invite?16:1} maxLength={128} autoComplete={invite?'new-password':'current-password'}/></label>
    <button className="button" disabled={!available||command.busy}>{invite?'Activate account':'Sign in'}</button>
  </form>;
}
export function Logout(){
  const command=useAdminCommand('logout');
  const router=useRouter();
  return <><button disabled={command.busy} className="button button-outline button-small" onClick={async()=>{if(await command.send({},'Signed out.',false)){router.replace('/admin/login');router.refresh();}}}>Sign out</button>{command.status}</>;
}
const lines=(s:string)=>s.split('\n').map(x=>x.trim()).filter(Boolean);
const list=(s:string)=>s.split(',').map(x=>x.trim()).filter(Boolean);
export function ContentEditor({kind,entry,initial,canPublish,categories,assets}:{
  kind:Kind;entry?:{id:string;slug:string;revision:number;published:boolean};initial:Content;canPublish:boolean;
  categories:{slug:string;title:string}[];assets:{id:string;alt:string}[];
}){
  const cmd=useAdminCommand('content');
  const router=useRouter();
  const [slug,setSlug]=useState(entry?.slug??'');
  const [value,setValue]=useState(initial);
  const [target,setTarget]=useState(entry);
  const [dirty,setDirty]=useState(false);
  const [preview,setPreview]=useState(false);
  useDirty(dirty);
  function update<K extends keyof Content>(key:K,change:Content[K]){setValue(v=>({...v,[key]:change}));setDirty(true);}
  async function save(action:'save'|'publish'|'unpublish'|'archive'){
    if((action==='publish'||action==='archive'||action==='unpublish')&&!window.confirm(action==='publish'?'Publish this version on the public site?':action==='archive'?'Archive this record and remove it from the public site?':'Remove this record from the public site?'))return;
    const reply=await cmd.send({kind,slug,action,data:value,id:target?.id,revision:target?.revision},action==='save'?'Draft saved.':action==='publish'?'Published.':action==='archive'?'Archived.':'Unpublished.');
    if(reply){setDirty(false);setTarget({slug,id:reply.id,revision:reply.revision,published:action==='publish'||(action==='save'&&!!target?.published)});if(!target)router.replace('/admin/content/'+kind+'/'+reply.id);}
  }
  return <div className="form-stack">
    {cmd.status}
    <div className="form-grid">
      <label>Title<input value={value.title} onChange={e=>update('title',e.target.value)} maxLength={160}/></label>
      <label>URL slug<input value={slug} onChange={e=>{setSlug(e.target.value);setDirty(true);}} disabled={!!target&&(!canPublish||!movableKinds.includes(kind))} maxLength={90}/></label>
    </div>
    <label>{kind==='faq'?'Answer':'Summary'}<textarea value={value.summary} onChange={e=>update('summary',e.target.value)} maxLength={2400}/></label>
    {['project','job','area'].includes(kind)&&<div className="form-grid">
      <label>Locality<input value={value.locality} onChange={e=>update('locality',e.target.value)}/></label>
      {kind!=='area'&&<label>{kind==='job'?'Job type':'Project type'}<input value={value.type} onChange={e=>update('type',e.target.value)}/></label>}
      {kind==='job'&&<label>Closing date<input type="date" value={value.closing} onChange={e=>update('closing',e.target.value)}/></label>}
      {kind==='project'&&<><label>Project status<select value={value.status} onChange={e=>update('status',e.target.value as Content['status'])}><option>ONGOING</option><option>COMPLETED</option><option>PLANNED</option></select></label>
        <label>Plot area with unit<input value={value.plot} onChange={e=>update('plot',e.target.value)}/></label>
        <label>Built-up area with unit<input value={value.built} onChange={e=>update('built',e.target.value)}/></label></>}
    </div>}
    {kind==='post'&&<div className="form-grid"><label>Author<input value={value.author} onChange={e=>update('author',e.target.value)}/></label><label>Category<select value={value.category} onChange={e=>update('category',e.target.value)}><option value="">No category</option>{categories.map(c=><option value={c.slug} key={c.slug}>{c.title}</option>)}</select></label></div>}
    {(['testimonial','project'].includes(kind)||(kind==='service'&&['elevation-design','renovation-repairs'].includes(slug)))&&<label>Private publication permission reference<input value={value.consent} onChange={e=>update('consent',e.target.value)} maxLength={200}/></label>}
    {kind==='faq'&&<label>Where to show this FAQ (comma-separated page slugs)<input value={value.contexts.join(', ')} onChange={e=>update('contexts',e.target.value.split(','))} onBlur={e=>update('contexts',list(e.target.value))}/></label>}
    {kind==='legal'&&<label>Policy version<input value={value.policyVersion} onChange={e=>update('policyVersion',e.target.value)} maxLength={40}/></label>}
    <label>{kind==='testimonial'?'Homeowner video HTTPS link (optional)':'Source or video HTTPS link (optional)'}<input type="url" value={value.link} onChange={e=>update('link',e.target.value)}/></label>
    {kind==='testimonial'&&<p className="muted">Publish a testimonial with a video link to add it to the homepage video section. Use the first approved photo as the cover.</p>}
    <div className="form-grid"><label>Display order<input type="number" min="0" value={value.order} onChange={e=>update('order',e.target.valueAsNumber)}/></label><label>Search title<input value={value.seoTitle} onChange={e=>update('seoTitle',e.target.value)} maxLength={90}/></label></div>
    <label>Search description<textarea value={value.seoDescription} onChange={e=>update('seoDescription',e.target.value)} maxLength={180}/></label>
    <fieldset><legend>Content sections</legend>
      {value.blocks.map((block,i)=><div className="panel form-stack" key={i}><label>Section heading<input value={block.heading} onChange={e=>update('blocks',value.blocks.map((b,n)=>n===i?{...b,heading:e.target.value}:b))}/></label>
        <label>Section text<textarea rows={4} value={block.body} onChange={e=>update('blocks',value.blocks.map((b,n)=>n===i?{...b,body:e.target.value}:b))}/></label>
        <div className="actions"><button className="button button-outline button-small" disabled={i===0} onClick={()=>{const b=[...value.blocks];[b[i-1],b[i]]=[b[i],b[i-1]];update('blocks',b);}}>Move up</button><button className="text-button" onClick={()=>update('blocks',value.blocks.filter((_,n)=>i!==n))}>Remove section</button></div>
      </div>)}
      <button className="button button-outline" onClick={()=>update('blocks',[...value.blocks,{heading:'',body:''}])}>Add section</button>
    </fieldset>
    {assets.length>0&&<fieldset><legend>Approved photos</legend><label>Add to gallery<select value="" onChange={e=>{if(e.target.value&&!value.images.includes(e.target.value))update('images',[...value.images,e.target.value]);}}><option value="">Choose an image</option>{assets.map(a=><option key={a.id} value={a.id}>{a.alt}</option>)}</select></label>
      <ol>{value.images.map((id,i)=><li key={id}>{assets.find(a=>a.id===id)?.alt||id} <button className="text-button" disabled={i===0} onClick={()=>{const next=[...value.images];[next[i-1],next[i]]=[next[i],next[i-1]];update('images',next);}}>Move up</button> <button className="text-button" onClick={()=>update('images',value.images.filter(x=>x!==id))}>Remove</button></li>)}</ol>
    </fieldset>}
    {kind==='service'&&['elevation-design','renovation-repairs'].includes(slug)&&<label className="check"><input type="checkbox" checked={value.compareImages} onChange={e=>update('compareImages',e.target.checked)}/>Use the first two approved images as an earlier and later view</label>}
    <label className="check"><input type="checkbox" checked={value.approved} onChange={e=>update('approved',e.target.checked)}/>Content and permissions reviewed for public use</label>
    <div className="actions"><button className="button" disabled={cmd.busy} onClick={()=>void save('save')}>Save draft</button>
      <button className="button button-outline" type="button" onClick={()=>setPreview(x=>!x)} aria-expanded={preview}>Preview content</button>
      {canPublish&&<button className="button button-outline" disabled={cmd.busy} onClick={()=>void save('publish')}>Publish</button>}
      {canPublish&&target?.published&&<button className="text-button" disabled={cmd.busy} onClick={()=>void save('unpublish')}>Unpublish</button>}
      {canPublish&&target&&<button className="text-button" disabled={cmd.busy} onClick={()=>void save('archive')}>Archive</button>}</div>
    {preview&&<div className="panel"><h2>{value.title}</h2><p>{value.summary}</p>{value.blocks.map((b,i)=><section key={i}><h3>{b.heading}</h3><p>{b.body}</p></section>)}</div>}
  </div>;
}

export function CompanyEditor({initial,entry,assets}:{initial:Company;entry?:{id:string;revision:number};assets:{id:string;alt:string}[]}) {
  const command=useAdminCommand('content');
  const [dirty,setDirty]=useState(false);
  const [pointer,setPointer]=useState(entry);
  useDirty(dirty);
  const fields=[['title','Business display name'],['tagline','Tagline'],['locality','Office locality'],['region','Service region'],['phone','Business phone'],['whatsapp','WhatsApp number'],['email','Business email'],['address','Office address'],['map','Map HTTPS link'],['hours','Working hours'],['instagram','Instagram HTTPS link'],['instagramFollowers','Instagram followers'],['facebookFollowers','Facebook followers'],['youtubeSubscribers','YouTube subscribers'],['founder','Founder name'],['experience','Approved experience wording'],['quoteLabel','Consultation button label']] as const;
  async function save(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const action=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')??'save';
    if(action==='publish'&&!window.confirm('Publish these company settings across the public site?'))return;
    const values=Object.fromEntries(new FormData(e.currentTarget));
    const data={...values,areas:lines(String(values.areas)),memberships:lines(String(values.memberships)),approved:values.approved==='on',
      commercial:values.commercial==='on',jv:values.jv==='on',referral:values.referral==='on'};
    const reply=await command.send({kind:'company',slug:'company',action,data,...pointer},action==='publish'?'Company settings published.':'Company draft saved.');
    if(reply){setPointer(reply);setDirty(false);}
  }
  return <form className="form-stack" onSubmit={save} onChange={()=>setDirty(true)}>
    {command.status}<div className="form-grid">{fields.map(([key,label])=><label key={key}>{label}<input name={key} defaultValue={initial[key]}/></label>)}
      {(['logo','portrait'] as const).map(key=><label key={key}>{key==='logo'?'Official logo':'Founder portrait'}<select name={key} defaultValue={initial[key]}><option value="">None supplied</option>{assets.map(x=><option key={x.id} value={x.id}>{x.alt}</option>)}</select></label>)}
    </div>
    <label>Mission<textarea name="mission" defaultValue={initial.mission}/></label><label>Vision<textarea name="vision" defaultValue={initial.vision}/></label>
    <label>Approved service areas (one per line)<textarea name="areas" defaultValue={initial.areas.join('\n')}/></label><label>Approved memberships and historical roles (one per line)<textarea name="memberships" defaultValue={initial.memberships.join('\n')}/></label>
    <fieldset><legend>Approved offerings</legend>{([['commercial','Commercial construction'],['jv','Joint ventures'],['referral','Referrals']] as const).map(([key,label])=><label className="check" key={key}><input name={key} type="checkbox" defaultChecked={initial[key]}/>{label}</label>)}</fieldset>
    <label className="check"><input type="checkbox" name="approved" defaultChecked={initial.approved}/>Verify public details and feature permissions</label>
    <div className="actions"><button className="button" value="save" disabled={command.busy}>Save draft</button><button className="button button-outline" value="publish" disabled={command.busy}>Publish settings</button></div>
  </form>;
}

type Tier=Catalog['tiers'][number];
const defaultTier=():Tier=>({id:'',name:'',description:'',ratePaise:null,unit:'area',minimumPaise:0,eligible:true,includes:[],excludes:[],tax:{mode:'unknown',bps:0},specs:{}});
export function RateEditor({family,initial,pointer,effective,expires,active,published,suspended}:{family:Family;initial:Catalog;pointer?:{id:string;revision:number};effective:string;expires:string;active?:Catalog;published:boolean;suspended:boolean}) {
  const command=useAdminCommand('rates');
  const router=useRouter();
  const [tiers,setTiers]=useState(initial.tiers);
  const [geometry,setGeometry]=useState(initial.geometry);
  const [extras,setExtras]=useState(initial.extras);
  const [tierKeys,setTierKeys]=useState(initial.tiers.map((_,i)=>String(i)));
  const [specs,setSpecs]=useState(JSON.stringify(initial.specs,null,2));
  const [phase,setPhase]=useState(JSON.stringify(initial.phase,null,2));
  const [materials,setMaterials]=useState(JSON.stringify(initial.materials,null,2));
  const [duration,setDuration]=useState(initial.duration?JSON.stringify(initial.duration,null,2):'');
  const [min,setMin]=useState(initial.designArea.min);
  const [max,setMax]=useState(initial.designArea.max);
  const [step,setStep]=useState(initial.designArea.step);
  const [disclaimer,setDisclaimer]=useState(initial.disclaimer);
  const [start,setStart]=useState(effective);
  const [end,setEnd]=useState(expires);
  const [approved,setApproved]=useState(false);
  const [sample,setSample]=useState('1000');
  const [sampleTier,setSampleTier]=useState(initial.tiers[0]?.id||'');
  const [sampleExtras,setSampleExtras]=useState('[]');
  const [report,setReport]=useState<Report|null>(null);
  const [target,setTarget]=useState(pointer);
  const [locked,setLocked]=useState(published);
  const [off,setOff]=useState(suspended);
  const [dirty,setDirty]=useState(false);
  useDirty(dirty);
  function change(i:number,tier:Partial<Tier>){setTiers(items=>items.map((t,n)=>n===i?{...t,...tier}:t));}
  const toUtc=(value:string)=>new Date(value+'+05:30').toISOString();
  async function save(action:'save'|'publish'|'preview'|'suspend'){
    if(action==='suspend'){
      if(!window.confirm('Suspend this version? The public calculator may become unavailable.'))return;
      const data=await command.send({action,family,...target},'Version suspended.');
      if(data){setTarget(data);setOff(true);}
      return;
    }
    let config;
    let input;
    let dates;
    try {
      config={tiers,extras,geometry,specs:JSON.parse(specs),phase:JSON.parse(phase),materials:JSON.parse(materials),duration:duration?JSON.parse(duration):undefined,designArea:{min,max,step},disclaimer};
      input=action==='preview'?{unit:'sqft',floors:[sample],tier:sampleTier||tiers[0]?.id,extras:JSON.parse(sampleExtras)}:undefined;
      dates=action==='preview'?{}:{effective:toUtc(start),expires:end?toUtc(end):null};
    } catch {command.setError('Check the configuration JSON and effective dates.');return;}
    if(action==='publish'){
      const rows=(items:Tier[]|undefined)=>items?.map(t=>t.name+' '+(t.ratePaise===null?'Custom quote':inr(t.ratePaise))).join(', ')||'None';
      if(!window.confirm('Publish rates effective '+start+' India time?\nCurrent: '+rows(active?.tiers)+'\nNew: '+rows(tiers)))return;
    }
    const result=await command.send({action,family,...target,config,input,...dates,approved},action==='preview'?'Draft sample calculated.':action==='publish'?'Rates published.':'Draft saved.',action!=='preview');
    if(!result)return;
    if(action==='preview'){setReport(result.report);return;}
    setTarget(result);setDirty(false);
    if(action==='publish')setLocked(true);
    if(!target)router.replace('/admin/calculator/rates/'+result.id);
  }
  return <div className="form-stack" onChange={()=>{if(!locked)setDirty(true);}}>
    {command.status}
    <fieldset disabled={locked}><legend>Package rates</legend>
      {tiers.map((t,i)=><div className="panel form-stack" key={tierKeys[i]}>
        <div className="form-grid">
          <label>Package title<input value={t.name} onChange={e=>change(i,{name:e.target.value})}/></label><label>Package ID<input value={t.id} onChange={e=>change(i,{id:e.target.value})} placeholder="lowercase-slug"/></label>
          <label>Pricing unit<select value={t.unit} onChange={e=>change(i,{unit:e.target.value as Tier['unit'],ratePaise:e.target.value==='custom'?null:t.ratePaise})}><option value="area">INR per sq.ft</option><option value="fixed">Fixed INR</option><option value="custom">Custom quote</option></select></label>
          {t.unit!=='custom'&&<label>Rate in INR<input inputMode="decimal" defaultValue={t.ratePaise===null?'':t.ratePaise/100} onChange={e=>change(i,{ratePaise:paise(e.target.value)})}/></label>}
          {family==='design'&&<label>Minimum design fee in INR<input inputMode="decimal" defaultValue={t.minimumPaise/100} onChange={e=>change(i,{minimumPaise:paise(e.target.value)??0})}/></label>}
          <label>Tax treatment<select value={t.tax.mode} onChange={e=>change(i,{tax:{mode:e.target.value as Tier['tax']['mode'],bps:e.target.value==='unknown'?0:t.tax.bps}})}><option value="unknown">Not configured</option><option value="included">Included in rate</option><option value="exclusive">Added to rate</option></select></label>
          {t.tax.mode!=='unknown'&&<label>Tax percentage<input inputMode="decimal" defaultValue={t.tax.bps/100} onChange={e=>change(i,{tax:{...t.tax,bps:paise(e.target.value)??-1}})}/></label>}
        </div>
        {family==='residential'&&<><label className="check"><input type="checkbox" checked={Boolean(t.eligibility)} onChange={e=>change(i,{eligibility:e.target.checked?{minArea:0,maxArea:400000,floors:{min:1,max:4}}:undefined})}/>Limit this package by floor count and built-up area</label>
          {t.eligibility&&<div className="form-grid">
            <label>Minimum built-up area (sq.ft)<input type="number" value={t.eligibility.minArea} onChange={e=>change(i,{eligibility:{...t.eligibility!,minArea:e.target.valueAsNumber}})}/></label>
            <label>Maximum built-up area (sq.ft)<input type="number" value={t.eligibility.maxArea} onChange={e=>change(i,{eligibility:{...t.eligibility!,maxArea:e.target.valueAsNumber}})}/></label>
            <label>First eligible floor count<input type="number" min="1" max="4" value={t.eligibility.floors.min} onChange={e=>change(i,{eligibility:{...t.eligibility!,floors:{...t.eligibility!.floors,min:e.target.valueAsNumber}}})}/></label>
            <label>Last eligible floor count<input type="number" min="1" max="4" value={t.eligibility.floors.max} onChange={e=>change(i,{eligibility:{...t.eligibility!,floors:{...t.eligibility!.floors,max:e.target.valueAsNumber}}})}/></label>
          </div>}</>}
        <label>Description<textarea value={t.description} onChange={e=>change(i,{description:e.target.value})}/></label>
        <label>Inclusions (one per line)<textarea defaultValue={t.includes.join('\n')} onBlur={e=>change(i,{includes:lines(e.target.value)})}/></label>
        <label>Exclusions (one per line)<textarea defaultValue={t.excludes.join('\n')} onBlur={e=>change(i,{excludes:lines(e.target.value)})}/></label>
        <label className="check"><input type="checkbox" checked={t.eligible} onChange={e=>change(i,{eligible:e.target.checked})}/>Eligible for calculator</label>
        <button className="text-button" type="button" onClick={()=>{setTiers(old=>old.filter((_,n)=>n!==i));setTierKeys(old=>old.filter((_,n)=>n!==i));setDirty(true);}}>Remove package</button>
      </div>)}
      <button className="button button-outline" onClick={()=>{setTiers(old=>[...old,defaultTier()]);setTierKeys(old=>[...old,crypto.randomUUID()]);setDirty(true);}}>Add package</button>
    </fieldset>
    {family==='residential'&&<fieldset disabled={locked}><legend>Add-on pricing</legend><ExtraRates items={extras} onChange={setExtras} markDirty={()=>setDirty(true)} tierIds={Array.from(new Set(tiers.map(t=>t.id).filter(Boolean)))}/></fieldset>}
    <fieldset disabled={locked}><legend>Effective dates and rules</legend>
      {family==='residential'&&<details><summary>Supported site and floor areas</summary><div className="form-grid">
        <label>Minimum floors<input type="number" min="1" max="4" value={geometry.floors.min} onChange={e=>setGeometry({...geometry,floors:{...geometry.floors,min:e.target.valueAsNumber}})}/></label>
        <label>Maximum floors<input type="number" min="1" max="4" value={geometry.floors.max} onChange={e=>setGeometry({...geometry,floors:{...geometry.floors,max:e.target.valueAsNumber}})}/></label>
        {([['minFloor','Minimum area per floor'],['maxFloor','Maximum area per floor'],['maxPlot','Maximum plot area']] as const).map(([key,label])=><label key={key}>{label} (sq.ft)<input type="number" value={geometry[key]} onChange={e=>setGeometry({...geometry,[key]:e.target.valueAsNumber})}/></label>)}
      </div></details>}
      <div className="form-grid"><label>Effective date and time (India)<input type="datetime-local" step="1" value={start} onChange={e=>setStart(e.target.value)}/></label><label>End date and time (India, optional)<input type="datetime-local" step="1" value={end} onChange={e=>setEnd(e.target.value)}/></label></div>
      <div className="form-grid"><label>Minimum design area<input type="number" value={min} onChange={e=>setMin(e.target.valueAsNumber)}/></label><label>Maximum design area<input type="number" value={max} onChange={e=>setMax(e.target.valueAsNumber)}/></label><label>Design area step<input type="number" value={step} onChange={e=>setStep(e.target.valueAsNumber)}/></label></div>
      <label>Estimate and package disclaimer<textarea value={disclaimer} onChange={e=>setDisclaimer(e.target.value)}/></label>
      <details><summary>Comparison rows and phase rules</summary>
        <p>Enter validated JSON. Monetary values use paise and tax or phase percentages use basis points. Add scheduleBps to every phase if a schedule is approved.</p>
        <label>Comparison specifications<textarea className="code-input" rows={5} value={specs} onChange={e=>setSpecs(e.target.value)}/></label>
        {tiers.map((t,i)=><label key={tierKeys[i]}>Specification cells for {t.name||'untitled package'}<textarea className="code-input" defaultValue={JSON.stringify(t.specs,null,2)} onBlur={e=>{try{change(i,{specs:JSON.parse(e.target.value)});}catch{command.setError('Specification cells must be valid JSON.');}}}/></label>)}
        <label>Phase allocations<textarea className="code-input" rows={5} value={phase} onChange={e=>setPhase(e.target.value)}/></label>
        <label>Material allowances per 100 sq.ft<textarea className="code-input" rows={4} value={materials} onChange={e=>setMaterials(e.target.value)}/></label>
        <p>Each allowance uses name, unit, and quantityPer100Sqft as a decimal string.</p>
        <label>Duration range<textarea className="code-input" value={duration} onChange={e=>setDuration(e.target.value)}/></label>
      </details>
      <label className="check"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>Engineering, scope, tax and client terms approved for publication</label>
    </fieldset>
    {!locked&&<div className="actions"><button className="button" disabled={command.busy} onClick={()=>void save('save')}>Save Draft</button><button className="button button-outline" disabled={command.busy||!approved} onClick={()=>void save('publish')}>Publish Rates</button></div>}
    {locked&&<div className="actions"><Link className="button button-outline" href={'/admin/calculator/rates?clone='+target?.id}>Clone as new draft</Link>{!off&&<button className="button button-outline" disabled={command.busy} onClick={()=>void save('suspend')}>Suspend Rates</button>}</div>}
    {family==='residential'&&<fieldset><legend>Preview Estimate</legend><div className="form-grid"><label>Sample built-up area (sq.ft)<input type="number" min="10" step=".01" value={sample} onChange={e=>setSample(e.target.value)}/></label><label>Sample package<select value={sampleTier} onChange={e=>setSampleTier(e.target.value)}><option value="">First package</option>{tiers.filter(t=>t.id).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label></div>
      <label>Sample extra selections (JSON)<textarea className="code-input" value={sampleExtras} onChange={e=>setSampleExtras(e.target.value)}/></label><button className="button button-outline" disabled={command.busy} onClick={()=>void save('preview')}>Preview Estimate</button></fieldset>}
    {report&&<div className="panel"><ReportView report={report}/></div>}
  </div>;
}

export function LeadEditor({row,staff,owner}:{row:{id:string;name:string;phone:string;locality:string|null;email:string|null;status:string;follow_up:string|null;assignee:string|null};staff:{id:string;email:string}[];owner:boolean}) {
  const command=useAdminCommand('lead');
  const [dirty,setDirty]=useState(false);
  useDirty(dirty);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget;
    if(await command.send({id:row.id,...Object.fromEntries(new FormData(form))},'Enquiry updated.')) {setDirty(false);const note=form.elements.namedItem('note');if(note instanceof HTMLTextAreaElement)note.value='';}
  }
  return <form className="form-stack" onSubmit={submit} onChange={()=>setDirty(true)}>{command.status}
    <div className="form-grid"><label>Customer name<input name="name" defaultValue={row.name} required readOnly={!owner}/></label><label>Phone<input name="phone" type="tel" defaultValue={row.phone} required readOnly={!owner}/></label>
      <label>Project locality<input name="locality" defaultValue={row.locality??''} readOnly={!owner}/></label><label>Email<input name="email" type="email" defaultValue={row.email??''} readOnly={!owner}/></label>
      <label>Status<select name="status" defaultValue={row.status}>{leadStatuses.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Follow-up date<input name="followUp" type="date" defaultValue={row.follow_up??''}/></label>
      <label>Assignee<select name="assignee" defaultValue={row.assignee??''}><option value="">Unassigned</option>{staff.map(x=><option key={x.id} value={x.id}>{x.email}</option>)}</select></label>
    </div><label>New private note<textarea name="note" maxLength={2000}/></label><button className="button" disabled={command.busy}>Save enquiry</button>
  </form>;
}

export function ApplicationStatus({id,initial}:{id:string;initial:string}){
  const command=useAdminCommand('application');
  return <form className="form-stack" onSubmit={e=>{e.preventDefault();void command.send({id,...Object.fromEntries(new FormData(e.currentTarget))},'Application updated.');}}>
    {command.status}<label>Status<select name="status" defaultValue={initial}>{appStatuses.map(s=><option key={s}>{s}</option>)}</select></label><button className="button" disabled={command.busy}>Update application</button>
  </form>;
}

export function MediaUpload(){
  const router=useRouter();
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [error,setError]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget;
    setBusy(true);setStatus('');setError(false);
    try {
      const response=await fetch('/api/admin/upload',{method:'POST',body:new FormData(form)});
      const data=await response.json();
      setStatus(response.ok?'Image uploaded and scanned. It is ready for approval.':data.error);
      setError(!response.ok);
      if(response.ok){form.reset();router.refresh();}
    } catch {setError(true);setStatus('Image upload failed.');}
    finally {setBusy(false);}
  }
  return <form className="form-stack" onSubmit={submit}>{status&&<p className={'notice '+(error?'error':'')} role={error?'alert':'status'}>{status}</p>}
    <label>Image (JPEG, PNG, WebP or AVIF up to 10 MB)<input type="file" name="file" required accept=".jpg,.jpeg,.png,.webp,.avif"/></label>
    <label>Alt text<input name="alt" maxLength={180} required/></label><label>Caption<input name="caption" maxLength={300} required/></label><label>Image rights reference<input name="rights" maxLength={240} required/></label>
    <button className="button" disabled={busy}>{busy?'Uploading…':'Upload for review'}</button>
  </form>;
}

export function MediaControls({id,state}:{id:string;state:string}){
  const cmd=useAdminCommand('media');
  return <>{cmd.status}<div className="actions">{state==='CLEAN'&&<button className="button button-outline button-small" disabled={cmd.busy} onClick={()=>void cmd.send({id,action:'approve'},'Image approved.')}>Approve</button>}{state!=='ARCHIVED'&&<button className="text-button" disabled={cmd.busy} onClick={()=>{if(confirm('Archive this unused image?'))void cmd.send({id,action:'archive'},'Image archived.');}}>Archive</button>}</div></>;
}

export function TeamEditor({accounts}:{accounts:{id:string;email:string;role:Role;active:boolean}[]}){
  const cmd=useAdminCommand('staff');
  const [token,setToken]=useState('');
  return <div className="form-stack">{cmd.status}<form className="panel form-stack" onSubmit={async e=>{e.preventDefault();setToken('');const result=await cmd.send({action:'invite',...Object.fromEntries(new FormData(e.currentTarget))},'Invitation created.');if(result)setToken(result.token);}}>
    <h2>Invite a teammate</h2><label>Email<input type="email" required name="email"/></label><label>Role<select name="role">{roles.filter(r=>r!=='OWNER').map(r=><option key={r}>{r}</option>)}</select></label><button className="button" disabled={cmd.busy}>Create invitation</button>
    {token&&<div className="notice"><p>Copy this single-use code and share it securely with the intended recipient. It expires after 24 hours. They enter it on the <Link href="/admin/accept-invite">invitation page</Link>.</p><input aria-label="Invitation code" readOnly value={token}/></div>}
  </form>
  {accounts.map(a=><form key={a.id} className="panel form-stack" onSubmit={e=>{e.preventDefault();void cmd.send({action:'role',id:a.id,...Object.fromEntries(new FormData(e.currentTarget))},'Role changed and sessions revoked.');}}>
    <h3>{a.email}</h3><p>{a.role} · {a.active?'Active':'Revoked'}</p>
    {a.role!=='OWNER'&&a.active&&<label>Change role<select name="role" defaultValue={a.role}>{roles.filter(r=>r!=='OWNER').map(r=><option key={r}>{r}</option>)}</select></label>}
    {a.active&&<div className="actions">
      {a.role!=='OWNER'&&<button className="button button-outline" disabled={cmd.busy}>Save role</button>}
      <button type="button" className="button button-outline" disabled={cmd.busy} onClick={()=>{if(confirm('Revoke every session for this account?'))void cmd.send({action:'sessions',id:a.id},'Sessions revoked.');}}>Revoke sessions</button>
      {a.role!=='OWNER'&&<button type="button" className="text-button" disabled={cmd.busy} onClick={()=>{if(confirm('Revoke this account and its sessions?'))void cmd.send({action:'revoke',id:a.id},'Account revoked.');}}>Revoke account</button>}
    </div>}
  </form>)}</div>;
}
export const entryTypes=kinds.filter(k=>k!=='company');
