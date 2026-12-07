'use client';

import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

export function PublicMotion() {
  const pathname=usePathname();

  useEffect(()=>{
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

    const sections=document.querySelectorAll<HTMLElement>(
      '#main .photo-story-grid, #main .service-grid, #main .reason-grid, #main .entry-grid, #main .founder-grid',
    );
    const observer=new IntersectionObserver(entries=>{
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-entered','');
        observer.unobserve(entry.target);
      }
    },{rootMargin:'0px 0px -24px',threshold:0.12});

    for (const section of sections) {
      if (!section.hasAttribute('data-entered') && section.getBoundingClientRect().top >= window.innerHeight) {
        observer.observe(section);
      }
    }

    return ()=>observer.disconnect();
  },[pathname]);

  return null;
}
