'use client';

import Image from 'next/image';
import { ArrowLeft, ArrowRight, Play, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import styles from './homeowner-stories.module.css';

export type StoryVideo = {
  id: string;
  title: string;
  poster: string;
  caption: string;
  href?: string;
  sample?: string;
  embed?: string;
};

export function HomeownerStories({videos}:{videos:StoryVideo[]}) {
  const reel = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [active,setActive] = useState<StoryVideo|null>(null);
  const [position,setPosition] = useState({back:false,next:false});
  const reelId = useId();
  const playerTitle = useId();

  function updatePosition() {
    const list = reel.current;
    if (list) setPosition({
      back:list.scrollLeft > 1,
      next:list.scrollLeft + list.clientWidth < list.scrollWidth - 1,
    });
  }

  useEffect(() => {
    const list = reel.current;
    if (!list) return;
    const observer = new ResizeObserver(updatePosition);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  function scroll(direction:number) {
    const list = reel.current;
    if (!list) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollBy({left:direction * list.clientWidth,behavior:reduced?'instant':'smooth'});
  }

  const samples = videos.every(video => video.sample);

  return <section className={`section ${styles.section}`} aria-labelledby="homeowner-stories-title">
    <div className="wrap">
      <div className={styles.heading}>
        <div>
          <h2 id="homeowner-stories-title"><em>200+ homeowners.</em> Homeowner stories.</h2>
          <p>{samples?'Preview the construction journey with these sample clips.':'Hear from homeowners about their construction experience.'}</p>
        </div>
        <div className={styles.controls}>
          <button className="icon-button" type="button" onClick={()=>scroll(-1)} disabled={!position.back} aria-controls={reelId} aria-label="Previous videos"><ArrowLeft size={19}/></button>
          <button className="icon-button" type="button" onClick={()=>scroll(1)} disabled={!position.next} aria-controls={reelId} aria-label="Next videos"><ArrowRight size={19}/></button>
        </div>
      </div>
      <ul className={styles.reel} ref={reel} id={reelId} onScroll={updatePosition} role="list">
        {videos.map(video=>{
          const card = <>
            <Image src={video.poster} alt="" fill sizes="(max-width: 600px) 84vw, (max-width: 900px) 48vw, 34vw" unoptimized/>
            <span className={styles.play}><Play size={20} fill="currentColor" aria-hidden="true"/></span>
            <span className={styles.caption}><strong>{video.title}</strong>{video.caption&&<small>{video.caption}</small>}</span>
          </>;
          return <li key={video.id}>
            {video.sample||video.embed
              ?<button type="button" className={styles.card} onClick={()=>{setActive(video);dialog.current?.showModal();}}>
                {card}
              </button>
              :<a className={styles.card} href={video.href}>{card}</a>}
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
        {active.sample
          ?<video src={active.sample} aria-label={active.title} controls autoPlay muted playsInline/>
          :<iframe src={active.embed} title={active.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen/>}
        {active.href&&<a href={active.href} className="text-link">Open video on YouTube</a>}
      </>}
    </dialog>
  </section>;
}
