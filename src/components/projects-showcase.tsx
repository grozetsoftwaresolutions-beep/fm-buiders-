import Link from 'next/link';
import { ArrowUpRight, CameraOff, MapPin } from 'lucide-react';
import type { Entry } from '@/lib/content';
import { publicImages } from '@/lib/media';
import { mediaSrc } from '@/lib/paths';
import { sampleProjectPhotos } from '@/lib/sample-project-photos';
import styles from './projects-showcase.module.css';

const statusLabels: Record<string, string> = {
  COMPLETED: 'Completed',
  ONGOING: 'Ongoing',
  PLANNED: 'Planned',
};

const statusOptions = [
  ['', 'All statuses'],
  ['COMPLETED', 'Completed'],
  ['ONGOING', 'Ongoing'],
  ['PLANNED', 'Planned'],
] as const;

export async function ProjectsShowcase({
  items,
  status,
  type,
  hasFilters,
}: {
  items: Entry[];
  status: string;
  type: string;
  hasFilters: boolean;
}) {
  const images = new Map(
    (await publicImages(items.flatMap((i) => i.published.images.slice(0, 1)))).map((p) => [p.id, p]),
  );

  const statusHref = (nextStatus: string) => {
    const params = new URLSearchParams();
    if (nextStatus) params.set('status', nextStatus);
    if (type) params.set('type', type);
    const qs = params.toString();
    return qs ? `/projects?${qs}` : '/projects';
  };

  return (
    <>
      <div className={styles.filterBar}>
        <div className={`wrap ${styles.filterLayout}`}>
          <nav className={styles.statusPills} aria-label="Filter projects by status">
            {statusOptions.map(([val, label]) => (
              <Link
                key={label}
                href={statusHref(val)}
                className={status === val ? `${styles.statusPill} ${styles.statusPillActive}` : styles.statusPill}
              >
                {label}
              </Link>
            ))}
          </nav>

          <form className={styles.searchForm} action="/projects">
            {status && <input type="hidden" name="status" value={status} />}
            <input
              type="text"
              name="type"
              defaultValue={type}
              maxLength={100}
              placeholder="Filter by type (e.g. Villa)"
              aria-label="Project type"
              className={styles.searchInput}
            />
            <button type="submit" className={styles.searchBtn}>Apply</button>
            {hasFilters && (
              <Link href="/projects" className={styles.resetLink}>Reset</Link>
            )}
          </form>
        </div>
      </div>

      <section className={styles.showcaseSection} aria-labelledby="projects-showcase-heading">
        <div className="wrap">
          <div className={styles.sectionTop}>
            <div>
              <p className={styles.eyebrow}>Delta District Portfolio</p>
              <h2 id="projects-showcase-heading" className={styles.sectionTitle}>
                {items.length ? 'Featured residential & contract builds' : 'No matching projects found'}
              </h2>
            </div>
            <div className={styles.statsRow}>
              <span><strong>220+</strong> Projects</span>
              <span><strong>187,000+</strong> Sq.ft completed</span>
            </div>
          </div>

          {items.length > 0 && (
            <div className={styles.grid}>
              {items.map((item, idx) => {
                const asset = images.get(item.published.images[0]);
                const fallback = sampleProjectPhotos[item.slug];
                const coverSrc = asset ? mediaSrc(asset.id, 768) : fallback?.src;
                const coverAlt = asset ? asset.alt : (fallback?.alt ?? item.published.title);
                const statusClass =
                  item.published.status === 'COMPLETED'
                    ? styles.statusCompleted
                    : item.published.status === 'PLANNED'
                      ? styles.statusPlanned
                      : styles.statusOngoing;

                return (
                  <article
                    key={item.id}
                    className={styles.card}
                    style={{ animationDelay: `${Math.min(idx * 65, 320)}ms` }}
                  >
                    <Link href={`/projects/${item.slug}`} className={styles.mediaLink} aria-label={item.published.title}>
                      {coverSrc ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={coverSrc}
                          alt={coverAlt}
                          className={styles.coverImg}
                          width={960}
                          height={600}
                          loading={idx < 3 ? 'eager' : 'lazy'}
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
                          {statusLabels[item.published.status] ?? item.published.status}
                        </span>
                        {item.published.locality && (
                          <span className={styles.localityBadge}>
                            <MapPin size={13} aria-hidden="true" />
                            <span>{item.published.locality}</span>
                          </span>
                        )}
                      </div>
                    </Link>

                    <div className={styles.body}>
                      {item.published.type && <span className={styles.typeLabel}>{item.published.type}</span>}
                      <h3 className={styles.title}>
                        <Link href={`/projects/${item.slug}`}>{item.published.title}</Link>
                      </h3>
                      <p className={styles.summary}>{item.published.summary}</p>

                      {(item.published.plot || item.published.built) && (
                        <div className={styles.specs}>
                          {item.published.plot && (
                            <span className={styles.specChip}>
                              Plot: <strong>{item.published.plot}</strong>
                            </span>
                          )}
                          {item.published.built && (
                            <span className={styles.specChip}>
                              Built-up: <strong>{item.published.built}</strong>
                            </span>
                          )}
                        </div>
                      )}

                      <div className={styles.footer}>
                        <Link href={`/projects/${item.slug}`} className={styles.viewLink}>
                          <span>View project &amp; 4 photos</span>
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
