import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ServicesMobileCarousel } from './services-mobile-carousel';
import styles from './services-showcase.module.css';

export interface ShowcaseService {
  slug: string;
  title: string;
  group: string;
  summary: string;
  deliverables: string[];
  inputs: string;
  process: string;
  coverSrc?: string;
}

export const servicePhotos: Record<string, { src: string; alt: string }> = {
  'architectural-planning': {
    src: '/images/planning.webp',
    alt: 'Architectural floor plans beside timber and stone material samples',
  },
  'elevation-design': {
    src: '/images/services/elevation-design.webp',
    alt: 'Contemporary architectural facade with clean proportions and glazing',
  },
  'estimation-budgeting': {
    src: '/images/home-process/planning.webp',
    alt: 'Detailed project planning and construction cost budgeting',
  },
  'building-plan-approval': {
    src: '/images/home-process/consultation.webp',
    alt: 'Engineer reviewing building approval drawings and project brief',
  },
  'structural-design': {
    src: '/images/construction/site-structure.webp',
    alt: 'Reinforced concrete columns and steel formwork at a construction site',
  },
  'total-contract': {
    src: '/images/construction/finished-house.webp',
    alt: 'Completed residential home with terracotta roof and landscaped garden',
  },
  'labour-contract': {
    src: '/images/construction/brickwork.webp',
    alt: 'Skilled masonry and brickwork execution on a residential site',
  },
  'commercial-construction': {
    src: '/images/services/commercial-construction.webp',
    alt: 'Modern commercial building architecture and structural facade',
  },
  'civil-engineering-consulting': {
    src: '/images/about-engineering-site.webp',
    alt: 'Civil engineers reviewing structural drawings on a building site',
  },
  'renovation-repairs': {
    src: '/images/home-process/quality.webp',
    alt: 'Site quality inspection and structural renovation review',
  },
  'interior-exterior-finishing': {
    src: '/images/construction/finishes.webp',
    alt: 'Timber, stone and surface finishing materials for a residential build',
  },
  'sustainable-construction': {
    src: '/images/services/sustainable-construction.webp',
    alt: 'Rooftop solar panels integrated on a residential house',
  },
};

const groupMeta: Record<string, { id: string; eyebrow: string; intro: string }> = {
  'Design & engineering': {
    id: 'design-engineering',
    eyebrow: 'Stage 01 · Plan Before You Build',
    intro: 'Start with plot-specific floor plans, 3D elevation direction, realistic cost budgets, permit guidance and structural engineering.',
  },
  Construction: {
    id: 'construction',
    eyebrow: 'Stage 02 · Site Execution',
    intro: 'Choose full turnkey material-and-labour delivery or supervised skilled labour contracts with milestone quality reviews.',
  },
  'Specialised services': {
    id: 'specialised-services',
    eyebrow: 'Stage 03 · Technical & Finishing',
    intro: 'Independent civil engineering advice, building upgrades, surface finishes and solar-ready sustainable design.',
  },
};

export interface CategoryOverride {
  title: string;
  eyebrow: string;
  intro: string;
}

export function ServicesShowcase({
  items,
  categoryOverrides,
}: {
  items: ShowcaseService[];
  categoryOverrides?: Record<string, CategoryOverride>;
}) {
  const groups = Array.from(new Set(items.map((s) => s.group)));
  let globalIndex = 0;

  return (
    <>
      <div className={styles.anchorBar}>
        <div className={`wrap ${styles.anchorRow}`}>
          <nav className={styles.pillGroup} aria-label="Service categories">
            {groups.map((group) => {
              const count = items.filter((s) => s.group === group).length;
              const id = groupMeta[group]?.id ?? group.toLowerCase().replace(/[^a-z0-9]+/g, '-');
              const displayTitle = categoryOverrides?.[group]?.title || group;
              return (
                <a key={group} href={`#${id}`} className={styles.anchorPill}>
                  <span>{displayTitle}</span>
                  <span className={styles.pillCount}>{count}</span>
                </a>
              );
            })}
          </nav>
          <div className={styles.trustStats}>
            <div className={styles.trustItem}><strong>10+ yrs</strong><span>Civil engineering</span></div>
            <div className={styles.trustItem}><strong>7-Stage</strong><span>Structured delivery</span></div>
            <div className={styles.trustItem}><strong>6-Mo</strong><span>Post-handover care</span></div>
          </div>
        </div>
      </div>

      {groups.map((group, groupIdx) => {
        const groupItems = items.filter((s) => s.group === group);
        const baseMeta = groupMeta[group] ?? {
          id: group.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          eyebrow: 'FM Builders Services',
          intro: '',
        };
        const override = categoryOverrides?.[group];
        const meta = {
          id: baseMeta.id,
          eyebrow: override?.eyebrow || baseMeta.eyebrow,
          intro: override?.intro !== undefined ? override.intro : baseMeta.intro,
        };
        const displayTitle = override?.title || group;

        return (
          <section
            key={group}
            id={meta.id}
            className={groupIdx % 2 ? `${styles.groupSection} ${styles.groupAlt}` : styles.groupSection}
          >
            <div className="wrap">
              <div className={styles.groupHead}>
                <div>
                  <p className={styles.eyebrow}>{meta.eyebrow}</p>
                  <h2 className={styles.groupTitle}>{displayTitle}</h2>
                  {meta.intro && <p className={styles.groupIntro}>{meta.intro}</p>}
                </div>
                <span className={styles.groupBadge}>{groupItems.length} services</span>
              </div>

              <ServicesMobileCarousel count={groupItems.length} direction={groupIdx % 2 === 1 ? 'ltr' : 'rtl'}>
                {groupItems.map((service) => {
                  globalIndex += 1;
                  const num = String(globalIndex).padStart(2, '0');
                  const photo = service.coverSrc
                    ? { src: service.coverSrc, alt: service.title }
                    : (servicePhotos[service.slug] ?? {
                        src: '/images/construction/site-structure.webp',
                        alt: service.title,
                      });

                  return (
                    <article
                      key={service.slug}
                      className={styles.card}
                      style={{ animationDelay: `${Math.min(globalIndex * 40, 320)}ms` }}
                    >
                      <div className={styles.cardMedia}>
                        {/* Bundled 960w service photos served directly from /images */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          className={styles.cardImg}
                          width={960}
                          height={600}
                          loading={globalIndex <= 3 ? 'eager' : 'lazy'}
                          decoding="async"
                        />
                        <div className={styles.mediaOverlay} />
                        <div className={styles.mediaMeta}>
                          <span className={styles.stepTag}>{num}</span>
                          <span className={styles.categoryTag}>{group}</span>
                        </div>
                      </div>

                      <div className={styles.cardBody}>
                        <h3 className={styles.cardTitle}>{service.title}</h3>
                        <p className={styles.cardSummary}>{service.summary}</p>

                        <div className={styles.cardActions}>
                          <Link href={`/services/${service.slug}`} className={styles.exploreLink}>
                            <span>Explore scope</span>
                            <ArrowRight size={15} aria-hidden="true" />
                          </Link>
                          <Link href={`/contact?service=${service.slug}`} className={styles.quoteBtn}>
                            Request quote
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </ServicesMobileCarousel>
            </div>
          </section>
        );
      })}
    </>
  );
}
