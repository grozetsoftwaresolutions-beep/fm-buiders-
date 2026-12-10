'use client';

import Image from 'next/image';
import { ExternalLink, Facebook, Instagram, Play, X, Youtube } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import styles from './homeowner-stories.module.css';

export type StoryVideo = {
  id: string;
  title: string;
  poster: string;
  caption?: string;
  href?: string;
  source?: string;
  embed?: string;
  platform?: 'YouTube' | 'Instagram' | 'Facebook';
};

const platforms = {YouTube:Youtube, Instagram, Facebook};

export function HomeownerStories({videos}:{videos:StoryVideo[]}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active,setActive] = useState<StoryVideo|null>(null);
  const playerTitle = useId();

  return <section className={`section ${styles.section}`} aria-labelledby="homeowner-stories-title">
    <div className="wrap">
      <p className="eyebrow">200+ house owners</p>
      <h2 id="homeowner-stories-title" className={styles.heading}><em>House owner stories</em> &amp; construction insights</h2>
      <ul className={styles.reel} role="list">
        {videos.map(video=>{
          const PlatformIcon = video.platform ? platforms[video.platform] : ExternalLink;
          const card = <>
            <Image src={video.poster} alt="" fill sizes="(max-width: 360px) 88vw, 280px" unoptimized/>
            <span className={styles.play}><Play size={20} fill="currentColor" aria-hidden="true"/></span>
            {!video.platform&&<span className={styles.caption}><strong>{video.title}</strong>{video.caption&&<small>{video.caption}</small>}</span>}
          </>;
          return <li key={video.id}>
            {video.source||video.embed
              ?<button type="button" className={styles.card} aria-label={'Play '+video.title} onClick={()=>{setActive(video);dialog.current?.showModal();}}>
                {card}
              </button>
              :<a className={styles.card} href={video.href}>{card}</a>}
            {video.href&&<a className={styles.platform} data-platform={video.platform} href={video.href}
              target="_blank" rel="noopener noreferrer" aria-label={video.platform?'Watch on '+video.platform:'Open '+video.title+' on the original site'}>
              <PlatformIcon size={23} aria-hidden="true"/>
            </a>}
          </li>;
        })}
      </ul>
    </div>
    <dialog className={styles.player} ref={dialog} onClose={()=>setActive(null)} aria-labelledby={playerTitle}>
      <div className={styles.playerHeader}>
        <h3 id={playerTitle}>{active?.title??'Video'}</h3>
        <button type="button" className="icon-button" onClick={()=>dialog.current?.close()} aria-label="Close video"><X size={20}/></button>
      </div>
      {active&&<>
        {active.source
          ?<video src={active.source} aria-label={active.title} controls autoPlay playsInline/>
          :<iframe src={active.embed} title={active.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen/>}
        {active.href&&<a href={active.href} className="text-link" target="_blank" rel="noopener noreferrer">{active.platform?'Watch on '+active.platform:'Open original video'}</a>}
      </>}
    </dialog>
  </section>;
}
