import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import styles from './project-detail-hero.module.css';

export function ProjectDetailLayout({
  slug,
  title,
  summary,
  locality,
  type,
  status,
  plot,
  built,
  gallery,
  details,
}: {
  slug: string;
  title: string;
  summary?: string;
  locality?: string;
  type?: string;
  status?: string;
  plot?: string;
  built?: string;
  gallery: ReactNode;
  details: ReactNode;
}) {
  return (
    <>
      <section className={styles.headerBand}>
        <div className="wrap">
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/projects">Projects</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{title}</span>
          </nav>

          <div className={styles.titleRow}>
            <div>
              <h1 className={styles.title}>{title}</h1>
              {summary && <p className={styles.summary}>{summary}</p>}
            </div>
            <Link href={`/contact?project=${slug}`} className={styles.quoteBtn}>
              <span>Discuss similar build</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className={styles.metaPills}>
            {status && <span className={`${styles.pill} ${styles.pillStatus}`}>{status.toLowerCase()}</span>}
            {locality && (
              <span className={styles.pill}>
                <MapPin size={13} aria-hidden="true" />
                <span>{locality}</span>
              </span>
            )}
            {type && <span className={styles.pill}>{type}</span>}
            {plot && <span className={styles.pill}>Plot: {plot}</span>}
            {built && <span className={styles.pill}>Built-up: {built}</span>}
          </div>
        </div>
      </section>

      {gallery && (
        <section className={styles.galleryBand} aria-label="Project photos">
          <div className="wrap">{gallery}</div>
        </section>
      )}

      <section className={styles.detailsBand}>
        <div className="wrap">{details}</div>
      </section>
    </>
  );
}
