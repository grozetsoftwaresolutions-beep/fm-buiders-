import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, CameraOff, MapPin } from 'lucide-react';
import type { Entry } from '@/lib/content';
import { publicImages } from '@/lib/media';
import { mediaSrc } from '@/lib/paths';
import { sampleProjectPhotos } from '@/lib/sample-project-photos';
import { HomeProjectsGrid } from './home-projects-grid';
import styles from './home-projects.module.css';

const examples = [
  { title:'Contemporary family home', image:'/images/home-panorama-hero-1280.webp', href:'/services/total-contract', action:'Explore total contracts' },
  { title:'Shaded veranda and courtyard', image:'/images/construction/courtyard.webp', href:'/services/architectural-planning', action:'Explore architectural planning' },
  { title:'Modern two-storey elevation', image:'/images/free-estimate-house.webp', href:'/services/elevation-design', action:'Explore elevation design' },
];

const projectStatuses = { COMPLETED:'Completed', ONGOING:'In progress', PLANNED:'Planned' };
const coverSizes = '(max-width: 560px) 92vw, (max-width: 880px) 44vw, (max-width: 1440px) 30vw, 420px';

export async function HomeProjects({projects}:{projects:Entry[]}) {
  const images = await publicImages(projects.flatMap(({published})=>published.images.slice(0,1)));
  const covers = new Map(images.map(image=>[image.id,image]));

  return <section className={`section ${styles.section}`} aria-labelledby="home-projects-title">
    <div className="wrap">
      <header className={styles.header}>
        <div>
          <h2 id="home-projects-title">Our construction <em>projects</em></h2>
          <p>{projects.length?'Explore FM Builders’ work across the Delta District.':'Explore design illustrations for homes in the Delta District.'}</p>
        </div>
        <div className={styles.total}><strong>220+</strong><span>Projects</span></div>
      </header>

      <HomeProjectsGrid count={projects.length || examples.length}>
        {projects.length?projects.map(({id,slug,published})=>{
          const cover = covers.get(published.images[0]);
          const fallback = sampleProjectPhotos[slug];
          return <article key={id} className={styles.card}>
            <div className={styles.cover}>
              {cover?<Image src={mediaSrc(cover.id,768)} alt={cover.alt} fill sizes={coverSizes} unoptimized/>:
                fallback?<Image src={fallback.src} alt={fallback.alt} fill sizes={coverSizes}/>:
                <div className={styles.noPhoto}><CameraOff size={23} aria-hidden="true"/> Photo unavailable</div>}
              <span className={styles.status}>{projectStatuses[published.status]}</span>
            </div>
            <div className={styles.body}>
              <h3>{published.title}</h3>
              {published.locality&&<p className={styles.location}><MapPin size={15} aria-hidden="true"/>{published.locality}</p>}
              {(published.built||published.plot)&&<dl className={styles.areas}>
                {published.built&&<div><dt>Built-up</dt><dd>{published.built}</dd></div>}
                {published.plot&&<div><dt>Plot</dt><dd>{published.plot}</dd></div>}
              </dl>}
              <Link className={styles.link} href={'/projects/'+slug} aria-label={'View project: '+published.title}>View project <ArrowUpRight size={17} aria-hidden="true"/></Link>
            </div>
          </article>;
        }):examples.map(({title,image,href,action})=><article key={title} className={styles.card}>
          <div className={styles.cover}>
            <Image src={image} alt="" fill sizes={coverSizes}/>
            <span className={styles.status}>Design illustration</span>
          </div>
          <div className={styles.body}>
            <h3>{title}</h3>
            <Link className={styles.link} href={href}>{action} <ArrowUpRight size={17} aria-hidden="true"/></Link>
          </div>
        </article>)}
      </HomeProjectsGrid>
      <Link className="text-link" href="/projects">View all projects <ArrowUpRight size={17} aria-hidden="true"/></Link>
    </div>
  </section>;
}
