'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export function PublicMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      return;
    }

    const sections = document.querySelectorAll<HTMLElement>(
      '#main .photo-story-grid, #main .service-grid, #main .reason-grid, #main .entry-grid, #main .founder-grid',
    );
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute('data-entered', '');
          sectionObserver.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -24px', threshold: 0.12 },
    );

    for (const section of sections) {
      if (!section.hasAttribute('data-entered') && section.getBoundingClientRect().top >= window.innerHeight) {
        sectionObserver.observe(section);
      }
    }

    const isMobile = window.innerWidth <= 740;

    // Spring pop-up reveal for section headings, images, and (on mobile) cards
    const cardNodes = isMobile
      ? Array.from(
          document.querySelectorAll<HTMLElement>(
            '#main section:not(.hero) article, #main section:not(.hero) .panel, #main section:not(.hero) .reason, #main section:not(.hero) [class*="card"], #main section:not(.hero) [class*="Card"]',
          ),
        )
      : [];
    const headingNodes = Array.from(
      document.querySelectorAll<HTMLElement>('#main section:not(.hero) h2, #main section:not(.hero) h3'),
    );
    const imageNodes = Array.from(
      document.querySelectorAll<HTMLElement>('#main section:not(.hero) img'),
    );

    const targets: HTMLElement[] = [];
    const rowCounters = new WeakMap<Element, number>();

    const register = (el: HTMLElement, kind: 'heading' | 'image' | 'card') => {
      if (el.dataset.revealed === 'true' || el.hasAttribute('data-reveal')) return;
      if (kind !== 'card' && el.closest('[data-reveal="card"]')) return;
      if (kind === 'card' && el.parentElement?.closest('[data-reveal="card"]')) return;
      const rect = el.getBoundingClientRect();
      // Only animate elements that start below (or near the bottom of) the initial viewport
      if (rect.top < window.innerHeight * (isMobile ? 0.92 : 0.88)) return;

      const rowContainer = el.closest('section, .wrap, ul, ol') ?? el.parentElement;
      const idx = rowContainer ? (rowCounters.get(rowContainer) ?? 0) : 0;
      if (rowContainer) rowCounters.set(rowContainer, idx + 1);

      const delay =
        kind === 'image'
          ? Math.min((idx % 4) * 45, 135)
          : kind === 'card'
            ? Math.min((idx % 4) * 60, 180)
            : Math.min((idx % 4) * 95, 380);
      el.style.setProperty('--reveal-delay', `${delay}ms`);
      el.setAttribute('data-reveal', kind);
      targets.push(el);
    };

    for (const c of cardNodes) register(c, 'card');
    for (const h of headingNodes) register(h, 'heading');
    for (const img of imageNodes) register(img, 'image');

    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.setAttribute('data-revealed', 'true');
          revealObserver.unobserve(el);
        }
      },
      isMobile
        ? { rootMargin: '0px 0px -16px 0px', threshold: 0.04 }
        : { rootMargin: '80px 0px 40px 0px', threshold: 0.01 },
    );

    for (const el of targets) {
      revealObserver.observe(el);
    }

    return () => {
      sectionObserver.disconnect();
      revealObserver.disconnect();
    };
  }, [pathname]);

  return null;
}
