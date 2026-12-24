import type {Metadata} from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {notFound,permanentRedirect} from 'next/navigation';
import {ExternalLink,Mail,MapPin,Phone} from 'lucide-react';
import {activeRate,hasEffectivePublishedRate} from '@/lib/rates';
import {residentialPlanningRates} from '@/lib/planning-rates';
import {families,type Family} from '@/lib/estimate';
import {company,entries,entry,intakeEnabled,openJob,publishedAlias} from '@/lib/content';
import {services,faq,aftercare,founderTimeline,founderAffiliations} from '@/lib/brochure';
import {legalPaths} from '@/lib/paths';
import {origin} from '@/lib/http';
import {resumeReady} from '@/lib/storage';
import {Asset,Blocks,Consultation,Empty,EntryCards,Faq,PageLead,ReasonCards,ServiceCards} from '@/components/common';
import {ApplicationForm,LeadForm} from '@/components/forms';
import {CalculatorWizard} from '@/components/calculator-wizard';
import {PackageCompare} from '@/components/calculator';
import {Gallery} from '@/components/gallery';
import {ImageComparison} from '@/components/image-comparison';
import {publicImages} from '@/lib/media';
import {Structured,absolute} from '@/components/structured';
import {mediaSrc} from '@/lib/paths';
import {sampleProjectPhotos} from '@/lib/sample-project-photos';
import {ProjectPhotoGrid} from '@/components/project-photo-grid';
import {ProjectsShowcase} from '@/components/projects-showcase';
import {ProjectDetailLayout} from '@/components/project-detail-hero';
import {ConstructionPhotos,serviceStory,type PhotoStory} from '@/components/construction-photos';
import {HomeownerStories} from '@/components/homeowner-stories';
import {ServicesShowcase} from '@/components/services-showcase';
import {ServiceDetailShowcase} from '@/components/service-detail-showcase';
import {PricingShowcase} from '@/components/pricing-showcase';
import {ContactWhatsappWizard} from '@/components/contact-whatsapp-wizard';
import {homeownerStoryVideos} from '@/lib/homeowner-videos';

type Query=Record<string,string|string[]|undefined>;
type Props={params:Promise<{parts:string[]}>;searchParams:Promise<Query>};
const baseTitles:Record<string,string>={
  about:'About FM Builders', services:'Construction services', pricing:'Construction packages',
  'cost-calculator':'Construction cost calculator',projects:'Projects',careers:'Careers',
  contact:'Contact FM Builders','service-areas':'Service areas','joint-venture':'Joint venture',referral:'Project referral',
  privacy:'Privacy notice',terms:'Website terms','estimate-disclaimer':'Estimate disclaimer',
};
const directories={
  projects:{kind:'project',summary:'Explore FM Builders projects by construction status or type.'},
  careers:{kind:'job',summary:'Explore open roles at FM Builders.'},
  'service-areas':{kind:'area',summary:'Construction and consulting from our base in Kumbakonam.'},
} as const;
type Directory=keyof typeof directories;
const directoryStories:Record<Directory,PhotoStory>={projects:'projects',careers:'careers','service-areas':'areas'};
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
  const [c,pageEntry]=await Promise.all([company(),entry('page','pricing')]);
  if(!detail) {
    const published=await activeRate('residential');
    return <><PageLead className="pricing-page-lead" title={pageEntry?.published.title||baseTitles.pricing} summary={pageEntry?.published.summary||'Review available scopes and specifications before requesting a detailed quote.'}/>
      <PricingShowcase config={published?.config??residentialPlanningRates}/>
      <Consultation/></>;
  }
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
  const [c,items,next,pageEntry]=await Promise.all([
    company(),entries(def.kind,{q,category,status,type,page,size}),entries(def.kind,{q,category,status,type,page:page+1,size}),
    root==='careers'||root==='projects'?entry('page',root):Promise.resolve(null),
  ]);
  const locationFallback=root==='service-areas'&&!items.length&&page===1;
  const filters=new URLSearchParams(Object.entries({q,category,status,type}).filter(([,value])=>value));
  const pageUrl=(n:number)=>'/'+root+'?'+new URLSearchParams({...Object.fromEntries(filters),page:String(n)});
  if(root==='projects'){
    const hiddenTitles=(pageEntry?.published.blocks??[]).filter(b=>b.heading.startsWith('delproj::')).map(b=>b.heading.slice('delproj::'.length));
    return <><PageLead className="projects-page-lead" title={baseTitles[root]} summary={def.summary}/>
      <ProjectsShowcase items={items} status={status} type={type} hasFilters={filters.size>0} hiddenTitles={hiddenTitles}/>
      {(page>1||next.length>0)&&<section className="section"><div className="wrap"><nav className="actions" aria-label="Pagination">{page>1&&<Link href={pageUrl(page-1)}>Previous page</Link>}<span>Page {page}</span>{next.length>0&&<Link href={pageUrl(page+1)}>Next page</Link>}</nav></div></section>}
      <ConstructionPhotos story={directoryStories[root]}/></>;
  }
  return <><PageLead className={root==='careers'?'careers-page-lead':undefined} title={pageEntry?.published.title||baseTitles[root]} summary={pageEntry?.published.summary||def.summary}/><section className="section"><div className="wrap">
    {items.length?<EntryCards items={items} base={'/'+root}/>:locationFallback?<div className="panel"><h2>{c.locality}</h2><p>Contact FM Builders to discuss a site in the {c.region}.</p>{c.areas.length>0&&<ul>{c.areas.map(a=><li key={a}>{a}</li>)}</ul>}<Link className="text-link" href="/contact">{c.quoteLabel}</Link></div>:
      <Empty><h2>{page>1||filters.size?'No matching results':root==='careers'?'No open roles at the moment':'No articles published yet'}</h2>
      <p>{root==='careers'?'Check this page for future vacancies.':'Browse our services and planning options.'}</p><Link className="text-link" href="/services">Explore services</Link></Empty>}
    {(page>1||next.length>0)&&<nav className="actions" aria-label="Pagination">{page>1&&<Link href={pageUrl(page-1)}>Previous page</Link>}<span>Page {page}</span>{next.length>0&&<Link href={pageUrl(page+1)}>Next page</Link>}</nav>}
  </div></section>{root!=='careers'&&<ConstructionPhotos story={directoryStories[root]}/>}</>;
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
  const fallbackPhoto=root==='projects'&&!images.length?sampleProjectPhotos[slug]:undefined;
  const hiddenSet=new Set(data.hiddenSamplePhotos??[]);
  const visibleFallbackGallery=fallbackPhoto?fallbackPhoto.gallery.filter(g=>!hiddenSet.has(g.src)):[];
  const related=root==='careers'?[]:(await entries(directories[root].kind,{size:4})).filter(x=>x.slug!==slug).slice(0,3);
  const galleryNode=images.length>0?<Gallery images={images}/>:visibleFallbackGallery.length>0?<ProjectPhotoGrid photos={visibleFallbackGallery}/>:null;
  return <>
    <Structured data={{'@type':'BreadcrumbList',itemListElement:[['Home','/'],[baseTitles[root],'/'+root],[data.title,'/'+root+'/'+slug]].map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:absolute(path)}))}}/>
    {root==='careers'&&openJob(item)&&<Structured data={{'@type':'JobPosting',title:data.title,description:[data.summary,...data.blocks.map(block=>block.body)].join(' '),datePosted:item.published_at.toISOString(),validThrough:data.closing,hiringOrganization:{'@type':'Organization',name:(await company()).title},jobLocation:{'@type':'Place',address:{'@type':'PostalAddress',addressLocality:data.locality,addressCountry:'IN'}}}}/>}
    {root==='projects'?<ProjectDetailLayout
      slug={slug}
      title={data.title}
      summary={data.summary}
      locality={data.locality}
      type={data.type}
      status={data.status}
      plot={data.plot}
      built={data.built}
      gallery={galleryNode}
      details={<><Blocks item={item}/>{data.link&&<p><a className="text-link" href={data.link}>Read the related source</a></p>}</>}
    />:<>
      <PageLead title={data.title} summary={data.summary} parent={{label:baseTitles[root],href:'/'+root}}/>
      <section className="section"><div className="wrap">
        {root==='careers'&&<p className="entry-meta">{[data.locality,data.type,data.closing&&'Applications close '+data.closing].filter(Boolean).join(' · ')}</p>}
        <Blocks item={item}/>{data.link&&<p><a className="text-link" href={data.link}>Read the related source</a></p>}
        {galleryNode}
        {root==='careers'&&<div className="panel form-panel"><h2>{openJob(item)?'Apply for this role':'Applications closed'}</h2><ApplicationForm job={slug} enabled={openJob(item)&&resumeReady()&&await intakeEnabled()}/></div>}
      </div></section>
    </>}
    {related.length>0&&<section className="section section-sky"><div className="wrap"><h2>Also explore</h2><EntryCards items={related} base={'/'+root}/></div></section>}
    <ConstructionPhotos story={directoryStories[root]}/>
    {root!=='careers'&&<Consultation href={root==='projects'?'/contact?project='+slug:'/contact'}/>}
  </>;
}

async function About() {
  const [c,item,storyVideos]=await Promise.all([company(),entry('page','about'),homeownerStoryVideos()]);
  const [portrait]=await publicImages(c.portrait?[c.portrait]:[]);
  const affiliationLogos=new Map<string,string>(founderAffiliations.map(([name,,logo])=>[name.toLowerCase(),logo]));
  const affiliations=c.memberships.length
    ?c.memberships.map(name=>[name,'',affiliationLogos.get(name.trim().toLowerCase())] as const)
    :founderAffiliations;
  return <>
    <PageLead className="about-page-lead" title={item?.published.title||'About FM Builders'} summary={item?.published.summary||'A civil engineering and construction firm based in Kumbakonam, serving clients across the Delta District.'}/>
    <section className="section founder-section">
      <div className="wrap founder-grid">
        {portrait?<Asset image={portrait} className="founder-photo" sizes="(max-width: 740px) 88vw, 34vw" showCaption/>:
          <figure className="founder-photo founder-photo-circle">
            <Image src="/images/founder-portrait.webp" sizes="(max-width: 740px) 88vw, 34vw"
              alt={c.founder} width={1200} height={1200}/>
          </figure>}
        <div className="founder-copy">
          <p className="eyebrow">Founder</p>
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
        <div className="about-overview-row">
          <div className="about-overview"><h2>Planning, engineering and construction</h2>
            <p>FM Builders coordinates architectural planning, elevation design, estimates, building approval support and structural design. Clients can choose a total contract, a labour contract or civil engineering consultancy according to what the project needs.</p>
            <p>{c.experience||'The company brochure cites 10 years of experience. It describes a focus on reliable work, clear communication and construction tailored to each client’s site, scope and budget.'}</p>
            <Blocks item={item}/>
          </div>
          <div className="about-overview-photo">
            <Image src="/images/about-engineering-site.webp" alt="Two engineers reviewing a blueprint on a construction site"
              fill sizes="(min-width: 1400px) 480px, 33vw"/>
          </div>
        </div>
        <div className="split about-values"><div><h2>Our mission</h2><p>{c.mission}</p></div><div><h2>Our vision</h2><p>{c.vision}</p></div></div>
      </div>
    </section>
    <HomeownerStories videos={storyVideos} eyebrow={c.storiesEyebrow} heading={c.storiesHeading}/>
    <section className="section section-sky"><div className="wrap">
      <h2>What guides our work</h2><ReasonCards/>
    </div></section>
    <section className="section affiliations-section" aria-labelledby="affiliations-title"><div className="wrap split affiliations">
      <h2 id="affiliations-title">Professional and community affiliations</h2>
      <Image className="affiliation-photo" src="/images/fm-builders-professional-gathering.webp"
        alt="Group photo at a professional gathering" width={1440} height={1005}
        sizes="(max-width: 610px) 92vw, (max-width: 1400px) 44vw, 605px"/>
      <ul>{affiliations.map(([name,role,logo])=><li key={name}>
        <div><strong>{name}</strong>{role&&<span>{role}</span>}</div>
        {logo&&<Image className="affiliation-logo" src={'/images/affiliations/'+logo+'.webp'} alt="" width={78} height={36} unoptimized/>}
      </li>)}</ul>
    </div></section>
    <section className="section section-sky about-office-section" aria-labelledby="about-office-title"><div className="wrap">
      <p className="eyebrow">Our office</p>
      <h2 id="about-office-title">Inside our Kumbakonam studio &amp; office</h2>
      <div className="about-office-grid">
        <figure className="about-office-photo">
          <Image src="/images/office-interior-1.webp" alt="FM Builders Kumbakonam office reception and client lounge"
            width={1448} height={1086} sizes="(max-width: 720px) 46vw, 45vw"/>
        </figure>
        <figure className="about-office-photo">
          <Image src="/images/office-interior-2.webp" alt="FM Builders Kumbakonam office reception desk and awards showcase"
            width={1280} height={960} sizes="(max-width: 720px) 46vw, 45vw"/>
        </figure>
      </div>
    </div></section>
    <Consultation/>
  </>;
}

async function ServicePage({slug}:{slug?:string}) {
  const [c,managed,pageEntry]=await Promise.all([company(),entries('service',{size:60}),entry('page','services')]);
  const serviceCoverIds=managed.flatMap(m=>m.published.images.slice(0,1));
  const serviceCoverAssets=await publicImages(serviceCoverIds);
  const serviceCoverSet=new Set(serviceCoverAssets.map(a=>a.id));
  const baseVisible=services.map(s=>{
    const item=managed.find(row=>row.slug===s.slug)?.published;
    const cover=item?.images[0]&&serviceCoverSet.has(item.images[0])?mediaSrc(item.images[0],768):undefined;
    return item?{...s,title:item.title,summary:item.summary||s.summary,group:(item.type as typeof s.group)||s.group,coverSrc:cover}:s;
  });
  const baseSlugs=new Set<string>(services.map(s=>s.slug));
  const customVisible=managed.filter(row=>!baseSlugs.has(row.slug)).map(row=>{
    const cover=row.published.images[0]&&serviceCoverSet.has(row.published.images[0])?mediaSrc(row.published.images[0],768):undefined;
    return {
      slug:row.slug,
      title:row.published.title,
      summary:row.published.summary,
      group:row.published.type||'Construction',
      icon:'Building2' as const,
      deliverables:row.published.blocks.map(b=>b.heading).filter(Boolean),
      inputs:'Site location, built-up area, and scope requirements.',
      process:'Consultation, technical planning, and supervised execution.',
      question:'How do we get started?',
      answer:row.published.blocks[0]?.body||'Contact FM Builders to discuss scope, schedule, and site requirements.',
      coverSrc:cover,
    };
  });
  const pageBlocks=pageEntry?.published.blocks??[];
  const deletedCategories=new Set(pageBlocks.filter(b=>b.heading.startsWith('delcat::')).map(b=>b.heading.slice('delcat::'.length)));
  const deletedServices=new Set(pageBlocks.filter(b=>b.heading.startsWith('delsvc::')).map(b=>b.heading.slice('delsvc::'.length)));
  const visible=[...baseVisible,...customVisible].filter(s=>!deletedServices.has(s.slug)&&!deletedCategories.has(s.group));
  if(!slug){
    const categoryOverrides=Object.fromEntries(
      pageBlocks
        .filter(b=>b.heading.startsWith('cat::'))
        .map(b=>{
          const [,key,title,eyebrow]=b.heading.split('::');
          return [key,{title:title||key,eyebrow:eyebrow||'',intro:b.body}];
        }),
    );
    return <><PageLead className="services-page-lead" title={pageEntry?.published.title||baseTitles.services} summary={pageEntry?.published.summary||'Planning, engineering, construction and consulting for your project.'}/>
      <ServicesShowcase items={visible} categoryOverrides={categoryOverrides}/>
      <ConstructionPhotos story="construction"/>
      <Consultation/></>;
  }
  const service=visible.find(s=>s.slug===slug);
  if(!service)notFound();
  const extra=managed.find(row=>row.slug===slug);
  const images=await publicImages(extra?.published.images??[]);
  const faqs=(await entries('faq',{size:60})).filter(row=>row.published.contexts.includes(slug)||row.published.contexts.includes('services'));
  return <><Structured data={{'@type':'Service',name:service.title,description:service.summary,provider:{'@type':'Organization',name:c.title},areaServed:c.region,url:absolute('/services/'+slug)}}/>
    <ServiceDetailShowcase service={service} commercial={c.commercial}>
      {slug==='total-contract'&&<><h3>Support after handover</h3><p>{aftercare}</p></>}
      <Blocks item={extra}/>
    </ServiceDetailShowcase>
    {images.length>0&&<section className="section section-sky"><div className="wrap">{extra?.published.compareImages&&images.length>=2&&<ImageComparison first={images[0]} second={images[1]}/>}<Gallery images={images}/></div></section>}
    <ConstructionPhotos story={serviceStory(slug)}/>
    <section className="section section-sky"><div className="wrap split"><h2>Common questions</h2><Faq items={[[service.question,service.answer],...faqs.map(row=>[row.published.title,row.published.summary] as const)]}/></div></section>
    <section className="section"><div className="wrap"><h2>Related services</h2><ServiceCards items={visible.filter(s=>s.slug!==slug&&s.group===service.group).slice(0,3)}/></div></section>
  </>;
}

async function Contact({query}:{query:Query}) {
  const [c,item]=await Promise.all([company(),entry('page','contact')]);
  const service=services.find(s=>s.slug===read(query,'service'));
  const project=read(query,'project')?await entry('project',read(query,'project')):null;
  const directPhone=c.phone||'+91 95663 05001';
  const directEmail=c.email||'fmbuilderskumbakonam@gmail.com';
  return <><PageLead className="contact-page-lead" title={item?.published.title||baseTitles.contact} summary={item?.published.summary||'Tell us what you’re planning and where the work will take place.'}/>
    <section className="section" style={{paddingBlock:'28px 44px'}}><div className="wrap contact-grid"><div className="contact-side-stack"><aside className="panel contact-info-card"><div className="contact-office-top"><span className="contact-office-tag">Our Office</span><span className="contact-office-pin" aria-hidden="true"><MapPin size={17}/></span></div><h2>A.R.R. Road Office</h2><p className="contact-office-address">{c.address||'No. 76, A.R.R. Road (Opposite A.R.R. Wedding Hall / Mahal), Kumbakonam, Tamil Nadu'}</p><div className="contact-office-actions"><a href={c.map||'https://maps.app.goo.gl/6HMiHcu6WgWr7amp9'} target="_blank" rel="noopener noreferrer" className="contact-location-btn"><MapPin size={15} aria-hidden="true"/><span>Open location</span><ExternalLink size={14} aria-hidden="true"/></a></div><div className="contact-office-hours"><p><strong>Office working hours:</strong> Monday – Saturday, 10:00 AM – 8:30 PM</p><p><strong>Consulting time:</strong> 6:30 PM – 8:30 PM</p><p><strong>Site working hours:</strong> Monday – Saturday, 9:30 AM – 6:00 PM (Friday 12:30 PM – 3:00 PM Jumma hours)</p></div><Blocks item={item}/></aside><aside className="panel contact-direct-card"><h3>Direct contact</h3><ul className="contact-direct-list"><li><a href={'tel:'+directPhone.replace(/\s+/g,'')} className="contact-call-btn"><Phone size={15} aria-hidden="true"/><span>Call {directPhone}</span></a></li><li><a href={'mailto:'+directEmail}><Mail size={15} aria-hidden="true"/><span>{directEmail}</span></a></li></ul></aside></div>
    <div className="panel"><h2>{c.quoteLabel}</h2>{project&&<p>Discuss a project like {project.published.title}.</p>}
    <ContactWhatsappWizard initialEnquiry={service?.title} projectTitle={project?.published.title} enquiryOptions={c.consultationTypes.length?c.consultationTypes:undefined} districts={c.calculatorDistricts.length?c.calculatorDistricts:undefined} whatsappNumber={c.whatsapp||c.phone||undefined}/></div></div></section></>;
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
    const [c,pageEntry,rate,enabled,calcFaqs]=await Promise.all([
      company(),entry('page','estimation'),activeRate('residential'),intakeEnabled(),entries('faq',{size:20}),
    ]);
    const config=rate?.config??(await hasEffectivePublishedRate('residential')?undefined:residentialPlanningRates);
    const customFaqs=calcFaqs.filter(f=>f.published.contexts.includes('cost-calculator')).map(f=>[f.published.title,f.published.summary] as const);
    const displayFaqs=customFaqs.length?customFaqs:[['What is built-up area?','For budgeting, enter the proposed built-up area of each floor. Agree the exact measurement method and billable scope before signing a contract.'],faq[1]] as const;
    return <><PageLead className="calculator-page-lead" title={pageEntry?.published.title||'House construction cost calculator'} summary={pageEntry?.published.summary||'Plan your build floor by floor. Compare FM Builders packages and build an itemised estimate.'}/>
      <section className="section estimate-section"><div className="wrap">
        <CalculatorWizard key={rate?.id??'area-planner'} config={config} version={rate?.id} effective={rate?.effective_at.toISOString()} preset={read(query,'tier')} enabled={enabled} districts={c.calculatorDistricts.length?c.calculatorDistricts:undefined}/>
      </div></section>
      <section className="section section-sky"><div className="wrap split"><h2>Planning your budget</h2><Faq items={[...displayFaqs]}/></div></section><ConstructionPhotos story="calculator" compact/></>;
  }
  if(legalPaths.includes(root as typeof legalPaths[number]))return <Legal slug={root as typeof legalPaths[number]}/>;
  if(root==='joint-venture'||root==='referral'){
    const [c,item,enabled]=await Promise.all([company(),entry('page',root),intakeEnabled()]);
    if(!(root==='joint-venture'?c.jv:c.referral)||!item)notFound();
    return <><PageLead title={item.published.title} summary={item.published.summary}/><section className="section"><div className="wrap split"><Blocks item={item}/><LeadForm enabled={enabled} type={root==='joint-venture'?'JV':'REFERRAL'} source={root}/></div></section><ConstructionPhotos story="construction"/></>;
  }
  notFound();
}
