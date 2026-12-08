import type {Metadata} from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {WhatsAppEstimate} from '@/components/whatsapp-estimate';
import './quick-estimate.css';
import aboutStyles from './home-about.module.css';
import approachStyles from './home-building-approach.module.css';
import { Calculator } from 'lucide-react';
import {HomeStats} from '@/components/home-stats';
import { company, entries, entry, intakeEnabled } from '@/lib/content';
import { services, process,  faq } from '@/lib/brochure';
import {LeadForm} from "@/components/forms";
import {publicImages} from "@/lib/media";
import {Structured,absolute} from '@/components/structured';
import {brochureLogo,mediaSrc} from '@/lib/paths';
import {HomeHeroPhoto,desktopHero} from '@/components/home-hero-photo';
import {ConstructionPhotos} from '@/components/construction-photos';
import {HomeSocial} from '@/components/home-social';
import {HomeVendors} from '@/components/home-vendors';
import {HomeHandover} from '@/components/home-handover';
import {HomeProjects} from '@/components/home-projects';
import {HomeownerStories,type StoryVideo} from '@/components/homeowner-stories';
import {youtubeStoryEmbed} from '@/lib/homeowner-videos';
import {safeLink} from '@/lib/content-schema';
import { Blocks, Consultation, Faq, ReasonCards, ServiceCards } from '@/components/common';

const sampleStories:StoryVideo[] = [
  { id:'site-preparation',title:'Site preparation',poster:'/images/construction/site-structure.webp' },
  { id:'brickwork',title:'Brickwork in progress',poster:'/images/construction/brickwork.webp' },
  { id:'finish-review',title:'Reviewing the finishes',poster:'/images/construction/inspection.webp' },
  { id:'home-tour',title:'A finished home',poster:'/images/free-estimate-house.webp' },
].map(story=>({...story,caption:'Sample clip',sample:'/videos/homeowner-sample-'+story.id+'.webm'}));

export async function generateMetadata():Promise<Metadata>{
  const [c,home]=await Promise.all([company(),entry('page','home')]);
  const title=home?.published.seoTitle||c.title+' | Construction in '+c.locality;
  const description=home?.published.seoDescription||'Building design, civil engineering and construction across the '+c.region+'.';
  return {title:{absolute:title},description,alternates:{canonical:absolute('/')},openGraph:{title,description,images:[absolute(home?.published.images[0]?mediaSrc(home.published.images[0],1200):desktopHero)]}};
}
export default async function Home() {
  const [c,home,projects,testimonials,faqs,enabled,managed,videoTestimonials]=await Promise.all([
    company(),entry('page','home'),entries('project',{size:6}),entries('testimonial',{size:3}),entries('faq',{size:24}),intakeEnabled(),entries('service',{size:40}),entries('testimonial',{size:40,withLink:true}),
  ]);
  const publishedVideos=videoTestimonials.filter(({published})=>published.link&&safeLink(published.link));
  const coverImages=await publicImages(publishedVideos.flatMap(({published})=>published.images.slice(0,1)));
  const covers=new Set(coverImages.map(image=>image.id));
  const storyVideos:StoryVideo[]=publishedVideos.map(({id,published},index)=>{
    const cover=published.images[0];
    return {
      id,
      title:published.title,
      caption:published.locality,
      poster:cover&&covers.has(cover)?mediaSrc(cover,768):sampleStories[index%sampleStories.length].poster,
      href:published.link,
      embed:youtubeStoryEmbed(published.link),
    };
  });
  const [heroImage]=await publicImages(home?.published.images.slice(0,1)??[]);
  const cards=services.slice(0,8).map(service=>{const edit=managed.find(item=>item.slug===service.slug)?.published;return edit?{...service,title:edit.title,summary:edit.summary||service.summary}:service;});
  const questions=faqs.filter(f=>!f.published.contexts.length||f.published.contexts.includes('home')).map(f=>[f.published.title,f.published.summary] as const);
  return <>
    <Structured data={{'@type':c.address&&c.phone?'LocalBusiness':'Organization',name:c.title,url:absolute('/'),description:c.tagline,areaServed:c.region,...(c.instagram?{sameAs:[c.instagram]}:{}),...(c.address&&c.phone?{address:c.address,telephone:c.phone}:{}),logo:absolute(c.logo?mediaSrc(c.logo):brochureLogo)}}/>
    <section className="hero">
      <HomeHeroPhoto image={heroImage}/>
      <div className="wrap hero-grid">
        <div className="hero-text">
        <h1>{home?.published.title||<>From the first plan to the <em>final handover.</em></>}</h1>
        <p className="hero-intro">{home?.published.summary||'Plan, design and build with a civil engineering team based in '+c.locality+', serving homeowners across the '+c.region+'.'}</p>
        <div className="actions"><Link className="button" href="/cost-calculator"><Calculator size={18}/> Calculate construction cost</Link><Link className="button button-outline" href="/contact">{c.quoteLabel}</Link></div>
        </div>
      </div>
    </section>
    <HomeStats/>
    <section className="section quick-estimate" aria-labelledby="quick-estimate-title">
      <div className="wrap quick-estimate-layout">
        <figure className="quick-estimate-photo">
          <Image src="/images/free-estimate-house.webp" alt="Illustration of a contemporary Tamil Nadu home with a shaded balcony and landscaped entrance" fill sizes="(max-width: 800px) 94vw, 44vw"/>
          <figcaption>Architectural illustration</figcaption>
        </figure>
        <div className="quick-estimate-card">
          <h2 id="quick-estimate-title">Get a free estimate</h2>
          <p>Share your project details for a no-obligation estimate.</p>
          <WhatsAppEstimate recipient={c.whatsapp} company={c.title}/>
        </div>
      </div>
    </section>
    <HomeownerStories videos={storyVideos.length?storyVideos:sampleStories}/>
    <section className={`section ${aboutStyles.section}`} aria-labelledby="home-about-title">
      <div className="wrap">
        <p className="eyebrow">About us</p>
        <h2 id="home-about-title">Building homes with <em>a clear plan.</em></h2>
        <div className={aboutStyles.grid}>
          <div className={aboutStyles.copy}>
            <p>We’re a civil engineering and construction firm based in <strong>Kumbakonam</strong>, working with homeowners across the Delta District. We help you make the decisions that shape your home, from the layout and first estimate to the work on site.</p>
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
    <HomeProjects projects={projects}/>
    <section className="section"><div className="wrap"><div className="section-title"><div><p className="eyebrow">Our services</p><h2>Build with the right scope.</h2><p>Get help with a single stage or coordinate your entire build with one team.</p></div><Link className="text-link" href="/services">Explore all services</Link></div><ServiceCards items={cards}/></div></section>
    <ConstructionPhotos story="home"/>
    <section className="section section-sky" aria-labelledby="home-process-title"><div className="wrap story-grid">
      <div>
        <h2 id="home-process-title">Know what happens at every stage.</h2>
        <Image className="home-process-image" src="/images/home-construction-process.webp" alt="" width={1440} height={960}
          sizes="(max-width: 880px) 92vw, (max-width: 1440px) 44vw, 610px"/>
      </div>
      <ol className="timeline">{process.map(([title,text])=><li key={title}><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol>
    </div></section>
    <section className="section"><div className="wrap"><Blocks item={home}/><div className="section-title"><div><p className="eyebrow">Why FM Builders</p><h2>Engineering with your brief in mind.</h2></div><Link href="/about" className="text-link">Meet the team</Link></div>
      <ReasonCards showPhotos/>
      <p className="reason-photo-note">Illustrative imagery. <a href="https://commons.wikimedia.org/wiki/File:Employee_Volunteer_CSR_PotholeRaja.jpg">Community photo by Bprathap79</a>, cropped, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>
    </div></section>
    <section className="section section-sky" aria-labelledby="home-building-approach-title">
      <div className={`wrap split ${approachStyles.layout}`}>
        <Image className={approachStyles.photo} src="/images/fm-builders-professional-gathering.webp"
          alt="Group photo at a professional gathering" width={1440} height={1005}
          sizes="(max-width: 610px) 92vw, (max-width: 1440px) 44vw, 685px"/>
        <div>
          <h2 id="home-building-approach-title">How we work with you.</h2>
          <p>At FM Builders, good construction starts with people working together. Our civil engineering team listens to how you want to live in your home, agrees on the scope with you, and keeps you informed as the work progresses. We review key details on site and walk through the finished home with you at handover.</p>
        </div>
      </div>
    </section>
    <HomeSocial/>
    <HomeVendors/>
    {testimonials.length>0&&<section className="section"><div className="wrap"><h2>What clients say</h2><div className="reason-grid">{testimonials.map(t=><figure key={t.id}><blockquote>{t.published.summary}</blockquote><figcaption>{t.published.title}</figcaption>{t.published.link&&<a href={t.published.link}>Watch testimonial</a>}</figure>)}</div></div></section>}
    <section className="section"><div className="wrap split"><div><p className="eyebrow">Common questions</p><h2>Before you get started.</h2></div><Faq items={questions.length?questions:faq}/></div></section>
    {enabled?<section className="section section-sky"><div className="wrap contact-grid"><div><h2>Request a project estimate.</h2><p>Share a few details about your site. You can add a fuller brief on the contact page.</p><Link className="text-link" href="/contact">View contact options</Link></div><div className="panel"><LeadForm source="home" enabled={enabled} compact/></div></div></section>:<Consultation/>}
  </>;
}
