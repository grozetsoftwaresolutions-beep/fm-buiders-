'use client';

import Image from 'next/image';
import { ChevronLeft, ChevronRight, ExternalLink, Facebook, Instagram, Play, X, Youtube } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import styles from './homeowner-stories.module.css';

export type StoryVideo = {
  id: string;
  title: string;
  poster: string;
  caption?: string;
  href?: string;
  source?: string;
  embed?: string;
  portrait?: boolean;
  platform?: 'YouTube' | 'Instagram' | 'Facebook';
};

const platforms = {YouTube:Youtube, Instagram, Facebook};

function StoryPoster({src, title}:{src:string; title:string}) {
  const [posterSrc, setPosterSrc] = useState(src);

  function handleError() {
    if (posterSrc.endsWith('/oar2.jpg')) {
      setPosterSrc(posterSrc.replace(/\/oar2\.jpg$/, '/maxresdefault.jpg'));
      return;
    }
    if (posterSrc.endsWith('/maxresdefault.jpg')) {
      setPosterSrc(posterSrc.replace(/\/maxresdefault\.jpg$/, '/hqdefault.jpg'));
      return;
    }
    if (posterSrc !== '/images/construction/site-structure.webp') {
      setPosterSrc('/images/construction/site-structure.webp');
    }
  }

  return (
    <Image
      src={posterSrc}
      alt={title}
      fill
      sizes="(max-width: 360px) 88vw, 280px"
      unoptimized
      data-yt-hq={posterSrc.endsWith('/hqdefault.jpg') ? 'true' : undefined}
      onError={handleError}
    />
  );
}

export function HomeownerStories({
  videos,
  eyebrow,
  heading,
}: {
  videos: StoryVideo[];
  eyebrow?: string;
  heading?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reelRef = useRef<HTMLUListElement>(null);
  const [active,setActive] = useState<StoryVideo|null>(null);
  const [slideIndex,setSlideIndex] = useState(0);
  const [paused,setPaused] = useState(false);
  const playerTitle = useId();

  useEffect(() => {
    if (videos.length <= 1 || active !== null || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const mq = window.matchMedia('(max-width: 740px)');
    if (!mq.matches) return;

    const timer = window.setInterval(() => {
      setSlideIndex((prev) => {
        const next = (prev + 1) % videos.length;
        const reel = reelRef.current;
        const item = reel?.children[next] as HTMLElement | undefined;
        if (reel && item) {
          reel.scrollTo({
            left: item.offsetLeft - (reel.clientWidth - item.clientWidth) / 2,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 3600);

    return () => window.clearInterval(timer);
  }, [videos.length, active, paused]);

  function goToSlide(index:number) {
    const clamped = Math.max(0, Math.min(videos.length - 1, index));
    setSlideIndex(clamped);
    const reel = reelRef.current;
    const item = reel?.children[clamped] as HTMLElement | undefined;
    if (reel && item) {
      reel.scrollTo({
        left: item.offsetLeft - (reel.clientWidth - item.clientWidth) / 2,
        behavior: 'smooth',
      });
    }
  }

  function handleReelScroll() {
    const reel = reelRef.current;
    if (!reel) return;
    const center = reel.scrollLeft + reel.clientWidth / 2;
    let closest = 0;
    let minDist = Infinity;
    Array.from(reel.children).forEach((child, idx) => {
      const el = child as HTMLElement;
      const dist = Math.abs(el.offsetLeft + el.clientWidth / 2 - center);
      if (dist < minDist) {
        minDist = dist;
        closest = idx;
      }
    });
    if (closest !== slideIndex) setSlideIndex(closest);
  }

  return <section className={`section ${styles.section}`} aria-labelledby="homeowner-stories-title">
    <div className="wrap">
      <p className="eyebrow">{eyebrow || '200+ house owners'}</p>
      <h2 id="homeowner-stories-title" className={styles.heading}>
        {heading && heading !== 'House owner stories & construction insights' ? heading : <><em>House owner stories</em> &amp; construction insights</>}
      </h2>
      <ul
        className={styles.reel}
        role="list"
        ref={reelRef}
        onScroll={handleReelScroll}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => window.setTimeout(() => setPaused(false), 4500)}
      >
        {videos.map((video, idx)=>{
          const PlatformIcon = video.platform ? platforms[video.platform] : ExternalLink;
          const card = <>
            <StoryPoster key={video.poster} src={video.poster} title={video.title}/>
            <span className={styles.play}><Play size={20} fill="currentColor" aria-hidden="true"/></span>
            {!video.platform&&<span className={styles.caption}><strong>{video.title}</strong>{video.caption&&<small>{video.caption}</small>}</span>}
          </>;
          return <li key={video.id} className={idx === slideIndex ? styles.slideActive : styles.slideInactive}>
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
      {videos.length > 1 && (
        <div className={styles.mobileControls} aria-label="Slide stories">
          <button
            type="button"
            className={styles.slideBtn}
            onClick={() => goToSlide(slideIndex - 1)}
            disabled={slideIndex === 0}
            aria-label="Previous story"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className={styles.slideDots}>
            {videos.map((v, idx) => (
              <button
                key={v.id}
                type="button"
                className={`${styles.slideDot} ${idx === slideIndex ? styles.slideDotActive : ''}`}
                onClick={() => goToSlide(idx)}
                aria-label={`View story ${idx + 1}`}
                aria-pressed={idx === slideIndex}
              />
            ))}
          </div>
          <button
            type="button"
            className={styles.slideBtn}
            onClick={() => goToSlide(slideIndex + 1)}
            disabled={slideIndex === videos.length - 1}
            aria-label="Next story"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
    <dialog className={`${styles.player} ${active?.portrait ? styles.playerPortrait : ''}`} ref={dialog} onClose={()=>setActive(null)} aria-labelledby={playerTitle}>
      <div className={styles.playerHeader}>
        <h3 id={playerTitle}>{active?.title??'Video'}</h3>
        <button type="button" className="icon-button" onClick={()=>dialog.current?.close()} aria-label="Close video"><X size={20}/></button>
      </div>
      {active&&<>
        {active.source
          ?<video src={active.source} aria-label={active.title} controls autoPlay playsInline/>
          :<div className={active.portrait?styles.portraitFrame:styles.landscapeFrame}><iframe src={active.embed} title={active.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen/></div>}
        {active.href&&<a href={active.href} className="text-link" target="_blank" rel="noopener noreferrer">{active.platform?'Watch on '+active.platform:'Open original video'}</a>}
      </>}
    </dialog>
  </section>;
}
