import type {Metadata} from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {WhatsAppEstimate} from '@/components/whatsapp-estimate';
import './quick-estimate.css';
import aboutStyles from './home-about.module.css';
import {HomeStats} from '@/components/home-stats';
import { company, entries, entry } from '@/lib/content';
import { services, process,  faq } from '@/lib/brochure';
import {publicImages} from "@/lib/media";
import {Structured,absolute} from '@/components/structured';
import {brochureLogo,mediaSrc} from '@/lib/paths';
import { HomeHeroPhoto, desktopHero } from '@/components/home-hero-photo';
import { HeroCalculateButton } from '@/components/hero-calculate-button';
import {ConstructionPhotos} from '@/components/construction-photos';
import {HomeSocial} from '@/components/home-social';
import {HomeVendors} from '@/components/home-vendors';
import {HomeHandover} from '@/components/home-handover';
import {HomeProjects} from '@/components/home-projects';
import {HomeBranches} from '@/components/home-branches';
import {HomeownerStories} from '@/components/homeowner-stories';
import {homeownerStoryVideos} from '@/lib/homeowner-videos';
import { Blocks, Faq, ReasonCards, ServiceCards } from '@/components/common';

function formatHeroTitle(title: string) {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) return <em className="hero-gold">{words.join(' ')}</em>;
  return (
    <>
      {words.slice(0, -2).join(' ')} <em className="hero-gold">{words.slice(-2).join(' ')}</em>
    </>
  );
}

const processPhotos = [
  [
    { number:'1', title:'Consultation', image:'consultation', alt:'Two people reviewing floor plans across a desk' },
    { number:'2', title:'Site requirements', image:'survey', alt:'A surveyor taking measurements with a total station' },
    { number:'3–4', title:'Planning and estimating', image:'planning', alt:'Hands reviewing architectural drawings and working with a calculator' },
  ],
  [
    { number:'5', title:'Construction', image:'construction', alt:'The concrete structure of a building under construction' },
    { number:'6', title:'Quality and finishing', image:'quality', alt:'An engineer checking a wall with a spirit level' },
    { number:'7', title:'Handover', image:'handover', alt:'A set of keys being passed to a new homeowner' },
  ],
] as const;

export async function generateMetadata():Promise<Metadata>{
  const [c,home]=await Promise.all([company(),entry('page','home')]);
  const title=home?.published.seoTitle||c.title+' | Construction & Civil Engineering in '+c.locality;
  const description=home?.published.seoDescription||'FM Builders — Trusted civil engineering, architectural planning, and residential & commercial construction in Kumbakonam and the '+c.region+'.';
  return {
    title:{absolute:title},
    description,
    keywords:['FM Builders','fmbuilders','Kumbakonam construction','construction in Kumbakonam','building contractors in Kumbakonam','civil engineers Kumbakonam','house construction Kumbakonam'],
    alternates:{canonical:absolute('/')},
    openGraph:{
      title,
      description,
      siteName:'FM Builders',
      locale:'en_IN',
      type:'website',
      url:absolute('/'),
      images:[absolute(home?.published.images[0]?mediaSrc(home.published.images[0],1200):desktopHero)],
    },
  };
}
export default async function Home() {
  const [c,home,projects,testimonials,faqs,managed,storyVideos]=await Promise.all([
    company(),entry('page','home'),entries('project',{size:6}),entries('testimonial',{size:3}),entries('faq',{size:24}),entries('service',{size:40}),homeownerStoryVideos(),
  ]);
  const [heroImage]=await publicImages(home?.published.images.slice(0,1)??[]);
  const cards=services.slice(0,8).map(service=>{const edit=managed.find(item=>item.slug===service.slug)?.published;return edit?{...service,title:edit.title,summary:edit.summary||service.summary}:service;});
  const questions=faqs.filter(f=>!f.published.contexts.length||f.published.contexts.includes('home')).map(f=>[f.published.title,f.published.summary] as const);
  return <>
    <Structured data={{'@type':'WebSite',name:c.title||'FM Builders',alternateName:['fmbuilders','FM Builders Kumbakonam'],url:absolute('/')}}/>
    <Structured data={{
      '@type':'GeneralContractor',
      name:c.title||'FM Builders',
      url:absolute('/'),
      description:c.tagline||'Civil engineering, building design and construction across Kumbakonam and the Delta District.',
      telephone:c.phone||'+91 95663 05001',
      email:c.email||'fmbuilderskumbakonam@gmail.com',
      address:{
        '@type':'PostalAddress',
        streetAddress:c.address||'No. 76, A.R.R. Road (Opposite A.R.R. Wedding Hall / Mahal)',
        addressLocality:c.locality||'Kumbakonam',
        addressRegion:'Tamil Nadu',
        addressCountry:'IN',
      },
      areaServed:['Kumbakonam','Thanjavur','Mayiladuthurai','Tiruvarur','Delta District','Tamil Nadu'],
      openingHoursSpecification:[{
        '@type':'OpeningHoursSpecification',
        dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
        opens:'10:00',
        closes:'20:30',
      }],
      ...(c.instagram?{sameAs:[c.instagram]}:{}),
      logo:absolute('/icon-192.png'),
      image:absolute(c.logo?mediaSrc(c.logo):brochureLogo),
    }}/>
    <section className="hero">
      <HomeHeroPhoto image={heroImage}/>
      <div className="wrap hero-grid">
        <div className="hero-text">
        <h1>{home?.published.title?.trim() ? formatHeroTitle(home.published.title) : <>Where visionary architecture meets <em className="hero-gold">unyielding craftsmanship.</em></>}</h1>
        <p className="hero-intro">{home?.published.summary||'Plan, design and build with a civil engineering team based in '+c.locality+', serving house owners across the '+c.region+'.'}</p>
        <div className="actions"><HeroCalculateButton/><Link className="button button-outline" href="/contact">{c.quoteLabel}</Link></div>
        </div>
      </div>
    </section>
    <HomeStats
      projectsCount={c.projectsCount}
      completedArea={c.completedArea}
      maintenanceText={c.maintenanceText}
    />
    <section className="section quick-estimate" aria-labelledby="quick-estimate-title">
      <div className="wrap quick-estimate-layout">
        <figure className="quick-estimate-photo">
          <Image src="/images/free-estimate-house.webp" alt="Illustration of a contemporary Tamil Nadu home with a shaded balcony and landscaped entrance" fill sizes="(max-width: 900px) 94vw, 44vw"/>
          <figcaption>Architectural illustration</figcaption>
        </figure>
        <div className="quick-estimate-card">
          <h2 id="quick-estimate-title">Get a free estimate</h2>
          <p>Share your project details for a no-obligation estimate.</p>
          <WhatsAppEstimate recipient={c.whatsapp||c.phone||'+919566305001'} company={c.title}/>
        </div>
      </div>
    </section>
    <HomeownerStories videos={storyVideos} eyebrow={c.storiesEyebrow} heading={c.storiesHeading}/>
    <section className={`section ${aboutStyles.section}`} aria-labelledby="home-about-title">
      <div className="wrap">
        <p className="eyebrow">About us</p>
        <h2 id="home-about-title">Building homes with <em>a clear plan.</em></h2>
        <div className={aboutStyles.grid}>
          <div className={aboutStyles.copy}>
            <p>We’re a civil engineering and construction firm based in <strong>Kumbakonam</strong>, working with house owners across the Delta District. We help you make the decisions that shape your home, from the layout and first estimate to the work on site.</p>
            <p>Our team handles planning, structural design, approval support and construction. We agree on the scope with you, keep you informed as work progresses, and review the finished details together at handover.</p>
            <p>With <strong>220+ projects</strong> and <strong>180,000 sq. ft. completed</strong>, we carry that approach through to aftercare. Our brochure outlines six months of maintenance after completion, with the scope confirmed for your project.</p>
          </div>
          <figure className={aboutStyles.photo}>
            <Image src="/images/fm-builders-home-handover.webp" alt="A group celebrating a home handover with a wrapped gift" width={1080} height={1242}
              sizes="(max-width: 520px) 92vw, (max-width: 760px) 490px, (max-width: 1160px) 42vw, 490px"/>
            <figcaption><span>Home handover</span>Celebrating with the homeowners</figcaption>
          </figure>
        </div>
      </div>
    </section>
    <HomeHandover/>
    <HomeProjects projects={projects.filter((p) => p.published.showOnHome !== false)}/>
    <section className="section"><div className="wrap"><div className="section-title"><div><p className="eyebrow">Our services</p><h2>Build with the right scope.</h2><p>Get help with a single stage or coordinate your entire build with one team.</p></div><Link className="text-link" href="/services">Explore all services</Link></div><ServiceCards items={cards}/></div></section>
    <ConstructionPhotos story="home"/>
    <section className="section section-sky" aria-labelledby="home-process-title"><div className="wrap story-grid">
      <div>
        <h2 id="home-process-title">Know what happens at every stage.</h2>
        <div className="home-process-photos">
          {processPhotos.map(row=><div className="home-process-photo-row" key={row[0].number}>
            {row.map(({number,title,image,alt})=><figure key={image}>
              <figcaption><span>{number}</span>{title}</figcaption>
              <div className="home-process-photo">
                <Image src={'/images/home-process/'+image+'.webp'} alt={alt} fill
                  sizes="(max-width: 880px) 46vw, (max-width: 1440px) 22vw, 305px"/>
              </div>
            </figure>)}
          </div>)}
        </div>
      </div>
      <ol className="timeline">{process.map(([title,text])=><li key={title}><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol>
    </div></section>
    <section className="section"><div className="wrap"><Blocks item={home}/><div className="section-title"><div><p className="eyebrow">Why FM Builders</p><h2>Engineering with your brief in mind.</h2></div><Link href="/about" className="text-link">Meet the team</Link></div>
      <ReasonCards showPhotos/>
    </div></section>
    <HomeSocial
      instagramFollowers={c.instagramFollowers}
      facebookFollowers={c.facebookFollowers}
      youtubeSubscribers={c.youtubeSubscribers}
    />
    <HomeVendors/>
    {testimonials.length>0&&<section className="section"><div className="wrap"><h2>What clients say</h2><div className="reason-grid">{testimonials.map(t=><figure key={t.id}><blockquote>{t.published.summary}</blockquote><figcaption>{t.published.title}</figcaption>{t.published.link&&<a href={t.published.link}>Watch testimonial</a>}</figure>)}</div></div></section>}
    <section className="section"><div className="wrap split"><div><p className="eyebrow">Common questions</p><h2>Before you get started.</h2></div><Faq items={questions.length?questions:faq}/></div></section>
    <HomeBranches/>
  </>;
}
