import Link from 'next/link';
import { ArrowUpRight, CameraOff, MapPin } from 'lucide-react';
import type { Entry } from '@/lib/content';
import { publicImages } from '@/lib/media';
import { mediaSrc } from '@/lib/paths';
import { sampleProjectPhotos } from '@/lib/sample-project-photos';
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
  COMPLETED: [
    {
      id: 'sample-completed-1',
      title: 'Srinivasapuram Duplex Residence',
      summary: 'Turnkey 3BHK duplex home with double-height living area, teakwood main door and shaded sit-out.',
      status: 'COMPLETED',
      statusLabel: 'Completed',
      locality: 'Kumbakonam',
      type: 'Duplex Residence',
      plot: '1,800 sq.ft',
      built: '2,650 sq.ft',
      coverSrc: '/images/hero-villa-4.webp',
      coverAlt: 'Completed duplex residence in Kumbakonam',
    },
    {
      id: 'sample-completed-2',
      title: 'Medical College Road Villa',
      summary: 'Two-storey modern family villa with ventilated central courtyard and rainwater harvesting sump.',
      status: 'COMPLETED',
      statusLabel: 'Completed',
      locality: 'Thanjavur',
      type: 'Custom Villa',
      plot: '2,400 sq.ft',
      built: '3,100 sq.ft',
      coverSrc: '/images/hero-villa-5.webp',
      coverAlt: 'Completed two-storey family villa in Thanjavur',
    },
    {
      id: 'sample-completed-3',
      title: 'Papanasam Sloped-Roof Home',
      summary: 'Tropical sloped-roof residence with covered two-car parking, weather-shield exterior paint and garden lawn.',
      status: 'COMPLETED',
      statusLabel: 'Completed',
      locality: 'Papanasam',
      type: 'Independent Home',
      plot: '2,100 sq.ft',
      built: '2,250 sq.ft',
      coverSrc: '/images/hero-villa-6.webp',
      coverAlt: 'Completed sloped-roof home in Papanasam',
    },
    {
      id: 'sample-completed-4',
      title: 'Swamimalai Courtyard House',
      summary: 'Traditional-modern residence with Athangudi-inspired verandah tiles and cross-ventilated bedrooms.',
      status: 'COMPLETED',
      statusLabel: 'Completed',
      locality: 'Swamimalai',
      type: 'Courtyard Home',
      plot: '1,650 sq.ft',
      built: '1,950 sq.ft',
      coverSrc: '/images/construction/finished-house.webp',
      coverAlt: 'Completed courtyard house in Swamimalai',
    },
  ],
  ONGOING: [
    {
      id: 'sample-ongoing-1',
      title: 'Darasuram G+1 Family Home',
      summary: 'First-floor slab curing and brick masonry underway with in-house QA/QC structural supervision.',
      status: 'ONGOING',
      statusLabel: 'Ongoing',
      locality: 'Darasuram',
      type: 'G+1 Residence',
      plot: '1,500 sq.ft',
      built: '2,150 sq.ft',
      coverSrc: '/images/construction/site-structure.webp',
      coverAlt: 'Ongoing RCC structure in Darasuram',
    },
    {
      id: 'sample-ongoing-2',
      title: 'Mayiladuthurai Corner Villa',
      summary: 'Brickwork and concealed electrical/plumbing conduit stage progressing on schedule.',
      status: 'ONGOING',
      statusLabel: 'Ongoing',
      locality: 'Mayiladuthurai',
      type: 'Corner Villa',
      plot: '2,000 sq.ft',
      built: '2,700 sq.ft',
      coverSrc: '/images/construction/brickwork.webp',
      coverAlt: 'Ongoing brickwork stage in Mayiladuthurai',
    },
    {
      id: 'sample-ongoing-3',
      title: 'Mannargudi Premium Residence',
      summary: 'Interior wall putty, vitrified tile laying and teak joinery installation in progress.',
      status: 'ONGOING',
      statusLabel: 'Ongoing',
      locality: 'Mannargudi',
      type: 'Premium Home',
      plot: '1,800 sq.ft',
      built: '2,400 sq.ft',
      coverSrc: '/images/construction/finishes.webp',
      coverAlt: 'Ongoing interior finishing in Mannargudi',
    },
    {
      id: 'sample-ongoing-4',
      title: 'Aduthurai Courtyard Build',
      summary: 'Central courtyard framing and roof waterproofing inspection completed by site engineers.',
      status: 'ONGOING',
      statusLabel: 'Ongoing',
      locality: 'Aduthurai',
      type: 'Courtyard Villa',
      plot: '2,200 sq.ft',
      built: '2,550 sq.ft',
      coverSrc: '/images/construction/courtyard.webp',
      coverAlt: 'Ongoing courtyard residence in Aduthurai',
    },
  ],
  PLANNED: [
    {
      id: 'sample-planned-1',
      title: 'Natchiyarkoil 3BHK Elevation',
      summary: '3D elevation and structural working drawings finalized; soil testing and layout marking scheduled.',
      status: 'PLANNED',
      statusLabel: 'Planned',
      locality: 'Natchiyarkoil',
      type: 'Modern 3BHK',
      plot: '1,500 sq.ft',
      built: '1,900 sq.ft',
      coverSrc: '/images/services/elevation-design.webp',
      coverAlt: 'Planned 3BHK elevation in Natchiyarkoil',
    },
    {
      id: 'sample-planned-2',
      title: 'Thiruvidaimarudur Eco Villa',
      summary: 'Solar-ready roof, rainwater recharge pit and passive cooling plan approved for municipal permit.',
      status: 'PLANNED',
      statusLabel: 'Planned',
      locality: 'Thiruvidaimarudur',
      type: 'Eco Residence',
      plot: '2,400 sq.ft',
      built: '2,800 sq.ft',
      coverSrc: '/images/services/sustainable-construction.webp',
      coverAlt: 'Planned eco villa in Thiruvidaimarudur',
    },
    {
      id: 'sample-planned-3',
      title: 'Kumbakonam Bypass Commercial',
      summary: 'Ground + 2 retail and office complex in structural design and approval documentation stage.',
      status: 'PLANNED',
      statusLabel: 'Planned',
      locality: 'Kumbakonam',
      type: 'Commercial Build',
      plot: '3,000 sq.ft',
      built: '5,400 sq.ft',
      coverSrc: '/images/services/commercial-construction.webp',
      coverAlt: 'Planned commercial complex in Kumbakonam',
    },
    {
      id: 'sample-planned-4',
      title: 'Thanjavur New Housing Plot',
      summary: 'Architectural floor plan and BOQ estimate prepared for a compact two-storey family residence.',
      status: 'PLANNED',
      statusLabel: 'Planned',
      locality: 'Thanjavur',
      type: 'G+1 Residence',
      plot: '1,200 sq.ft',
      built: '1,850 sq.ft',
      coverSrc: '/images/planning.webp',
      coverAlt: 'Planned G+1 residence in Thanjavur',
    },
  ],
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

  const typeNeedle = type.trim().toLowerCase();
  const mobileGroups: MobileProjectGroup[] = mobileStatuses
    .map((cat) => {
      const realItems = items.filter((item) => item.published.status === cat).map(toMobileItem);
      const combined = [...realItems, ...MOBILE_SAMPLE_PROJECTS[cat]].slice(0, 4);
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
