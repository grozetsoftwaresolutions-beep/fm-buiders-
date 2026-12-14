'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './services-showcase.module.css';

export function ServicesMobileCarousel({
  count,
  direction,
  children,
}: {
  count: number;
  direction: 'rtl' | 'ltr';
  children: ReactNode;
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [slideIndex, setSlideIndex] = useState(direction === 'ltr' && count > 0 ? count - 1 : 0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (direction !== 'ltr' || count <= 1) return;
    const mq = window.matchMedia('(max-width: 740px)');
    if (!mq.matches) return;
    const grid = gridRef.current;
    const last = grid?.children[count - 1] as HTMLElement | undefined;
    if (grid && last) {
      grid.scrollTo({
        left: last.offsetLeft - (grid.clientWidth - last.clientWidth) / 2,
        behavior: 'auto',
      });
    }
  }, [count, direction]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const mq = window.matchMedia('(max-width: 740px)');
    if (!mq.matches) return;

    const timer = window.setInterval(() => {
      setSlideIndex((prev) => {
        const next =
          direction === 'ltr' ? (prev - 1 + count) % count : (prev + 1) % count;
        const grid = gridRef.current;
        const item = grid?.children[next] as HTMLElement | undefined;
        if (grid && item) {
          grid.scrollTo({
            left: item.offsetLeft - (grid.clientWidth - item.clientWidth) / 2,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 3600);

    return () => window.clearInterval(timer);
  }, [count, direction, paused]);

  function goToSlide(index: number) {
    const clamped = Math.max(0, Math.min(count - 1, index));
    setSlideIndex(clamped);
    const grid = gridRef.current;
    const item = grid?.children[clamped] as HTMLElement | undefined;
    if (grid && item) {
      grid.scrollTo({
        left: item.offsetLeft - (grid.clientWidth - item.clientWidth) / 2,
        behavior: 'smooth',
      });
    }
  }

  function handleScroll() {
    const grid = gridRef.current;
    if (!grid) return;
    const center = grid.scrollLeft + grid.clientWidth / 2;
    let closest = 0;
    let minDist = Infinity;
    Array.from(grid.children).forEach((child, idx) => {
      const el = child as HTMLElement;
      const dist = Math.abs(el.offsetLeft + el.clientWidth / 2 - center);
      if (dist < minDist) {
        minDist = dist;
        closest = idx;
      }
    });
    if (closest !== slideIndex) setSlideIndex(closest);
  }

  return (
    <>
      <div
        className={styles.cardsGrid}
        ref={gridRef}
        onScroll={handleScroll}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => window.setTimeout(() => setPaused(false), 4500)}
      >
        {children}
      </div>
      {count > 1 && (
        <div className={styles.mobileControls} aria-label="Slide services">
          <button
            type="button"
            className={styles.slideBtn}
            onClick={() => goToSlide(slideIndex - 1)}
            disabled={slideIndex === 0}
            aria-label="Previous service"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className={styles.slideDots}>
            {Array.from({ length: count }, (_, idx) => (
              <button
                key={idx}
                type="button"
                className={`${styles.slideDot} ${idx === slideIndex ? styles.slideDotActive : ''}`}
                onClick={() => goToSlide(idx)}
                aria-label={`View service ${idx + 1}`}
                aria-pressed={idx === slideIndex}
              />
            ))}
          </div>
          <button
            type="button"
            className={styles.slideBtn}
            onClick={() => goToSlide(slideIndex + 1)}
            disabled={slideIndex === count - 1}
            aria-label="Next service"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
