import Link from 'next/link';
import Image from 'next/image';
import { Mail, Phone, MessageCircle, DraftingCompass, PanelsTopLeft, Calculator, ClipboardCheck, Ruler, HardHat, Hammer, MessagesSquare, PaintRoller, Leaf, Building2, PackageCheck, CalendarDays, Layers3, ShieldCheck, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { company,entry, type Entry } from '@/lib/content';
import { Asset } from './asset';
export { Asset } from './asset';
import {publicImages,type PublicImage} from '@/lib/media';
import {reasons} from '@/lib/brochure';
import { Nav } from './nav';
import { brochureLogo,brochureSymbol } from '@/lib/paths';
import { sampleProjectPhotos } from '@/lib/sample-project-photos';

export function Brand({title,tagline,logo,fullLogo=false}:{title:string;tagline:string;logo?:PublicImage;fullLogo?:boolean}) {
  const taglineText=tagline&&<span className="brand-tagline">{tagline}</span>;
  if (!logo && fullLogo) {
    return <Link className="brand brand-lockup" href="/">
      <Image src={brochureLogo} alt={title} width={98} height={92} unoptimized/>
      {taglineText}
    </Link>;
  }
  return <Link className="brand" href="/">
    {logo?<Asset image={logo} alt="" className="brand-logo" sizes="54px"/>:
      <Image className="brand-symbol" src={brochureSymbol} alt="" width={60} height={48} unoptimized loading="eager"/>}
    <span className="brand-text"><span>{title}</span>{taglineText}</span>
  </Link>;
}
export const DEFAULT_TICKER_HIGHLIGHTS = [
  'Packages starting from ₹2,500 / sq.ft (Ground) & ₹2,200 / sq.ft (1st–3rd floors)',
  '220+ Projects Delivered across Kumbakonam & Delta District',
  '187,000+ Sq.ft Completed',
  'Six Months Maintenance-Free Support after Handover',
  'Premium Package at ₹3,000 / sq.ft with UltraTech, Tata Tiscon & Jaquar',
  'In-House Civil Engineering & QA/QC Supervision led by Er. S. A. Farith Ahamed',
];

export async function Header() {
  const c=await company();
  const [logo]=await publicImages(c.logo?[c.logo]:[]);
  const items=c.bannerItems.length?c.bannerItems:DEFAULT_TICKER_HIGHLIGHTS;
  return <header className="header">
    <div className="top-ticker" aria-label="FM Builders highlights">
      <div className="top-ticker-track">
        {[0,1].map(copy=><ul key={copy} className="top-ticker-list" aria-hidden={copy===1||undefined}>
          {items.map((item,idx)=><li key={`${item}-${idx}`}><span className="top-ticker-dot" aria-hidden="true">◆</span>{item}</li>)}
        </ul>)}
      </div>
    </div>
    <div className="wrap header-row"><Brand title={c.title} tagline={c.tagline} logo={logo}/><Nav commercial={c.commercial}/></div>
  </header>;
}
export async function Channels() {
  const c=await company();
  return <ul className="contact-links">
    {c.phone&&<li><a href={'tel:'+c.phone}><Phone size={16}/>{c.phone}</a></li>}
    {c.email&&<li><a href={'mailto:'+c.email}><Mail size={16}/>{c.email}</a></li>}
    {c.whatsapp&&<li><a href={'https://wa.me/'+c.whatsapp.slice(1)}><MessageCircle size={16}/>WhatsApp</a></li>}
    {c.instagram&&<li><a href={c.instagram} className="channel-instagram"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="ig-channel-grad" cx="30%" cy="107%" r="150%"><stop offset="0%" stopColor="#fdf497"/><stop offset="5%" stopColor="#fdf497"/><stop offset="45%" stopColor="#fd5949"/><stop offset="60%" stopColor="#d6249f"/><stop offset="90%" stopColor="#285AEB"/></radialGradient></defs><rect width="24" height="24" rx="5.5" fill="url(#ig-channel-grad)"/><rect x="4.2" y="4.2" width="15.6" height="15.6" rx="4.5" fill="none" stroke="#fff" strokeWidth="1.8"/><circle cx="12" cy="12" r="3.6" fill="none" stroke="#fff" strokeWidth="1.8"/><circle cx="16.8" cy="7.2" r="1.15" fill="#fff"/></svg>Instagram</a></li>}
    <li><a href={c.youtube||'https://youtube.com/shorts/AOspAzpjMHM?si=-bX1v9DEULIX17eY'} target="_blank" rel="noopener noreferrer" className="channel-youtube"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="#FF0000" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8z"/><path fill="#fff" d="M9.75 15.5v-7l6.25 3.5-6.25 3.5z"/></svg>YouTube</a></li>
    <li><a href={c.facebook||'https://www.facebook.com/share/1CMLQWkTcn/'} target="_blank" rel="noopener noreferrer" className="channel-facebook"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#fff" d="M16.5 12.6l.5-3.4h-3.2V7c0-.9.5-1.8 1.9-1.8h1.5V2.3S15.8 2 14.5 2c-2.7 0-4.5 1.7-4.5 4.7v2.5H7v3.4h3v9.2c.6.1 1.3.2 2 .2s1.4-.1 2-.2v-9.2h2.5z"/></svg>Facebook</a></li>
  </ul>;
}
export async function Footer() {
  const c=await company();
  const [[logo],jv,referral]=await Promise.all([publicImages(c.logo?[c.logo]:[]),c.jv?entry('page','joint-venture'):null,c.referral?entry('page','referral'):null]);
  return <footer className="footer"><div className="wrap footer-grid">
    <div><Brand title={c.title} tagline={c.tagline} logo={logo} fullLogo/><p>{c.address||c.locality}</p><Channels/></div>
    <div><h2>Explore</h2><Link href="/about">About FM Builders</Link><Link href="/projects">Projects</Link><Link href="/careers">Careers</Link></div>
    <div><h2>Plan your build</h2><Link href="/services">Construction services</Link><Link href="/pricing">Compare packages</Link><Link href="/cost-calculator">Cost calculator</Link><Link href="/service-areas">Service areas</Link></div>
    <div><h2>Get in touch</h2><Link href="/contact">{c.quoteLabel}</Link>{jv&&<Link href="/joint-venture">Joint venture</Link>}{referral&&<Link href="/referral">Referral</Link>}<Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/estimate-disclaimer">Estimate disclaimer</Link></div>
    <div className="footer-bottom">
      <span>© {new Date().getFullYear()} {c.title}</span>
      <span className="footer-credit">
        Design and developed by{' '}
        <a
          href="https://www.grozetsoftwaresolutions.com"
          target="_blank"
          rel="noopener noreferrer"
          className="footer-credit-btn"
        >
          grozetsoftwaresolutions
        </a>
      </span>
    </div>
  </div></footer>;
}
export function Breadcrumb({title,parent}:{title:string;parent?:{label:string;href:string}}) {
  return <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link>{parent&&<><span aria-hidden="true">/</span><Link href={parent.href}>{parent.label}</Link></>}<span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav>;
}
export function PageLead({title,summary,parent,children,className}:{title:string;summary?:string;parent?:{label:string;href:string};children?:ReactNode;className?:string}) {
  return <section className={className?'page-lead grid-paper '+className:'page-lead grid-paper'}><div className="wrap"><Breadcrumb title={title} parent={parent}/><h1>{title}</h1>{summary&&<p>{summary}</p>}{children}</div></section>;
}
export function Blocks({item}:{item?:Entry|null}) {
  if (!item?.published.blocks.length) return null;
  return <div className="rich-stack">{item.published.blocks.map((block,i)=><section key={i}>{block.heading&&<h2>{block.heading}</h2>}<p>{block.body}</p></section>)}</div>;
}
export async function Consultation({href='/contact'}:{href?:string}) {
  const c=await company();
  return <section className="section"><div className="wrap"><div className="consult-band">
    <div><span className="consult-icon" aria-hidden="true"><CalendarDays size={22}/></span><h2>Ready to discuss your project?</h2><p>Tell us where you’re building and what you have in mind.</p></div>
    <Link href={href} className="button button-white">{c.quoteLabel}</Link>
  </div></div></section>;
}
const icons:Record<string,typeof DraftingCompass>={
  'architectural-planning':DraftingCompass,'elevation-design':PanelsTopLeft,'estimation-budgeting':Calculator,
  'building-plan-approval':ClipboardCheck,'structural-design':Ruler,'total-contract':PackageCheck,
  'labour-contract':HardHat,'civil-engineering-consulting':MessagesSquare,'renovation-repairs':Hammer,
  'interior-exterior-finishing':PaintRoller,'sustainable-construction':Leaf,'commercial-construction':Building2,
};
export function ServiceCards({items}:{items:{slug:string;title:string;summary:string}[]}) {
  return <div className="service-grid">{items.map((service)=>{
    const Icon=icons[service.slug]??Building2;
    return <Link key={service.slug} className="service-card" href={'/services/'+service.slug}>
      <span className="card-icon" aria-hidden="true"><Icon size={23} strokeWidth={1.65}/></span>
      <span className="service-card-name">{service.title}</span>
      <span>{service.summary}</span>
    </Link>;
  })}</div>;
}
const reasonIcons=[Layers3,HardHat,DraftingCompass,ShieldCheck,ClipboardCheck,Users];
const reasonPhotos=['planning','engineering','design','quality','responsibilities','community'];
export function ReasonCards({showPhotos=false}:{showPhotos?:boolean}) {
  return <div className={'reason-grid reason-cards'+(showPhotos?' reason-photo-cards':'')}>{reasons.map(([title,description],index)=>{
    const Icon=reasonIcons[index];
    return <article key={title}>
      {showPhotos?<Image className="reason-photo" src={'/images/why-fm-builders/'+reasonPhotos[index]+'.webp'} alt=""
        fill sizes="(max-width: 560px) 92vw, (max-width: 880px) 44vw, 410px" unoptimized/>:
        <span className="card-icon" aria-hidden="true"><Icon size={21} strokeWidth={1.7}/></span>}
      <h3>{title}</h3>
      {!showPhotos&&<p>{description}</p>}
    </article>;
  })}</div>;
}
export function Faq({items}:{items:readonly (readonly [string,string])[]}) {
  return <div className="faq">{items.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>;
}
export async function EntryCards({items,base}:{items:Entry[];base:string}) {
  const images=new Map((await publicImages(items.flatMap(i=>i.published.images.slice(0,1)))).map(p=>[p.id,p]));
  return <div className="entry-grid">{items.map(item=>{
    const asset=images.get(item.published.images[0]);
    const fallback=base==='/projects'?sampleProjectPhotos[item.slug]:undefined;
    return <article className="entry-card" key={item.id}>
    {asset?<Asset image={asset}/>:fallback&&<figure className="asset"><Image src={fallback.src} alt={fallback.alt} width={960} height={600} sizes="(max-width: 720px) 92vw, 31vw"/></figure>}
    <div className="entry-copy">
      {(item.published.locality||item.published.type||item.published.category)&&<p className="entry-meta">{[item.published.locality,item.published.type,item.published.category.replaceAll('-',' ')].filter(Boolean).join(' · ')}</p>}
      <h2><Link href={base+'/'+item.slug}>{item.published.title}</Link></h2><p>{item.published.summary}</p>
      {base==='/projects'&&<p className="entry-meta">{item.published.status.toLowerCase()}</p>}
    </div>
  </article>;})}</div>;
}
export function Empty({children}:{children:ReactNode}) {
  return <div className="empty">{children}</div>;
}
