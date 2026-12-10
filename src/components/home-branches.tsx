import Link from 'next/link';
import { ExternalLink, MapPin } from 'lucide-react';
import styles from './home-branches.module.css';

const branches = [
  {
    tag: 'Branch 1',
    title: 'A.R.R. Road Office',
    address: 'No. 76, A.R.R. Road (Opposite A.R.R. Wedding Hall / Mahal), Kumbakonam, Tamil Nadu',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=No.+76+A.R.R.+Road+Opposite+A.R.R.+Wedding+Hall+Kumbakonam+Tamil+Nadu',
  },
  {
    tag: 'Branch 2',
    title: 'Mothilal Street Office',
    address: 'No. 110, Mothilal Street (Near BSNL Office), Bairagi Thoppu, Kumbakonam – 612001, Tamil Nadu',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=No.+110+Mothilal+Street+Near+BSNL+Office+Bairagi+Thoppu+Kumbakonam+612001+Tamil+Nadu',
  },
];

export function HomeBranches() {
  return (
    <section className={`section section-sky ${styles.section}`} aria-labelledby="home-branches-title">
      <div className="wrap">
        <div className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Our Offices</p>
            <h2 id="home-branches-title">Visit FM Builders in Kumbakonam</h2>
            <p>Meet our civil engineering team at either of our two branches in Kumbakonam.</p>
          </div>
          <Link className="text-link" href="/contact">View contact options</Link>
        </div>

        <div className={styles.grid}>
          {branches.map((branch) => (
            <article key={branch.title} className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.branchTag}>{branch.tag}</span>
                <span className={styles.pinBadge} aria-hidden="true">
                  <MapPin size={19} />
                </span>
              </div>
              <h3>{branch.title}</h3>
              <p className={styles.address}>{branch.address}</p>
              <div className={styles.actions}>
                <a
                  href={branch.mapsUrl}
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
          ))}
        </div>
      </div>
    </section>
  );
}
