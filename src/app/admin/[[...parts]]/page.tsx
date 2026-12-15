import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound,redirect} from 'next/navigation';
import {Calculator,ChevronDown,ClipboardList,LayoutDashboard,LayoutTemplate,Settings,BriefcaseBusiness} from 'lucide-react';
import {actor,type Actor} from '@/lib/auth';
import {permits,type Permission,type Role} from '@/lib/policy';
import {db,hasDb} from '@/lib/db';
import {entryPermission,readLeadFilters,selectLeads,windowPage} from '@/lib/admin';
import {activeRate,type Rate} from '@/lib/rates';
import {catalogSchema,families,inr,sqft,type Catalog,type Report} from '@/lib/estimate';
import {residentialPlanningRates} from '@/lib/planning-rates';
import {appStatuses,contentSchema,defaultCompany,kinds,leadStatuses,leadTypes,type Kind,type Content,type Company} from '@/lib/content-schema';
import {opaque} from '@/lib/http';
import {mediaSrc} from '@/lib/paths';
import {CLIENT_SAMPLE_PROJECTS,sampleProjectPhotos} from '@/lib/sample-project-photos';
import {services} from '@/lib/brochure';
import {DEFAULT_TICKER_HIGHLIGHTS,Empty} from '@/components/common';
import {AccountForm,ApplicationStatus,CompanyEditor,ContentEditor,LeadEditor,Logout,MediaControls,MediaUpload,ProjectDeleteButton,RateEditor,TeamEditor} from '@/components/admin/forms';
import {HomePageEditor} from '@/components/admin/home-page-editor';
import {BannerPageEditor,CareersPageEditor,ContactPageEditor,PricingPageEditor,ServicesPageEditor,SocialMediasPageEditor} from '@/components/admin/site-customization-editors';
import {EstimationPageEditor} from '@/components/admin/estimation-page-editor';

export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Admin workspace',robots:{index:false,follow:false}};
const links=[
  ['Overview','/admin',LayoutDashboard,null],['Enquiries','/admin/enquiries',ClipboardList,'leads'],
  ['Site Customization','/admin/pages',LayoutTemplate,'content'],
  ['Construction Calculator Rates','/admin/calculator/rates',Calculator,'rates'],
  ['Applications','/admin/applications',BriefcaseBusiness,'jobs'],
  ['Company settings','/admin/settings/company',Settings,'company'],
] as const;
const kindNames:Record<Kind,string>={page:'Pages',service:'Services',project:'Projects',post:'Articles',category:'Blog categories',testimonial:'Testimonials',faq:'FAQs',job:'Vacancies',area:'Service areas',legal:'Legal documents',company:'Company'};
type Query=Record<string,string|string[]|undefined>;
const query=(q:Query,key:string)=>typeof q[key]==='string'?q[key].slice(0,150):'';
const date=(value:Date)=>value.toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
const inIndia=(value:Date)=>new Date(value.getTime()+330*60000).toISOString().slice(0,19);
const label=(value:string)=>value.toLowerCase().replaceAll('_',' ');
const guard=(user:Actor,p:Permission)=>{if(!permits(user.role,p))notFound();};
function Heading({title,summary}:{title:string;summary?:string}){return <div className="admin-heading"><h1>{title}</h1>{summary&&<p>{summary}</p>}</div>;}
function Pagination({path,page,next,params}:{path:string;page:number;next:boolean;params?:URLSearchParams}){
  const href=(n:number)=>path+'?'+new URLSearchParams({...Object.fromEntries(params??new URLSearchParams()),page:String(n)});
  return page>1||next?<nav aria-label="Pagination" className="actions">{page>1&&<Link href={href(page-1)}>Previous</Link>}<span>Page {page}</span>{next&&<Link href={href(page+1)}>Next</Link>}</nav>:null;
}
async function Dashboard({user}:{user:Actor}){
  const sql=db();
  const owner=user.role==='OWNER';
  const [leads,apps,counts,failed,active]=await Promise.all([
    permits(user.role,'leads')?sql`SELECT status,count(*)::int AS total FROM leads GROUP BY status`:[],
    permits(user.role,'jobs')?sql`SELECT count(*)::int AS total FROM applications WHERE status='NEW'`:[],
    permits(user.role,'content')?sql`SELECT kind,count(*) FILTER(WHERE published IS NOT NULL)::int AS live,count(*) FILTER(WHERE published IS NULL)::int AS drafts FROM content WHERE kind IN ('project','post') AND archived_at IS NULL GROUP BY kind`:[],
    owner?sql`SELECT count(*) FILTER(WHERE state='DEAD')::int AS dead,count(*) FILTER(WHERE state='QUEUED')::int AS queued FROM outbox`:[],
    owner?activeRate('residential'):null,
  ]);
  return <><Heading title="FM Builders workspace" summary="Manage approved website content, enquiries and estimate rates."/>
    <div className="metrics">{permits(user.role,'leads')&&<div><small>New enquiries</small><strong>{leads.find(l=>l.status==='NEW')?.total??0}</strong></div>}{permits(user.role,'jobs')&&<div><small>New applications</small><strong>{apps[0]?.total??0}</strong></div>}
      {owner&&<div><small>Residential rates</small><strong>{active?'Published':'Awaiting approval'}</strong></div>}</div>
    {Boolean(leads.length)&&<div className="panel"><h2>Enquiries by status</h2><ul>{leads.map(row=><li key={row.status}>{label(row.status)} · {row.total}</li>)}</ul></div>}
    {Boolean(counts.length)&&<div className="panel"><h2>Portfolio and articles</h2><ul>{counts.map(row=><li key={row.kind}>{row.kind} · {row.live} published · {row.drafts} drafts</li>)}</ul></div>}
    {owner&&<div className="panel"><h2>Publication and notification status</h2><p>{active?'Active version '+active.id:'Publish approved residential rates to enable the calculator.'}</p>
      <p>Notification queue: {failed[0]?.queued??0} pending, {failed[0]?.dead??0} failed.</p>
      {process.env.NOTIFICATIONS_ENABLED!=='true'&&<p>Email notifications are disabled. Enquiries are available in the register.</p>}
      <Link href="/admin/settings/company">Review company details</Link></div>}
  </>;
}
async function ContentScreen({user,raw,id,q}:{user:Actor;raw?:string;id?:string;q:Query}){
  const allowed=kinds.filter(k=>k!=='company'&&permits(user.role,entryPermission(k)));
  if(!raw)notFound();
  const kind=allowed.find(k=>k===raw);
  if(!kind)notFound();
  const sql=db();
  const base='/admin/content/'+kind;
  if(!id){
    const page=windowPage(query(q,'page'));
    const search=query(q,'q');
    const rows=await sql`SELECT id,slug,draft,published IS NOT NULL AS live,archived_at,updated_at FROM content
      WHERE kind=${kind} AND (${!search} OR draft->>'title' ILIKE ${'%'+search+'%'})
      ORDER BY updated_at DESC,id LIMIT 21 OFFSET ${(page-1)*20}`;
    return <><Heading title={kindNames[kind]}/><div className="actions"><Link className="button" href={base+'/new'}>Create {kind}</Link></div>
      <form className="filter-row" action={base}><label>Search titles<input name="q" defaultValue={search}/></label><button className="button button-outline">Search</button></form>
      {rows.length?<div className="record-list">{rows.slice(0,20).map(r=><article key={r.id} className="record"><div><Link href={base+'/'+r.id}>{r.draft.title}</Link><p className="muted">{r.slug} · {r.archived_at?'Archived':r.live?'Published':'Draft'}</p></div><time>{date(r.updated_at)}</time></article>)}</div>:<Empty><p>No records yet.</p></Empty>}
      <Pagination path={base} page={page} next={rows.length>20} params={new URLSearchParams({q:search})}/></>;
  }
  if(id!=='new'&&!opaque.test(id))notFound();
  const [rows,assets,cats]=await Promise.all([
    id==='new'?[]:sql`SELECT id,slug,revision,draft,published IS NOT NULL AS live FROM content WHERE id=${id} AND kind=${kind}`,
    sql<{id:string;alt:string}[]>`SELECT id,alt FROM media WHERE kind='IMAGE' AND state='APPROVED' ORDER BY created_at DESC LIMIT 300`,
    kind==='post'?sql<{slug:string;title:string}[]>`SELECT slug,published->>'title' AS title FROM content WHERE kind='category' AND published IS NOT NULL AND archived_at IS NULL ORDER BY slug`:[],
  ]);
  const row=rows[0];
  if(id!=='new'&&!row)notFound();
  const prefillTitle=id==='new'&&kind==='project'?query(q,'title'):'';
  const prefillSlug=prefillTitle?prefillTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90):'';
  const prefillStatus=query(q,'status');
  const initial:Content=row?.draft??contentSchema.parse({
    title:prefillTitle||'Untitled',
    ...(prefillTitle?{
      summary:query(q,'summary'),
      locality:query(q,'locality'),
      type:query(q,'type'),
      status:(['COMPLETED','ONGOING','PLANNED'].includes(prefillStatus)?prefillStatus:'ONGOING') as Content['status'],
      plot:query(q,'plot'),
      built:query(q,'built'),
      showOnHome:true,
    }:{}),
  });
  return <><Link href={base}>Back to {kindNames[kind].toLowerCase()}</Link><Heading title={row?.draft.title??(prefillTitle||'New '+kind)}/>
    <ContentEditor key={id} kind={kind} initial={initial} entry={row?{id:row.id,slug:row.slug,revision:row.revision,published:row.live}:prefillSlug?{id:'',slug:prefillSlug,revision:0,published:false}:undefined} canPublish={permits(user.role,'publish')} categories={cats} assets={assets}/></>;
}
async function CompanySettings({user}:{user:Actor}){
  guard(user,'company');
  const [rows,assets]=await Promise.all([
    db()<[{id:string;revision:number;draft:Company}]>`SELECT id,revision,draft FROM content WHERE kind='company' AND slug='company'`,
    db()<{id:string;alt:string}[]>`SELECT id,alt FROM media WHERE kind='IMAGE' AND state='APPROVED' ORDER BY created_at DESC LIMIT 300`,
  ]);
  return <><Heading title="Company settings" summary="Draft changes stay private until you publish them."/><div className="panel"><CompanyEditor initial={rows[0]?.draft??defaultCompany} entry={rows[0]?{id:rows[0].id,revision:rows[0].revision}:undefined} assets={assets}/></div></>;
}
const blankCatalog:Catalog={geometry:{floors:{min:1,max:4},minFloor:10,maxFloor:100000,maxPlot:1000000},tiers:[],specs:[],extras:[],phase:[],materials:[],designArea:{min:100,max:10000,step:10},disclaimer:''};
async function RateScreen({user,id,q}:{user:Actor;id?:string;q:Query}){
  guard(user,'rates');
  const clone=query(q,'clone');
  const sql=db();
  if(id && !opaque.test(id))notFound();
  const source=id||(opaque.test(clone)?clone:null);
  const [row]=source?await sql<Rate[]>`SELECT * FROM rate_versions WHERE id=${source}`:[];
  if(id&&!row)notFound();
  const family=row?.family??families.find(f=>f===query(q,'family'))??'residential';
  const [active,rows]=await Promise.all([
    activeRate(family),sql<(Rate&{email:string;scheduled:boolean})[]>`SELECT rv.*,s.email,rv.effective_at>now() AS scheduled FROM rate_versions rv JOIN staff s ON s.id=rv.actor
      WHERE rv.family=${family} ORDER BY rv.created_at DESC LIMIT 50`,
  ]);
  return <><Heading title="Construction Calculator Rates" summary="Publish approved rate versions. Historical estimates retain the rate used when they were created."/>
    <nav className="actions" aria-label="Package family">{families.map(f=><Link key={f} className="button button-outline button-small" href={'/admin/calculator/rates?family='+f} aria-current={family===f?'page':undefined}>{f}</Link>)}</nav>
    <section className="panel"><h2>Effective {family} rates</h2>{active?<><p>Version <span className="wrap-word">{active.id}</span> · Effective {date(active.effective_at)}</p>
      <ul>{active.config.tiers.map(t=><li key={t.id}>{t.name} · {t.ratePaise===null?'Custom quote':inr(t.ratePaise)+(t.unit==='area'?' per sq.ft':' fixed')}</li>)}</ul></>:<p>No approved version is currently effective.</p>}
      {rows.length>0&&<details><summary>Rate version history</summary><div className="record-list">{rows.map(r=><article className="record" key={r.id}><div><Link href={'/admin/calculator/rates/'+r.id}>{r.id}</Link><p>{r.suspended_at?'Suspended':r.published_at?r.scheduled?'Scheduled':'Published':'Draft'} · {date(r.effective_at)}</p></div><p>{r.email}<br/>{date(r.updated_at)}</p></article>)}</div></details>}
    </section>
    <section className="panel"><h2>{id?(row?.published_at?'Rate version':'Edit draft'):row?'Clone rate version':'New rate draft'}</h2>
      <RateEditor key={id||clone||family} family={family} initial={row?catalogSchema.parse(row.config):family==='residential'?(active?.config??residentialPlanningRates):blankCatalog} pointer={id&&row?{id:row.id,revision:row.revision}:undefined} effective={inIndia(id&&row?row.effective_at:new Date())}
        expires={id&&row?.expires_at?inIndia(row.expires_at):''} active={active?.config} published={Boolean(id&&row?.published_at)} suspended={Boolean(id&&row?.suspended_at)}/>
    </section></>;
}
async function Enquiries({user,id,q}:{user:Actor;id?:string;q:Query}){
  guard(user,'leads');
  const sql=db();
  if(!id){
    const page=windowPage(query(q,'page'));
    const values=readLeadFilters(key=>query(q,key));
    const [rows,staff]=await Promise.all([selectLeads(user,values,page,21),sql`SELECT id,email FROM staff WHERE active AND role IN ('OWNER','LEAD_MANAGER') ORDER BY email`]);
    // Request exactly one look-ahead record using a separate page boundary.
    const next=rows.length===21;
    const params=new URLSearchParams(Object.entries(values).filter(([,v])=>v));
    return <><Heading title="Enquiries" summary="Review incoming consultations, project details and estimate history."/>
      <form className="filter-row" action="/admin/enquiries"><label>Search name, phone or locality<input name="q" defaultValue={values.q}/></label>
        <label>Status<select name="status" defaultValue={values.status}><option value="">Any status</option>{leadStatuses.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Type<select name="type" defaultValue={values.type}><option value="">Any type</option>{leadTypes.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>From<input name="start" type="date" defaultValue={values.start}/></label><label>Through<input name="end" type="date" defaultValue={values.end}/></label>
        <label>Service<select name="service" defaultValue={values.service}><option value="">All services</option>{services.map(s=><option value={s.slug} key={s.slug}>{s.title}</option>)}</select></label>
        <label>Source<input name="source" defaultValue={values.source}/></label><label>Assignee<select name="assignee" defaultValue={values.assignee}><option value="">Anyone</option>{staff.map(s=><option key={s.id} value={s.id}>{s.email}</option>)}</select></label>
        <button className="button">Apply filters</button>{params.size>0&&<Link href="/admin/enquiries">Reset</Link>}{permits(user.role,'export')&&<a className="button button-outline" href={'/api/admin/export?'+params}>Export filtered CSV</a>}
      </form>
      {rows.length?<div className="record-list">{rows.slice(0,20).map(r=><article className="record" key={r.id}><div><Link href={'/admin/enquiries/'+r.id}>{r.name}</Link><p>{r.phone} · {r.locality||'Locality not provided'}</p></div><p>{label(r.type)} · {label(r.status)}<br/><time>{date(r.created_at)}</time></p></article>)}</div>:<Empty>No enquiries match these filters.</Empty>}
      <Pagination path="/admin/enquiries" page={page} next={next} params={params}/></>;
  }
  if(!opaque.test(id))notFound();
  const [[row],history,staff]=await Promise.all([
    sql`SELECT l.*, l.follow_up::text AS follow_up, e.report,e.rate_id, o.state AS notification FROM leads l
      LEFT JOIN estimates e ON e.id=l.estimate_id LEFT JOIN outbox o ON o.lead_id=l.id WHERE l.id=${id}`,
    sql`SELECT a.*, s.email FROM lead_activity a JOIN staff s ON s.id=a.actor WHERE lead_id=${id} ORDER BY a.created_at DESC LIMIT 100`,
    sql<{id:string;email:string}[]>`SELECT id,email FROM staff WHERE active AND role IN ('OWNER','LEAD_MANAGER') ORDER BY email`,
  ]);
  if(!row)notFound();
  const estimate=row.report as Report|null;
  return <><Link href="/admin/enquiries">Back to enquiries</Link><Heading title={row.name} summary="Customer enquiry"/>
    <div className="panel"><dl className="details-grid">
      <div><dt>Project locality</dt><dd>{row.locality||'Not provided'}</dd></div><div><dt>Phone</dt><dd><a href={'tel:'+row.phone}>{row.phone}</a> · <a href={'https://wa.me/'+row.phone.slice(1)}>Open WhatsApp</a></dd></div>
      <div><dt>Email</dt><dd>{row.email||'Not provided'}</dd></div><div><dt>Submitted</dt><dd>{date(row.created_at)}</dd></div><div><dt>Type and source</dt><dd>{label(row.type)} · {row.source}</dd></div>
      <div><dt>Project area</dt><dd>{row.area?row.area+' sq.ft':'Not provided'}</dd></div><div><dt>Consent version</dt><dd>{row.consent_version}</dd></div><div><dt>Notification</dt><dd>{row.notification||'Not available'}</dd></div>
      <div><dt>Service</dt><dd>{row.context.service||'Not provided'}</dd></div><div><dt>Reference</dt><dd className="wrap-word">{row.reference}</dd></div>
      {row.context.referredName&&<><div><dt>Referred person</dt><dd>{row.context.referredName}</dd></div><div><dt>Referred phone</dt><dd>{row.context.referredPhone}</dd></div></>}
      {row.context.access&&<div><dt>Road access</dt><dd>{row.context.access}</dd></div>}{row.context.ownership&&<div><dt>Ownership</dt><dd>{row.context.ownership}</dd></div>}
    </dl><h2>Requirements</h2><p>{row.notes||'Not provided'}</p>{row.duplicate_of&&<Link href={'/admin/enquiries/'+row.duplicate_of}>Review a possible duplicate</Link>}</div>
    <div className="panel"><h2>Original estimate</h2>{estimate?<dl className="details-grid">
      <div><dt>Floors</dt><dd>{estimate.floors.length}</dd></div><div><dt>Built-up area</dt><dd>{sqft(estimate.measuredArea)} sq.ft</dd></div>
      <div><dt>Package</dt><dd>{estimate.tier}</dd></div><div><dt>Applied rate</dt><dd>{inr(estimate.ratePaise)} / sq.ft{estimate.upperFloorRatePaise && estimate.floors.length > 1 ? ` (Ground) · ${inr(estimate.upperFloorRatePaise)} / sq.ft (1st–3rd)` : ''}</dd></div>
      <div><dt>{estimate.taxUnconfigured||estimate.unknown.length?'Known amount':'Estimated total'}</dt><dd>{inr(estimate.totalPaise)}</dd></div><div><dt>Rate version</dt><dd className="wrap-word">{row.rate_id}</dd></div>
    </dl>:<p>Not applicable</p>}</div>
    <div className="panel"><h2>Update enquiry</h2><LeadEditor row={{id:row.id,name:row.name,phone:row.phone,locality:row.locality,email:row.email,status:row.status,follow_up:row.follow_up,assignee:row.assignee}} staff={staff} owner={user.role==='OWNER'}/></div>
    <div className="panel"><h2>Notes and status history</h2>{history.length?<ul>{history.map(h=><li key={h.id}>{h.detail} · {h.email} · {date(h.created_at)}</li>)}</ul>:<p>No activity yet.</p>}</div>
  </>;
}
async function Applications({user,id,q}:{user:Actor;id?:string;q:Query}){
  guard(user,'jobs');
  const sql=db();
  if(!id){
    const page=windowPage(query(q,'page'));
    const status=query(q,'status');
    const rows=await sql`SELECT a.id,a.name,a.status,a.created_at,c.draft->>'title' AS role FROM applications a JOIN content c ON c.id=a.job_id
      WHERE (${!status} OR a.status=${status}) ORDER BY a.created_at DESC,a.id LIMIT 21 OFFSET ${(page-1)*20}`;
    return <><Heading title="Applications"/><form className="filter-row" action="/admin/applications"><label>Status<select name="status" defaultValue={status}><option value="">All statuses</option>{appStatuses.map(s=><option key={s}>{s}</option>)}</select></label><button className="button">Filter applications</button></form>
      {rows.length?<div className="record-list">{rows.slice(0,20).map(r=><article className="record" key={r.id}><div><Link href={'/admin/applications/'+r.id}>{r.name}</Link><p>{r.role} · {label(r.status)}</p></div><time>{date(r.created_at)}</time></article>)}</div>:<Empty>No applications match the filter.</Empty>}
      <Pagination path="/admin/applications" page={page} next={rows.length>20} params={new URLSearchParams({status})}/></>;
  }
  if(!opaque.test(id))notFound();
  const [r]=await sql`SELECT a.*,c.draft->>'title' AS role,m.state AS file_state FROM applications a JOIN content c ON c.id=a.job_id JOIN media m ON m.id=a.media_id WHERE a.id=${id}`;
  if(!r)notFound();
  return <><Link href="/admin/applications">Back to applications</Link><Heading title={r.name} summary={r.role}/><div className="panel">
    <p>{r.phone||'No phone'} · {r.email||'No email'}</p><p>{r.experience||'Experience not provided'}</p><p>{r.notes}</p><p>Received {date(r.created_at)} · Consent {r.consent_version}</p>
    {r.file_state==='CLEAN'?<a className="button button-outline" href={'/api/admin/resume?id='+r.id}>Download scanned resume</a>:<p>Resume review: {r.file_state}</p>}
    </div><div className="panel"><ApplicationStatus id={r.id} initial={r.status}/></div></>;
}
async function MediaPage({user,q}:{user:Actor;q:Query}){
  guard(user,'media');
  const page=windowPage(query(q,'page'));
  const search=query(q,'q');
  const rows=await db()`SELECT m.*, (SELECT count(*)::int FROM content c WHERE c.archived_at IS NULL AND (
    c.draft->'images' ? m.id::text OR c.published->'images' ? m.id::text OR c.draft->>'logo'=m.id::text OR c.published->>'logo'=m.id::text OR c.draft->>'portrait'=m.id::text OR c.published->>'portrait'=m.id::text)) AS usage
    FROM media m WHERE kind='IMAGE' AND (${!search} OR alt ILIKE ${'%'+search+'%'}) ORDER BY created_at DESC,id LIMIT 21 OFFSET ${(page-1)*20}`;
  return <><Heading title="Media library" summary="Uploaded images remain private until approved and attached to published content."/>
    <details className="panel"><summary>Upload an image</summary><MediaUpload/></details>
    <form className="filter-row" action="/admin/media"><label>Search alt text<input name="q" defaultValue={search}/></label><button className="button">Search media</button></form>
    {rows.length?<div className="record-list">{rows.slice(0,20).map(m=><article className="record" key={m.id}><div><h2>{m.alt}</h2><p>{m.caption}</p><p>{m.rights} · {m.state} · {m.usage} references</p></div>{permits(user.role,'publish')&&<MediaControls id={m.id} state={m.state}/>}</article>)}</div>:<Empty>No images found.</Empty>}
    <Pagination path="/admin/media" page={page} next={rows.length>20} params={new URLSearchParams({q:search})}/></>;
}
async function Team({user}:{user:Actor}){
  guard(user,'staff');
  const rows=await db()<{id:string;email:string;role:Role;active:boolean}[]>`SELECT id,email,role,active FROM staff ORDER BY created_at`;
  return <><Heading title="Team & access"/><TeamEditor accounts={rows}/></>;
}
async function AuditLog({user,q}:{user:Actor;q:Query}){
  guard(user,'audit');
  const page=windowPage(query(q,'page'));
  const rows=await db()`SELECT a.*,s.email FROM audit a LEFT JOIN staff s ON s.id=a.actor ORDER BY a.id DESC LIMIT 31 OFFSET ${(page-1)*30}`;
  return <><Heading title="Audit log"/><div className="record-list">{rows.slice(0,30).map(r=><article className="record" key={r.id}><div><h2>{r.action} · {r.entity}</h2><p className="wrap-word">{r.entity_id} · {r.email||'System'}</p><details><summary>Audit details</summary><pre>{JSON.stringify(r.detail,null,2)}</pre></details></div><time>{date(r.created_at)}</time></article>)}</div><Pagination path="/admin/audit" page={page} next={rows.length>30}/></>;
}

async function PagesScreen({user,pageSlug='home'}:{user:Actor;pageSlug?:string}){
  guard(user,'content');
  const sql=db();
  const canPublish=permits(user.role,'publish');
  const parsePage=(row:Record<string,unknown>|undefined)=>row?{id:String(row.id),revision:Number(row.revision),published:Boolean(row.is_pub),data:contentSchema.parse(row.draft)}:undefined;

  if(pageSlug==='services'){
    const [[pageRow],serviceRows]=await Promise.all([
      sql`SELECT id,revision,published IS NOT NULL AS is_pub,draft FROM content WHERE kind='page' AND slug='services' AND archived_at IS NULL LIMIT 1`,
      sql`SELECT id,slug,revision,published IS NOT NULL AS is_pub,draft FROM content WHERE kind='service' AND archived_at IS NULL ORDER BY updated_at DESC LIMIT 80`,
    ]);
    const managedServices=serviceRows.map(r=>({id:String(r.id),slug:String(r.slug),revision:Number(r.revision),published:Boolean(r.is_pub),data:contentSchema.parse(r.draft)}));
    return <><Heading title="Site Customization — Services" summary="Edit the Services page header, add new services, or update existing service descriptions."/>
      <ServicesPageEditor pageEntry={parsePage(pageRow)} baseServices={services} managedServices={managedServices} canPublish={canPublish}/></>;
  }

  if(pageSlug==='pricing'){
    const active=await activeRate('residential');
    const initialCatalog=active?.config??residentialPlanningRates;
    const activeRatePtr=active?{id:active.id,revision:active.revision}:undefined;
    return <><Heading title="Site Customization — Pricing" summary="Manage package rates and material/brand comparison specs."/>
      <PricingPageEditor initialCatalog={initialCatalog} activeRatePtr={activeRatePtr}/></>;
  }

  if(pageSlug==='careers'){
    const [[pageRow],jobRows]=await Promise.all([
      sql`SELECT id,revision,published IS NOT NULL AS is_pub,draft FROM content WHERE kind='page' AND slug='careers' AND archived_at IS NULL LIMIT 1`,
      sql`SELECT id,slug,revision,published IS NOT NULL AS is_pub,archived_at IS NOT NULL AS is_arch,draft FROM content WHERE kind='job' AND archived_at IS NULL ORDER BY updated_at DESC LIMIT 60`,
    ]);
    const jobs=jobRows.map(r=>({id:String(r.id),slug:String(r.slug),revision:Number(r.revision),published:Boolean(r.is_pub),archived:Boolean(r.is_arch),data:contentSchema.parse(r.draft)}));
    return <><Heading title="Site Customization — Careers" summary="Manage Careers page header and add, publish, or remove job vacancies."/>
      <CareersPageEditor pageEntry={parsePage(pageRow)} jobs={jobs} canPublish={canPublish}/></>;
  }

  if(pageSlug==='contact'){
    const [companyRow]=await sql`SELECT id,revision,draft FROM content WHERE kind='company' AND slug='company' AND archived_at IS NULL LIMIT 1`;
    const companyData=companyRow?{...defaultCompany,...(companyRow.draft as Partial<Company>)}:defaultCompany;
    const companyEntry=companyRow?{id:String(companyRow.id),revision:Number(companyRow.revision)}:undefined;
    return <><Heading title="Site Customization — Contact" summary="Edit office details, direct phone/email, social links, and consultation dropdown options."/>
      <ContactPageEditor companyData={companyData} companyEntry={companyEntry}/></>;
  }

  if(pageSlug==='estimation'){
    const [[pageRow],[companyRow],active,faqRows]=await Promise.all([
      sql`SELECT id,revision,published IS NOT NULL AS is_pub,draft FROM content WHERE kind='page' AND slug='estimation' AND archived_at IS NULL LIMIT 1`,
      sql`SELECT id,revision,draft FROM content WHERE kind='company' AND slug='company' AND archived_at IS NULL LIMIT 1`,
      activeRate('residential'),
      sql`SELECT id,slug,revision,published IS NOT NULL AS is_pub,draft FROM content WHERE kind='faq' AND archived_at IS NULL ORDER BY updated_at DESC LIMIT 40`,
    ]);
    const companyData=companyRow?{...defaultCompany,...(companyRow.draft as Partial<Company>)}:defaultCompany;
    const companyEntry=companyRow?{id:String(companyRow.id),revision:Number(companyRow.revision)}:undefined;
    const initialCatalog=active?.config??residentialPlanningRates;
    const activeRatePtr=active?{id:active.id,revision:active.revision}:undefined;
    const faqs=faqRows.map(r=>({id:String(r.id),slug:String(r.slug),revision:Number(r.revision),published:Boolean(r.is_pub),data:contentSchema.parse(r.draft)})).filter(f=>f.data.contexts.includes('cost-calculator'));
    return <><Heading title="Site Customization — Get Estimation" summary="Add, edit, or delete calculator packages, add-ons, locations, FAQs, and disclaimer."/>
      <EstimationPageEditor pageEntry={parsePage(pageRow)} initialCatalog={initialCatalog} activeRatePtr={activeRatePtr} companyData={companyData} companyEntry={companyEntry} faqs={faqs} canPublish={canPublish}/></>;
  }

  if(pageSlug==='banner'){
    const [companyRow]=await sql`SELECT id,revision,draft FROM content WHERE kind='company' AND slug='company' AND archived_at IS NULL LIMIT 1`;
    const companyData=companyRow?{...defaultCompany,...(companyRow.draft as Partial<Company>)}:defaultCompany;
    const companyEntry=companyRow?{id:String(companyRow.id),revision:Number(companyRow.revision)}:undefined;
    const initialItems=companyData.bannerItems.length?companyData.bannerItems:[...DEFAULT_TICKER_HIGHLIGHTS];
    return <><Heading title="Site Customization — Banner" summary="Add, edit, reorder, or delete the top announcement banner highlights."/>
      <BannerPageEditor companyData={companyData} companyEntry={companyEntry} initialItems={initialItems}/></>;
  }

  if(pageSlug==='social-medias'){
    const [companyRow]=await sql`SELECT id,revision,draft FROM content WHERE kind='company' AND slug='company' AND archived_at IS NULL LIMIT 1`;
    const companyData=companyRow?{...defaultCompany,...(companyRow.draft as Partial<Company>)}:defaultCompany;
    const companyEntry=companyRow?{id:String(companyRow.id),revision:Number(companyRow.revision)}:undefined;
    return <><Heading title="Site Customization — Social Medias" summary="Update Instagram, Facebook, and YouTube follower counts shown on the Home page."/>
      <SocialMediasPageEditor companyData={companyData} companyEntry={companyEntry}/></>;
  }

  if(pageSlug!=='home')notFound();
  const [[homeRow],[companyRow],storyRows,assets]=await Promise.all([
    sql`SELECT id,revision,published IS NOT NULL AS is_pub,draft FROM content WHERE kind='page' AND slug='home' AND archived_at IS NULL LIMIT 1`,
    sql`SELECT id,revision,draft FROM content WHERE kind='company' AND slug='company' AND archived_at IS NULL LIMIT 1`,
    sql`SELECT id,slug,revision,published IS NOT NULL AS is_pub,draft FROM content WHERE kind='testimonial' AND archived_at IS NULL ORDER BY updated_at DESC LIMIT 40`,
    sql<{id:string;alt:string}[]>`SELECT id,alt FROM media WHERE kind='IMAGE' AND state='APPROVED' ORDER BY created_at DESC LIMIT 60`,
  ]);
  const homeEntry=parsePage(homeRow);
  const companyData=companyRow?{...defaultCompany,...(companyRow.draft as Partial<Company>)}:defaultCompany;
  const companyEntry=companyRow?{id:String(companyRow.id),revision:Number(companyRow.revision)}:undefined;
  const stories=storyRows.map(r=>({id:String(r.id),slug:String(r.slug),revision:Number(r.revision),published:Boolean(r.is_pub),data:contentSchema.parse(r.draft)}));
  return <><Heading title="Site Customization — Home Page" summary="Manage the Home page hero text, shared stories heading, and story videos."/>
    <HomePageEditor homeEntry={homeEntry} companyData={companyData} companyEntry={companyEntry} stories={stories} assets={assets} canPublish={canPublish}/></>;
}

async function ProjectsAdminScreen({user}:{user:Actor}){
  guard(user,'content');
  const sql=db();
  const [rows,[projectsPageRow]]=await Promise.all([
    sql`SELECT id,slug,revision,published IS NOT NULL AS is_pub,draft,updated_at FROM content WHERE kind='project' AND archived_at IS NULL ORDER BY updated_at DESC LIMIT 120`,
    sql`SELECT id,revision,draft FROM content WHERE kind='page' AND slug='projects' AND archived_at IS NULL LIMIT 1`,
  ]);
  const projectsPage=projectsPageRow?{id:String(projectsPageRow.id),revision:Number(projectsPageRow.revision),data:contentSchema.parse(projectsPageRow.draft)}:undefined;
  const deletedSampleTitles=new Set((projectsPage?.data.blocks??[]).filter(b=>b.heading.startsWith('delproj::')).map(b=>b.heading.slice('delproj::'.length).trim().toLowerCase()));
  const existingTitles=new Set(rows.map(r=>contentSchema.parse(r.draft).title.trim().toLowerCase()));
  const sampleList=[...CLIENT_SAMPLE_PROJECTS.COMPLETED,...CLIENT_SAMPLE_PROJECTS.ONGOING,...CLIENT_SAMPLE_PROJECTS.PLANNED].filter(s=>{
    const key=s.title.trim().toLowerCase();
    return !existingTitles.has(key)&&!deletedSampleTitles.has(key);
  });
  return <><Heading title="Projects" summary="Upload and manage construction projects with photos and thumbnails. Projects with Visible on Home page ticked appear in Our construction projects."/>
    <div className="actions"><Link className="button" href="/admin/content/project/new">+ Add New Project</Link><Link className="button button-outline" href="/projects" target="_blank">View Public Projects</Link></div>
    {rows.length>0&&<div className="record-list">{rows.map(r=>{
      const d=contentSchema.parse(r.draft);
      const showOnHome=d.showOnHome!==false;
      const thumb=d.images[0]?mediaSrc(d.images[0],480):sampleProjectPhotos[String(r.slug)]?.src;
      return <article className="record" key={String(r.id)} style={{alignItems:'center'}}>
        <div style={{display:'flex',alignItems:'center',gap:'14px'}}>
          {thumb?/* eslint-disable-next-line @next/next/no-img-element */<img src={thumb} alt={d.title} width={84} height={60} style={{width:'84px',height:'60px',objectFit:'cover',borderRadius:'8px',flexShrink:0}}/>:<div style={{width:'84px',height:'60px',borderRadius:'8px',background:'#eef4f9',display:'grid',placeItems:'center',fontSize:'0.72rem',color:'#4b5d6b',flexShrink:0}}>No photo</div>}
          <div>
            <h3 style={{fontSize:'1.05rem',lineHeight:1.3,margin:0}}>{d.title}</h3>
            <p className="muted" style={{fontSize:'0.86rem',margin:'2px 0 0'}}>{d.status} · {r.is_pub?'Published':'Draft'} · {showOnHome?'Shown on Home page':'Hidden from Home page'}{d.locality?` · ${d.locality}`:''}</p>
          </div>
        </div>
        <div className="actions">
          <Link className="button button-outline button-small" href={`/admin/content/project/${r.id}`}>Edit &amp; Photos</Link>
          <ProjectDeleteButton id={String(r.id)} slug={String(r.slug)} revision={Number(r.revision)} title={d.title} data={d}/>
        </div>
      </article>;
    })}</div>}
    {sampleList.length>0&&<><h2 style={{marginTop:'20px',fontSize:'1.2rem'}}>Client Portfolio Showcase Projects ({sampleList.length})</h2>
      <div className="record-list">{sampleList.map(s=>{
        const qs=new URLSearchParams({title:s.title,summary:s.summary,locality:s.locality,type:s.type,status:s.status,plot:s.plot,built:s.built});
        const sampleSlug=s.title.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90);
        const sampleData=contentSchema.parse({title:s.title,summary:s.summary,locality:s.locality,type:s.type,status:s.status,plot:s.plot,built:s.built,approved:true});
        return <article className="record" key={s.id} style={{alignItems:'center'}}>
          <div style={{display:'flex',alignItems:'center',gap:'14px'}}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.coverSrc} alt={s.coverAlt} width={84} height={60} style={{width:'84px',height:'60px',objectFit:'cover',borderRadius:'8px',flexShrink:0}}/>
            <div>
              <h3 style={{fontSize:'1.05rem',lineHeight:1.3,margin:0}}>{s.title}</h3>
              <p className="muted" style={{fontSize:'0.86rem',margin:'2px 0 0'}}>{s.status} · Portfolio showcase · {s.locality}{s.built?` · ${s.built}`:''}</p>
            </div>
          </div>
          <div className="actions">
            <Link className="button button-outline button-small" href={`/admin/content/project/new?${qs.toString()}`}>Customize / Upload Photos</Link>
            <ProjectDeleteButton slug={sampleSlug} title={s.title} data={sampleData} projectsPage={projectsPage}/>
          </div>
        </article>;
      })}</div></>}
    {rows.length===0&&sampleList.length===0&&<Empty>No projects added yet.</Empty>}</>;
}

export default async function Admin({params,searchParams}:{params:Promise<{parts?:string[]}>;searchParams:Promise<Query>}){
  const parts=(await params).parts??[];
  const [section,sub,id]=parts;
  if(parts.length>3)notFound();
  if((section==='login'||section==='accept-invite')&&!sub) {
    if(section==='login'&&await actor())redirect('/admin');
    const invite=section==='accept-invite';
    return <main id="main" className="login grid-paper"><div className="panel"><Link href="/">FM Builders</Link><Heading title={invite?'Activate admin account':'Admin sign in'}/><AccountForm invite={invite} available={hasDb()}/></div></main>;
  }
  const user=await actor();
  if(!user)redirect('/admin/login');
  const q=await searchParams;
  let body:React.ReactNode;
  if(!section)body=<Dashboard user={user}/>;
  else if(section==='pages'&&!id)body=<PagesScreen user={user} pageSlug={sub||'home'}/>;
  else if(section==='projects'&&!sub)body=<ProjectsAdminScreen user={user}/>;
  else if(section==='content')body=<ContentScreen user={user} raw={sub} id={id} q={q}/>;
  else if(section==='settings'&&sub==='company'&&!id)body=<CompanySettings user={user}/>;
  else if(section==='calculator'&&sub==='rates')body=<RateScreen user={user} id={id} q={q}/>;
  else if(section==='enquiries'&&!id)body=<Enquiries user={user} id={sub} q={q}/>;
  else if(section==='applications'&&!id)body=<Applications user={user} id={sub} q={q}/>;
  else if(section==='media'&&!sub)body=<MediaPage user={user} q={q}/>;
  else if(section==='team'&&!sub)body=<Team user={user}/>;
  else if(section==='audit'&&!sub)body=<AuditLog user={user} q={q}/>;
  else notFound();
  const customizationSubLinks=[
    ['Home Page','/admin/pages/home'],
    ['Services','/admin/pages/services'],
    ['Pricing','/admin/pages/pricing'],
    ['Projects','/admin/projects'],
    ['Careers','/admin/pages/careers'],
    ['Contact','/admin/pages/contact'],
    ['Get Estimation','/admin/pages/estimation'],
    ['Banner','/admin/pages/banner'],
    ['Social Medias','/admin/pages/social-medias'],
  ] as const;
  const currentPath='/admin'+(parts.length?'/'+parts.join('/'):'');
  const isCustomizationActive=section==='pages'||section==='projects';
  const menu=links.filter(([,,,permission])=>!permission||permits(user.role,permission));
  const navigation=<nav aria-label="Admin navigation">{menu.map(([title,href,Icon])=>{
    if(href==='/admin/pages'){
      return <details className="admin-nav-group" key={href} open={isCustomizationActive}>
        <summary className="admin-nav-summary">
          <span className="admin-nav-summary-label"><Icon size={17}/>{title}</span>
          <ChevronDown size={15} className="admin-nav-chevron" aria-hidden="true"/>
        </summary>
        <div className="admin-nav-sub">
          {customizationSubLinks.map(([subTitle,subHref])=>(
            <Link href={subHref} key={subHref} data-active={currentPath===subHref||(subHref==='/admin/pages/home'&&currentPath==='/admin/pages')?'true':undefined}>{subTitle}</Link>
          ))}
        </div>
      </details>;
    }
    return <Link href={href} key={href} data-active={currentPath===href?'true':undefined}><Icon size={17}/>{title}</Link>;
  })}</nav>;
  return <div className="admin-frame"><aside className="admin-sidebar"><Link className="admin-brand" href="/admin">FM Builders</Link><p>{label(user.role)}</p><div className="desktop-admin-nav">{navigation}</div><details className="mobile-admin-nav"><summary>Workspace navigation</summary>{navigation}</details><Link href="/">View website</Link><Logout/></aside><main id="main" className="admin-main">{body}</main></div>;
}
