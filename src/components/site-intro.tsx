'use client';

import { useEffect, useState } from 'react';
import { brochureSymbol } from '@/lib/paths';
import styles from './site-intro.module.css';

export function SiteIntro() {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type === 'reload' && window.location.pathname !== '/') {
      window.location.replace('/');
      return;
    }

    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const duration = isReduced ? 240 : 1820;
    const timer = window.setTimeout(() => {
      document.body.style.overflow = prevOverflow;
      setDismissed(true);
    }, duration);

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  if (dismissed) return null;

  return (
    <div
      className={styles.overlay}
      aria-hidden="true"
      role="presentation"
    >
      <div className={styles.stage}>
        <div className={styles.logoBox}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brochureSymbol}
            alt=""
            className={styles.logoImg}
            width={180}
            height={144}
            decoding="sync"
            loading="eager"
          />
          <div className={styles.logoSheen} />
        </div>

        <div className={styles.divider} />

        <div className={styles.brandText}>
          <span className={styles.brandTitle}>FM BUILDERS</span>
          <span className={styles.brandSub}>Dream it ! Believe it ! Build it !</span>
        </div>
      </div>
    </div>
  );
}
