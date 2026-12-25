import Link from 'next/link';
import { ExternalLink, MapPin } from 'lucide-react';
import styles from './home-branches.module.css';

const OFFICE_MAPS_URL = 'https://maps.app.goo.gl/6HMiHcu6WgWr7amp9';

export function HomeBranches() {
  return (
    <section className={`section section-sky ${styles.section}`} aria-labelledby="home-branches-title">
      <div className="wrap">
        <div className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Our Office</p>
            <h2 id="home-branches-title">Visit FM Builders in Kumbakonam</h2>
            <p>Meet our civil engineering team at our office in Kumbakonam.</p>
          </div>
          <Link className="text-link" href="/contact">View contact options</Link>
        </div>

        <div className={styles.grid}>
          <article className={styles.card}>
            <div className={styles.cardTop}>
              <span className={styles.branchTag}>Our Office</span>
              <span className={styles.pinBadge} aria-hidden="true">
                <MapPin size={19} />
              </span>
            </div>
            <h3>A.R.R. Road Office</h3>
            <p className={styles.address}>
              No. 76, A.R.R. Road (Opposite A.R.R. Wedding Hall / Mahal), Kumbakonam, Tamil Nadu
            </p>
            <div className={styles.hours}>
              <p><strong>Office working hours:</strong> Monday – Saturday, 10:00 AM – 8:30 PM</p>
              <p><strong>Consulting time:</strong> 6:30 PM – 8:30 PM</p>
              <p><strong>Site working hours:</strong> Monday – Saturday, 9:30 AM – 6:00 PM (Friday 12:30 PM – 3:00 PM Jumma hours)</p>
            </div>
            <div className={styles.actions}>
              <a
                href={OFFICE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.locationBtn}
              >
                <MapPin size={16} aria-hidden="true" />
                <span>Open location</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </article>

          <a
            href={OFFICE_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.mapCard}
            aria-label="View on Google Maps — FM Builders A.R.R. Road office location"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/office-map-view.webp"
              alt="Satellite top view of FM Builders A.R.R. Road office in Kumbakonam"
              className={styles.mapImg}
              width={900}
              height={540}
              loading="lazy"
              decoding="async"
            />
            <span className={styles.mapBadge}>
              <MapPin size={14} aria-hidden="true" />
              <span>View on Google Maps</span>
              <ExternalLink size={13} aria-hidden="true" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
