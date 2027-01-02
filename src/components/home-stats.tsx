'use client';

import { useEffect, useRef, useState } from 'react';
import { ClipboardCheck, Ruler, ShieldCheck } from 'lucide-react';

const countFormat = new Intl.NumberFormat('en-US');
const duration = 1400;

function parseStat(raw: string, fallback: string) {
  const trimmed = raw.trim() || fallback;
  const match = /^([\d,]+)(\+?)$/.exec(trimmed);
  if (!match) return { isNumber: false as const, text: trimmed };
  const value = Number(match[1].replaceAll(',', ''));
  if (!Number.isFinite(value) || value < 0) return { isNumber: false as const, text: trimmed };
  return { isNumber: true as const, value, suffix: match[2] };
}

export function HomeStats({
  projectsCount = '220+',
  completedArea = '187,000+',
  maintenanceText = '6 months',
}: {
  projectsCount?: string;
  completedArea?: string;
  maintenanceText?: string;
}) {
  const projects = parseStat(projectsCount, '220+');
  const area = parseStat(completedArea, '187,000+');
  const maintenance = maintenanceText.trim() || '6 months';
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
          {projects.isNumber ? <>
            <strong aria-hidden="true">{countFormat.format(Math.floor(projects.value * progress))}{projects.suffix}</strong>
            <span className="credibility-sr">{projects.suffix === '+' ? 'More than ' : ''}{countFormat.format(projects.value)} </span>
          </> : <strong>{projects.text}</strong>}
          <span>Projects</span>
        </div>
      </div>
      <div className="credibility-stat">
        <Ruler size={22} aria-hidden="true"/>
        <div>
          {area.isNumber ? <>
            <strong aria-hidden="true">{countFormat.format(Math.floor(area.value * progress))}{area.suffix}</strong>
            <span className="credibility-sr">{area.suffix === '+' ? 'More than ' : ''}{countFormat.format(area.value)} </span>
          </> : <strong>{area.text}</strong>}
          <span>Sq. ft. completed</span>
        </div>
      </div>
      <div className="credibility-stat">
        <ShieldCheck size={22} aria-hidden="true"/>
        <div><strong>{maintenance}</strong><span>Maintenance-free</span></div>
      </div>
    </div>
  </div>;
}
