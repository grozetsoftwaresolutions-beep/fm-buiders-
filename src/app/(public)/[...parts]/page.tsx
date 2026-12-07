import type {Metadata} from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {notFound,permanentRedirect} from 'next/navigation';
import {MapPin} from 'lucide-react';
import {activeRate} from '@/lib/rates';
import {families,type Family} from '@/lib/estimate';
import {company,entries,entry,intakeEnabled,openJob,publishedAlias} from '@/lib/content';
import {services,faq,aftercare,founderTimeline,founderAffiliations} from '@/lib/brochure';
import {legalPaths} from '@/lib/paths';
import {opaque,origin} from '@/lib/http';
import {resumeReady} from '@/lib/storage';
import {Asset,Blocks,Channels,Consultation,Empty,EntryCards,Faq,PageLead,ReasonCards,ServiceCards} from '@/components/common';
import {ApplicationForm,LeadForm} from '@/components/forms';
import {CalculatorWizard} from '@/components/calculator-wizard';
import {PackageCompare} from '@/components/calculator';
import {Gallery} from '@/components/gallery';
import {ImageComparison} from '@/components/image-comparison';
import {publicImages} from '@/lib/media';
import {Structured,absolute} from '@/components/structured';
import {mediaSrc} from '@/lib/paths';
import {ConstructionPhotos,serviceStory,type PhotoStory} from '@/components/construction-photos';

type Query=Record<string,string|string[]|undefined>;
type Props={params:Promise<{parts:string[]}>;searchParams:Promise<Query>};
const baseTitles:Record<string,string>={
  about:'About FM Builders', services:'Construction services', pricing:'Construction packages',
  'cost-calculator':'Construction cost calculator',projects:'Projects',blog:'Building journal',careers:'Careers',
  contact:'Contact FM Builders','service-areas':'Service areas','joint-venture':'Joint venture',referral:'Project referral',
  privacy:'Privacy notice',terms:'Website terms','estimate-disclaimer':'Estimate disclaimer',
};
const directories={
  projects:{kind:'project',summary:'Explore FM Builders projects by construction status or type.'},
  blog:{kind:'post',summary:'Guides on planning, estimating and building in the Delta District.'},
  careers:{kind:'job',summary:'Explore open roles at FM Builders.'},
  'service-areas':{kind:'area',summary:'Construction and consulting from our base in Kumbakonam.'},
} as const;
type Directory=keyof typeof directories;
const directoryStories:Record<Directory,PhotoStory>={projects:'projects',blog:'blog',careers:'careers','service-areas':'areas'};
const isDirectory=(value:string):value is Directory=>Object.hasOwn(directories,value);
const read=(q:Query,key:string)=>typeof q[key]==='string'?q[key].slice(0,140):'';
const safePage=(q:Query)=>/^\d{1,3}$/.test(read(q,'page'))?Math.max(1,Number(read(q,'page'))):1;

export async function generateMetadata({params}:Props):Promise<Metadata> {
  const [root,detail]= (await params).parts;
  const service=detail&&root==='services'?services.find(item=>item.slug===detail):null;
  const item=detail&&isDirectory(root)?await entry(directories[root].kind,detail):service?await entry('service',service.slug):null;
  const title=item?.published.seoTitle||item?.published.title||service?.title||(detail&&root==='pricing'?detail[0].toUpperCase()+detail.slice(1)+' packages':baseTitles[root]);
  const description=item?.published.seoDescription||item?.published.summary||service?.summary||(isDirectory(root)?directories[root].summary:undefined);
  return {title,description,alternates:{canonical:new URL('/'+(await params).parts.join('/'),origin()).href},
    ...(title?{openGraph:{title,description,...(item?.published.images[0]?{images:[absolute(mediaSrc(item.published.images[0],1200))]}:{})}}:{}),
  };
}

async function Pricing({detail,query}:{detail?:string;query:Query}) {
  const c=await company();
  if(!detail)return <><PageLead title={baseTitles.pricing} summary="Review available scopes and specifications before requesting a detailed quote."/>
    <section className="section"><div className="wrap entry-grid">{([['Residential construction','residential','Compare scopes, specifications and approved construction rates.'],['Design services','design','Review design-only packages and fee rules.'],...(c.commercial?[['Commercial construction','commercial','Review commercial scopes or request an itemised quote.']]:[])]).map(([title,slug,summary])=><article className="panel" key={slug}><h2>{title}</h2><p>{summary}</p><Link href={'/pricing/'+slug} className="text-link">View {slug} packages</Link></article>)}</div></section><ConstructionPhotos story="pricing"/><Consultation/></>;
  if (!families.includes(detail as Family)||(detail==='commercial'&&!c.commercial))notFound();
  const rate=await activeRate(detail as Family);
  const name=detail[0].toUpperCase()+detail.slice(1);
  return <><PageLead parent={{label:'Pricing',href:'/pricing'}} title={name+' packages'} summary="Package scope, pricing and exclusions for your project."/>
    <section className="section"><div className="wrap">{rate?<><p>Effective {rate.effective_at.toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'long'})}{rate.expires_at&&' · Valid until '+rate.expires_at.toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</p><PackageCompare key={rate.id} config={rate.config} family={detail} version={rate.id}/></>:
    <Empty><h2>Request a tailored estimate</h2><p>Share your location and scope so the team can discuss pricing for your project.</p><Link className="button" href={'/contact'+(read(query,'service')?'?service='+encodeURIComponent(read(query,'service')):'')}>Request an estimate</Link></Empty>}</div></section><ConstructionPhotos story={detail==='design'?'design':'pricing'}/></>;
}

async function DirectoryList({root,query}:{root:Directory;query:Query}) {
  const def=directories[root];
  const q=read(query,'q').trim();
  const category=read(query,'category');
  const status=['COMPLETED','ONGOING','PLANNED'].includes(read(query,'status'))?read(query,'status'):'';
  const type=read(query,'type');
  const page=safePage(query);
  const size=9;
  const [c,items,next,categories]=await Promise.all([
    company(),entries(def.kind,{q,category,status,type,page,size}),entries(def.kind,{q,category,status,type,page:page+1,size}),
    root==='blog'?entries('category',{size:60}):Promise.resolve([]),
  ]);
  const locationFallback=root==='service-areas'&&!items.length&&page===1;
  const filters=new URLSearchParams(Object.entries({q,category,status,type}).filter(([,value])=>value));
  const pageUrl=(n:number)=>'/'+root+'?'+new URLSearchParams({...Object.fromEntries(filters),page:String(n)});
  return <><PageLead title={baseTitles[root]} summary={def.summary}/><section className="section"><div className="wrap">
    {(root==='projects'||root==='blog')&&<form className="filter-row" action={'/'+root}>
      {root==='blog'?<><label>Search articles<input name="q" defaultValue={q} maxLength={140}/></label>
        <label>Category<select name="category" defaultValue={category}><option value="">All categories</option>{categories.map(item=><option key={item.id} value={item.slug}>{item.published.title}</option>)}</select></label></>:
        <><label>Project status<select name="status" defaultValue={status}><option value="">All statuses</option><option value="COMPLETED">Completed</option><option value="ONGOING">Ongoing</option><option value="PLANNED">Planned</option></select></label>
        <label>Project type<input name="type" defaultValue={type} maxLength={100}/></label></>}
      <button className="button">Apply filters</button>{filters.size>0&&<Link href={'/'+root}>Reset filters</Link>}
    </form>}
    {items.length?<EntryCards items={items} base={'/'+root}/>:locationFallback?<div className="panel"><h2>{c.locality}</h2><p>Contact FM Builders to discuss a site in the {c.region}.</p>{c.areas.length>0&&<ul>{c.areas.map(a=><li key={a}>{a}</li>)}</ul>}<Link className="text-link" href="/contact">{c.quoteLabel}</Link></div>:
      <Empty><h2>{page>1||filters.size?'No matching results':root==='projects'?'Project profiles are being prepared':root==='careers'?'No open roles at the moment':'No articles published yet'}</h2>
      <p>{root==='projects'?'For relevant examples, discuss your requirements with our team.':root==='careers'?'Check this page for future vacancies.':'Browse our services and planning options.'}</p><Link className="text-link" href={root==='projects'?'/contact':'/services'}>{root==='projects'?c.quoteLabel:'Explore services'}</Link></Empty>}
    {(page>1||next.length>0)&&<nav className="actions" aria-label="Pagination">{page>1&&<Link href={pageUrl(page-1)}>Previous page</Link>}<span>Page {page}</span>{next.length>0&&<Link href={pageUrl(page+1)}>Next page</Link>}</nav>}
  </div></section><ConstructionPhotos story={directoryStories[root]}/></>;
}

async function DirectoryDetail({root,slug}:{root:Directory;slug:string}) {
  const item=await entry(directories[root].kind,slug);
  if(!item){
    const canonical=await publishedAlias(directories[root].kind,slug);
    if(canonical)permanentRedirect('/'+root+'/'+canonical);
    notFound();
  }
  const data=item.published;
  const images=await publicImages(data.images);
  const related=root==='careers'?[]:(await entries(directories[root].kind,{size:4})).filter(x=>x.slug!==slug).slice(0,3);
  return <>
    <Structured data={{'@type':'BreadcrumbList',itemListElement:[['Home','/'],[baseTitles[root],'/'+root],[data.title,'/'+root+'/'+slug]].map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:absolute(path)}))}}/>
    {root==='blog'&&<Structured data={{'@type':'Article',headline:data.title,description:data.summary,datePublished:item.published_at.toISOString(),...(data.author?{author:{'@type':'Person',name:data.author}}:{}),...(images[0]?{image:absolute(mediaSrc(images[0].id,1200))}:{})}}/>}
    {root==='careers'&&openJob(item)&&<Structured data={{'@type':'JobPosting',title:data.title,description:[data.summary,...data.blocks.map(block=>block.body)].join(' '),datePosted:item.published_at.toISOString(),validThrough:data.closing,hiringOrganization:{'@type':'Organization',name:(await company()).title},jobLocation:{'@type':'Place',address:{'@type':'PostalAddress',addressLocality:data.locality,addressCountry:'IN'}}}}/>}
    <PageLead title={data.title} summary={data.summary} parent={{label:baseTitles[root],href:'/'+root}}/>
    <section className="section"><div className="wrap">
      {root==='projects'&&<p className="entry-meta">{[data.locality,data.type,data.status.toLowerCase(),data.plot&&'Plot '+data.plot,data.built&&'Built-up '+data.built].filter(Boolean).join(' · ')}</p>}
      {root==='blog'&&<p className="entry-meta">{[data.author,data.category.replaceAll('-',' '),item.published_at.toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'long'})].filter(Boolean).join(' · ')}</p>}
      {root==='careers'&&<p className="entry-meta">{[data.locality,data.type,data.closing&&'Applications close '+data.closing].filter(Boolean).join(' · ')}</p>}
      <Blocks item={item}/>{data.link&&<p><a className="text-link" href={data.link}>Read the related source</a></p>}
      {images.length>0&&<Gallery images={images}/>}
      {root==='careers'&&<div className="panel form-panel"><h2>{openJob(item)?'Apply for this role':'Applications closed'}</h2><ApplicationForm job={slug} enabled={openJob(item)&&resumeReady()&&await intakeEnabled()}/></div>}
    </div></section>
    {related.length>0&&<section className="section section-sky"><div className="wrap"><h2>Also explore</h2><EntryCards items={related} base={'/'+root}/></div></section>}
    <ConstructionPhotos story={directoryStories[root]}/>
    {root!=='careers'&&<Consultation href={root==='projects'?'/contact?project='+slug:'/contact'}/>}
  </>;
}

async function About() {
  const [c,item]=await Promise.all([company(),entry('page','about')]);
  const [portrait]=await publicImages(c.portrait?[c.portrait]:[]);
  const affiliationLogos=new Map<string,string>(founderAffiliations.map(([name,,logo])=>[name.toLowerCase(),logo]));
  const affiliations=c.memberships.length
    ?c.memberships.map(name=>[name,'',affiliationLogos.get(name.trim().toLowerCase())] as const)
    :founderAffiliations;
  return <>
    <PageLead title={item?.published.title||'About FM Builders'} summary={item?.published.summary||'A civil engineering and construction firm based in Kumbakonam, serving clients across the Delta District.'}/>
    <section className="section founder-section">
      <div className="wrap founder-grid">
        {portrait?<Asset image={portrait} className="founder-photo" sizes="(max-width: 740px) 88vw, 34vw" showCaption/>:
          <figure className="founder-photo">
            {/* The two restored portrait exports are bundled at their display sizes. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/farith-ahamed-560.webp" srcSet="/images/farith-ahamed-560.webp 560w, /images/farith-ahamed-1120.webp 1120w"
              sizes="(max-width: 740px) 88vw, 34vw" alt={c.founder} width={1120} height={1400} loading="lazy"/>
            <figcaption>Portrait restored from the company brochure</figcaption>
          </figure>}
        <div className="founder-copy">
          <p className="eyebrow">Founder &amp; civil engineer</p>
          <h2>{c.founder}</h2>
          <p>Farith Ahamed brings experience in civil engineering, site quality assurance and project delivery in India and the UAE to the work he leads at FM Builders.</p>
          <ol className="founder-timeline">
            {founderTimeline.map(([title,description])=><li key={title}><h3>{title}</h3><p>{description}</p></li>)}
          </ol>
        </div>
      </div>
    </section>
    <section className="section section-sky">
      <div className="wrap">
        <div className="about-overview"><h2>Planning, engineering and construction</h2>
          <p>FM Builders coordinates architectural planning, elevation design, estimates, building approval support and structural design. Clients can choose a total contract, a labour contract or civil engineering consultancy according to what the project needs.</p>
          <p>{c.experience||'The company brochure cites 10 years of experience. It describes a focus on reliable work, clear communication and construction tailored to each client’s site, scope and budget.'}</p>
          <Blocks item={item}/>
        </div>
        <div className="split about-values"><div><h2>Our mission</h2><p>{c.mission}</p></div><div><h2>Our vision</h2><p>{c.vision}</p></div></div>
      </div>
    </section>
    <ConstructionPhotos story="about"/>
    <section className="section section-sky"><div className="wrap">
      <h2>What guides our work</h2><ReasonCards/>
    </div></section>
    <section className="section"><div className="wrap split affiliations">
      <div><h2>Professional and community affiliations</h2><p>{c.memberships.length?'Organisations listed by FM Builders.':'Organisations listed in the company brochure, with dates for historical roles.'}</p></div>
      <ul>{affiliations.map(([name,role,logo])=><li key={name}>
        <div><strong>{name}</strong>{role&&<span>{role}</span>}</div>
        {logo&&<Image className="affiliation-logo" src={'/images/affiliations/'+logo+'.webp'} alt="" width={78} height={36} unoptimized/>}
      </li>)}</ul>
    </div></section>
    <Consultation/>
  </>;
}

async function ServicePage({slug}:{slug?:string}) {
  const [c,managed]=await Promise.all([company(),entries('service',{size:60})]);
  const visible=services.filter(s=>s.slug!=='commercial-construction'||c.commercial).map(s=>{
    const item=managed.find(row=>row.slug===s.slug)?.published;
    return item?{...s,title:item.title,summary:item.summary||s.summary}:s;
  });
  if(!slug)return <><PageLead title={baseTitles.services} summary="Planning, engineering, construction and consulting for your project."/>
    {Array.from(new Set(visible.map(s=>s.group))).map((group,i)=><section className={'section '+(i%2?'section-sky':'')} key={group}><div className="wrap"><h2>{group}</h2><ServiceCards items={visible.filter(s=>s.group===group)}/></div></section>)}
    <ConstructionPhotos story="construction"/>
    <Consultation/></>;
  const service=visible.find(s=>s.slug===slug);
  if(!service)notFound();
  const extra=managed.find(row=>row.slug===slug);
  const images=await publicImages(extra?.published.images??[]);
  const faqs=(await entries('faq',{size:60})).filter(row=>row.published.contexts.includes(slug)||row.published.contexts.includes('services'));
  return <><Structured data={{'@type':'Service',name:service.title,description:service.summary,provider:{'@type':'Organization',name:c.title},areaServed:c.region,url:absolute('/services/'+slug)}}/><PageLead title={service.title} summary={service.summary} parent={{label:'Services',href:'/services'}}/>
    <section className="section"><div className="wrap story-grid"><div><h2>What we can deliver</h2><ul>{service.deliverables.map(x=><li key={x}>{x}</li>)}</ul><h2>How it works</h2><p>{service.process}</p>{slug==='total-contract'&&<><h2>Support after handover</h2><p>{aftercare}</p></>}<Blocks item={extra}/></div>
      <aside className="panel"><h2>What to bring</h2><p>{service.inputs}</p><p>We agree deliverables, responsibilities and exclusions before work starts.</p><Link className="button" href={'/contact?service='+slug}>{c.quoteLabel}</Link>
      {slug==='estimation-budgeting'&&<p><Link href="/cost-calculator">Calculate construction cost</Link></p>}</aside></div></section>
    {images.length>0&&<section className="section section-sky"><div className="wrap">{extra?.published.compareImages&&images.length>=2&&<ImageComparison first={images[0]} second={images[1]}/>}<Gallery images={images}/></div></section>}
    <ConstructionPhotos story={serviceStory(slug)}/>
    <section className="section section-sky"><div className="wrap split"><h2>Common questions</h2><Faq items={[[service.question,service.answer],...faqs.map(row=>[row.published.title,row.published.summary] as const)]}/></div></section>
    <section className="section"><div className="wrap"><h2>Related services</h2><ServiceCards items={visible.filter(s=>s.slug!==slug&&s.group===service.group).slice(0,3)}/></div></section>
  </>;
}

async function Contact({query}:{query:Query}) {
  const [c,enabled,item]=await Promise.all([company(),intakeEnabled(),entry('page','contact')]);
  const service=services.find(s=>s.slug===read(query,'service')&&(s.slug!=='commercial-construction'||c.commercial));
  const project=read(query,'project')?await entry('project',read(query,'project')):null;
  const rateId=read(query,'version');
  const tier=read(query,'tier');
  const rate=opaque.test(rateId)?(await Promise.all(families.map(f=>activeRate(f)))).find(r=>r?.id===rateId&&(r.family!=='commercial'||c.commercial)&&r.config.tiers.some(t=>t.id===tier)) : null;
  return <><PageLead title={item?.published.title||baseTitles.contact} summary={item?.published.summary||'Tell us what you’re planning and where the work will take place.'}/>
    <section className="section"><div className="wrap contact-grid"><aside className="panel"><h2>{c.title}</h2><p><MapPin size={15}/> {c.address||c.locality}</p><p>Serving the {c.region}</p>{c.hours&&<p>{c.hours}</p>}{c.map&&<p><a href={c.map}>Open map</a></p>}<Channels/><Blocks item={item}/></aside>
    <div className="panel"><h2>{c.quoteLabel}</h2>{project&&<p>Discuss a project like {project.published.title}.</p>}
    <LeadForm enabled={enabled} service={service?.slug} type={project?'SITE_VISIT':rate?'PACKAGE':'SERVICE'} commercial={c.commercial} project={project?.slug} initialArea={rate?.family==='design'&&/^\d{1,6}$/.test(read(query,'area'))?read(query,'area'):undefined} tier={rate?tier:undefined} rateId={rate?.id}/></div></div></section><ConstructionPhotos story="contact" compact/></>;
}

async function Legal({slug}:{slug:typeof legalPaths[number]}) {
  const item=await entry('legal',slug);
  const fallback={
    privacy:'The enquiry form uses your contact information and project details to respond to your request. The calculator does not ask for contact information to produce an estimate. The production privacy policy is awaiting approval.',
    terms:'FM Builders will confirm any agreed work, scope and terms in writing. Reviewed website terms are awaiting publication.',
    'estimate-disclaimer':'An estimate is an approximate planning aid. FM Builders confirms project scope, quantities, pricing and timelines separately after reviewing the site and drawings. Partial estimates identify items that need a custom quote or tax confirmation.',
  };
  return <><PageLead title={item?.published.title||baseTitles[slug]} summary={item?.published.summary}/><section className="section"><div className="wrap prose">{item?<Blocks item={item}/>:<p>{fallback[slug]}</p>}</div></section><ConstructionPhotos story="reference" compact/></>;
}

export default async function Route({params,searchParams}:Props) {
  const parts=(await params).parts;
  const [root,detail]=parts;
  if(parts.length>2)notFound();
  const query=await searchParams;
  if(root==='services')return <ServicePage slug={detail}/>;
  if(root==='pricing')return <Pricing detail={detail} query={query}/>;
  if(isDirectory(root))return detail?<DirectoryDetail root={root} slug={detail}/>:<DirectoryList root={root} query={query}/>;
  if(detail)notFound();
  if(root==='about')return <About/>;
  if(root==='contact')return <Contact query={query}/>;
  if(root==='cost-calculator') {
    const [rate,enabled]=await Promise.all([activeRate('residential'),intakeEnabled()]);
    return <><PageLead title="House construction cost calculator" summary="Plan your build floor by floor. Compare published FM Builders packages, add the work you need, and save an itemised estimate."/>
      <section className="section estimate-section"><div className="wrap">
        <CalculatorWizard key={rate?.id??'area-planner'} config={rate?.config} version={rate?.id} effective={rate?.effective_at.toISOString()} preset={read(query,'tier')} enabled={enabled}/>
      </div></section>
      <section className="section section-sky"><div className="wrap split"><h2>Planning your budget</h2><Faq items={[['What is built-up area?','For budgeting, enter the proposed built-up area of each floor. Agree the exact measurement method and billable scope before signing a contract.'],faq[1]]}/></div></section><ConstructionPhotos story="calculator" compact/></>;
  }
  if(legalPaths.includes(root as typeof legalPaths[number]))return <Legal slug={root as typeof legalPaths[number]}/>;
  if(root==='joint-venture'||root==='referral'){
    const [c,item,enabled]=await Promise.all([company(),entry('page',root),intakeEnabled()]);
    if(!(root==='joint-venture'?c.jv:c.referral)||!item)notFound();
    return <><PageLead title={item.published.title} summary={item.published.summary}/><section className="section"><div className="wrap split"><Blocks item={item}/><LeadForm enabled={enabled} type={root==='joint-venture'?'JV':'REFERRAL'} source={root}/></div></section><ConstructionPhotos story="construction"/></>;
  }
  notFound();
}
