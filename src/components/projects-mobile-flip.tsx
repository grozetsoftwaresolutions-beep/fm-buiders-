'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CameraOff, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import styles from './projects-showcase.module.css';

export interface MobileProjectItem {
  id: string;
  slug?: string;
  title: string;
  summary: string;
  status: 'COMPLETED' | 'ONGOING' | 'PLANNED';
  statusLabel: string;
  locality?: string;
  type?: string;
  plot?: string;
  built?: string;
  coverSrc?: string;
  coverAlt: string;
}

export interface MobileProjectGroup {
  status: 'COMPLETED' | 'ONGOING' | 'PLANNED';
  label: string;
  projects: MobileProjectItem[];
}

function CategoryFlipDeck({ group }: { group: MobileProjectGroup }) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const touchStartX = useRef<number | null>(null);
  const total = group.projects.length;
  const active = group.projects[index];

  if (!active) return null;

  const goTo = (nextIdx: number, dir: 'next' | 'prev') => {
    const wrapped = (nextIdx + total) % total;
    setDirection(dir);
    setIndex(wrapped);
  };

  const statusClass =
    active.status === 'COMPLETED'
      ? styles.statusCompleted
      : active.status === 'PLANNED'
        ? styles.statusPlanned
        : styles.statusOngoing;

  const flipClass = direction === 'next' ? styles.flipCardNext : styles.flipCardPrev;
  const href = active.slug ? `/projects/${active.slug}` : `/contact?project=${encodeURIComponent(active.title)}`;

  return (
    <section className={styles.mobileGroupSection} aria-label={`${group.label} projects`}>
      <div className={styles.mobileGroupHead}>
        <div className={styles.mobileGroupTitleRow}>
          <h3 className={styles.mobileGroupTitle}>{group.label}</h3>
          <span className={styles.mobileGroupCount}>{total} projects</span>
        </div>
        <div className={styles.mobileFlipNav}>
          <button
            type="button"
            className={styles.mobileFlipBtn}
            onClick={() => goTo(index - 1, 'prev')}
            aria-label={`Previous ${group.label.toLowerCase()} project`}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <span className={styles.mobileFlipCounter} aria-live="polite">
            {index + 1} / {total}
          </span>
          <button
            type="button"
            className={styles.mobileFlipBtn}
            onClick={() => goTo(index + 1, 'next')}
            aria-label={`Next ${group.label.toLowerCase()} project`}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className={styles.flipStage}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const startX = touchStartX.current;
          touchStartX.current = null;
          if (startX === null) return;
          const endX = e.changedTouches[0]?.clientX ?? startX;
          const delta = endX - startX;
          if (Math.abs(delta) > 36) {
            goTo(delta < 0 ? index + 1 : index - 1, delta < 0 ? 'next' : 'prev');
          }
        }}
      >
        <article key={`${group.status}-${active.id}-${index}`} className={`${styles.card} ${styles.flipCard} ${flipClass}`}>
          <Link href={href} className={styles.mediaLink} aria-label={active.title}>
            {active.coverSrc ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={active.coverSrc}
                alt={active.coverAlt}
                className={styles.coverImg}
                width={960}
                height={600}
                decoding="async"
              />
            ) : (
              <div className="noPhoto">
                <CameraOff size={24} aria-hidden="true" />
              </div>
            )}
            <div className={styles.mediaScrim} />
            <div className={styles.mediaBadges}>
              <span className={`${styles.statusBadge} ${statusClass}`}>
                {active.statusLabel}
              </span>
              {active.locality && (
                <span className={styles.localityBadge}>
                  <MapPin size={13} aria-hidden="true" />
                  <span>{active.locality}</span>
                </span>
              )}
            </div>
          </Link>

          <div className={styles.body}>
            {active.type && <span className={styles.typeLabel}>{active.type}</span>}
            <h4 className={styles.title}>
              <Link href={href}>{active.title}</Link>
            </h4>
            <p className={styles.summary}>{active.summary}</p>

            {(active.plot || active.built) && (
              <div className={styles.specs}>
                {active.plot && (
                  <span className={styles.specChip}>
                    Plot: <strong>{active.plot}</strong>
                  </span>
                )}
                {active.built && (
                  <span className={styles.specChip}>
                    Built-up: <strong>{active.built}</strong>
                  </span>
                )}
              </div>
            )}

            <div className={styles.footer}>
              <Link href={href} className={styles.viewLink}>
                <span>{active.slug ? 'View project & 4 photos' : 'Enquire about this project'}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      </div>

      <div className={styles.mobileFlipDots} role="tablist" aria-label={`${group.label} project pages`}>
        {group.projects.map((proj, i) => (
          <button
            key={proj.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`${group.label} project ${i + 1}: ${proj.title}`}
            className={`${styles.mobileFlipDot} ${i === index ? styles.mobileFlipDotActive : ''}`}
            onClick={() => {
              if (i === index) return;
              goTo(i, i > index ? 'next' : 'prev');
            }}
          />
        ))}
      </div>
    </section>
  );
}

export function ProjectsMobileFlip({ groups }: { groups: MobileProjectGroup[] }) {
  return (
    <div className={styles.mobileCategories}>
      {groups.map((group) => (
        <CategoryFlipDeck key={group.status} group={group} />
      ))}
    </div>
  );
}
