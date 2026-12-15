import Link from 'next/link';
import { ArrowUpRight, CameraOff, MapPin } from 'lucide-react';
import type { Entry } from '@/lib/content';
import { publicImages } from '@/lib/media';
import { mediaSrc } from '@/lib/paths';
import { CLIENT_SAMPLE_PROJECTS, sampleProjectPhotos } from '@/lib/sample-project-photos';
import {
  ProjectsMobileFlip,
  type MobileProjectGroup,
  type MobileProjectItem,
} from './projects-mobile-flip';
import styles from './projects-showcase.module.css';

const statusLabels: Record<string, string> = {
  COMPLETED: 'Completed',
  ONGOING: 'Ongoing',
  PLANNED: 'Planned',
};

const MOBILE_SAMPLE_PROJECTS: Record<'COMPLETED' | 'ONGOING' | 'PLANNED', MobileProjectItem[]> = {
  COMPLETED: CLIENT_SAMPLE_PROJECTS.COMPLETED.map((p) => ({ ...p, statusLabel: 'Completed' })),
  ONGOING: CLIENT_SAMPLE_PROJECTS.ONGOING.map((p) => ({ ...p, statusLabel: 'Ongoing' })),
  PLANNED: CLIENT_SAMPLE_PROJECTS.PLANNED.map((p) => ({ ...p, statusLabel: 'Planned' })),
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
  hiddenTitles = [],
}: {
  items: Entry[];
  status: string;
  type: string;
  hasFilters: boolean;
  hiddenTitles?: string[];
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

  const toMobileItem = (item: Entry): MobileProjectItem => {
    const asset = images.get(item.published.images[0]);
    const fallback = sampleProjectPhotos[item.slug];
    const itemStatus = (['COMPLETED', 'ONGOING', 'PLANNED'].includes(item.published.status)
      ? item.published.status
      : 'ONGOING') as 'COMPLETED' | 'ONGOING' | 'PLANNED';
    return {
      id: item.id,
      slug: item.slug,
      title: item.published.title,
      summary: item.published.summary,
      status: itemStatus,
      statusLabel: statusLabels[itemStatus] ?? itemStatus,
      locality: item.published.locality,
      type: item.published.type,
      plot: item.published.plot,
      built: item.published.built,
      coverSrc: asset ? mediaSrc(asset.id, 768) : fallback?.src,
      coverAlt: asset ? asset.alt : (fallback?.alt ?? item.published.title),
    };
  };

  const mobileStatuses: Array<'COMPLETED' | 'ONGOING' | 'PLANNED'> =
    status === 'COMPLETED' || status === 'ONGOING' || status === 'PLANNED'
      ? [status]
      : ['COMPLETED', 'ONGOING', 'PLANNED'];

  const hiddenSet = new Set(hiddenTitles.map((t) => t.trim().toLowerCase()));
  const typeNeedle = type.trim().toLowerCase();
  const mobileGroups: MobileProjectGroup[] = mobileStatuses
    .map((cat) => {
      const realItems = items.filter((item) => item.published.status === cat).map(toMobileItem);
      const realTitles = new Set(realItems.map((r) => r.title.trim().toLowerCase()));
      const visibleSamples = MOBILE_SAMPLE_PROJECTS[cat].filter(
        (s) => !realTitles.has(s.title.trim().toLowerCase()) && !hiddenSet.has(s.title.trim().toLowerCase()),
      );
      const combined = [...realItems, ...visibleSamples].slice(0, Math.max(4, realItems.length));
      const filtered = typeNeedle
        ? combined.filter(
            (p) =>
              p.type?.toLowerCase().includes(typeNeedle) ||
              p.title.toLowerCase().includes(typeNeedle) ||
              p.summary.toLowerCase().includes(typeNeedle),
          )
        : combined;
      return {
        status: cat,
        label: statusLabels[cat],
        projects: filtered,
      };
    })
    .filter((group) => group.projects.length > 0);

  const desktopProjects = mobileGroups.flatMap((group) => group.projects);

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
                {desktopProjects.length ? 'Featured residential & contract builds' : 'No matching projects found'}
              </h2>
            </div>
            <div className={styles.statsRow}>
              <span><strong>220+</strong> Projects</span>
              <span><strong>187,000+</strong> Sq.ft completed</span>
            </div>
          </div>

          <ProjectsMobileFlip groups={mobileGroups} />

          {desktopProjects.length > 0 && (
            <div className={styles.grid}>
              {desktopProjects.map((item, idx) => {
                const statusClass =
                  item.status === 'COMPLETED'
                    ? styles.statusCompleted
                    : item.status === 'PLANNED'
                      ? styles.statusPlanned
                      : styles.statusOngoing;
                const href = item.slug ? `/projects/${item.slug}` : `/contact?project=${encodeURIComponent(item.title)}`;

                return (
                  <article
                    key={item.id}
                    className={styles.card}
                    style={{ animationDelay: `${Math.min(idx * 65, 320)}ms` }}
                  >
                    <Link href={href} className={styles.mediaLink} aria-label={item.title}>
                      {item.coverSrc ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.coverSrc}
                          alt={item.coverAlt}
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
                          {item.statusLabel}
                        </span>
                        {item.locality && (
                          <span className={styles.localityBadge}>
                            <MapPin size={13} aria-hidden="true" />
                            <span>{item.locality}</span>
                          </span>
                        )}
                      </div>
                    </Link>

                    <div className={styles.body}>
                      {item.type && <span className={styles.typeLabel}>{item.type}</span>}
                      <h3 className={styles.title}>
                        <Link href={href}>{item.title}</Link>
                      </h3>
                      <p className={styles.summary}>{item.summary}</p>

                      {(item.plot || item.built) && (
                        <div className={styles.specs}>
                          {item.plot && (
                            <span className={styles.specChip}>
                              Plot: <strong>{item.plot}</strong>
                            </span>
                          )}
                          {item.built && (
                            <span className={styles.specChip}>
                              Built-up: <strong>{item.built}</strong>
                            </span>
                          )}
                        </div>
                      )}

                      <div className={styles.footer}>
                        <Link href={href} className={styles.viewLink}>
                          <span>{item.slug ? 'View project & 4 photos' : 'Enquire about this project'}</span>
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
