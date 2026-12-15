'use client';

import { useEffect, useRef, useState } from 'react';
import { ClipboardCheck, Ruler, ShieldCheck } from 'lucide-react';

const countFormat = new Intl.NumberFormat('en-US');
const projectCount = 220;
const completedArea = 187000;
const duration = 1400;

export function HomeStats() {
  const strip = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const element = strip.current;
    if (!element || !('IntersectionObserver' in window)) return;

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionPreference.matches) return;

    let frame = 0;
    let delayTimer = 0;
    let start: number | undefined;
    const tick = (time: number) => {
      if (motionPreference.matches) {
        setProgress(1);
        return;
      }

      start ??= time;
      const elapsed = Math.min((time - start) / duration, 1);
      setProgress(1 - (1 - elapsed) ** 3);
      if (elapsed < 1) frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      setProgress(0);
      delayTimer = window.setTimeout(() => {
        frame = requestAnimationFrame(tick);
      }, 500);
    }, { threshold: 0.35 });

    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearTimeout(delayTimer);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <div className="credibility" ref={strip} role="group" aria-label="FM Builders at a glance">
    <div className="wrap">
      <div className="credibility-stat">
        <ClipboardCheck size={22} aria-hidden="true"/>
        <div>
          <strong aria-hidden="true">{Math.floor(projectCount * progress)}+</strong>
          <span className="credibility-sr">More than {projectCount} </span>
          <span>Projects</span>
        </div>
      </div>
      <div className="credibility-stat">
        <Ruler size={22} aria-hidden="true"/>
        <div>
          <strong aria-hidden="true">{countFormat.format(Math.floor(completedArea * progress))}+</strong>
          <span className="credibility-sr">More than {countFormat.format(completedArea)} </span>
          <span>Sq. ft. completed</span>
        </div>
      </div>
      <div className="credibility-stat">
        <ShieldCheck size={22} aria-hidden="true"/>
        <div><strong>6 months</strong><span>Maintenance-free</span></div>
      </div>
    </div>
  </div>;
}
