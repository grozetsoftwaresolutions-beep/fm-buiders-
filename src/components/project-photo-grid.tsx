'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { SampleProjectPhoto } from '@/lib/sample-project-photos';
import styles from './project-photo-grid.module.css';

export function ProjectPhotoGrid({ photos }: { photos: SampleProjectPhoto[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const [index, setIndex] = useState(0);

  function go(delta: number) {
    setIndex((prev) => (prev + delta + photos.length) % photos.length);
  }

  const current = photos[index];

  return (
    <>
      <div className={styles.flexGrid}>
        {photos.map((photo, i) => (
          <button
            key={photo.src + i}
            type="button"
            className={styles.cardBtn}
            onClick={(e) => {
              trigger.current = e.currentTarget;
              setIndex(i);
              dialog.current?.showModal();
            }}
            aria-label={`Open full size image ${i + 1}: ${photo.caption}`}
          >
            <div className={styles.imgWrap}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={photo.alt}
                className={styles.img}
                width={960}
                height={600}
                loading={i < 2 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </div>
            <span className={styles.caption}>{photo.caption}</span>
          </button>
        ))}
      </div>

      <dialog
        ref={dialog}
        className={styles.fullDialog}
        aria-label="Full size project photo"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        onClose={() => trigger.current?.focus()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') go(-1);
          if (e.key === 'ArrowRight') go(1);
        }}
      >
        <div className={styles.dialogBar}>
          <span>{index + 1} of {photos.length}</span>
          <div className={styles.dialogActions}>
            <button type="button" className={styles.dialogBtn} onClick={() => dialog.current?.close()}>Close</button>
          </div>
        </div>
        {current && (
          <figure className={styles.fullFigure}>
            <div className={styles.fullStage}>
              <button type="button" className={`${styles.mobileArrow} ${styles.mobileArrowLeft}`} onClick={() => go(-1)} aria-label="Previous image">
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={current.src} alt={current.alt} className={styles.fullImg} />
              <button type="button" className={`${styles.mobileArrow} ${styles.mobileArrowRight}`} onClick={() => go(1)} aria-label="Next image">
                <ChevronRight size={22} aria-hidden="true" />
              </button>
            </div>
            <figcaption className={styles.fullCaption}>{current.caption}</figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}
