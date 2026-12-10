import Link from 'next/link';
import { ArrowRight, Building2, Calculator, CheckCircle2, Crown, House, Package } from 'lucide-react';
import { inr, type Catalog } from '@/lib/estimate';
import styles from './pricing-showcase.module.css';

const tierMeta: Record<string, { badge: string; highlights: string[]; featured?: boolean }> = {
  standard: {
    badge: 'Practical Build',
    highlights: [
      'Durable everyday structural & finishing materials',
      'Straightforward, low-maintenance fixture budget',
      'Stage-wise site quality & curing checks',
    ],
  },
  premium: {
    badge: 'Most Popular',
    featured: true,
    highlights: [
      'Upgraded flooring & refined interior detailing',
      'Wider choice of kitchen & bathroom fixtures',
      'Balanced specification for modern family homes',
    ],
  },
  luxury: {
    badge: 'Tailored Finish',
    highlights: [
      'Distinctive architectural & surface materials',
      'Custom detailing & high-end sanitary/joinery fixtures',
      'Dedicated design & specification coordination',
    ],
  },
};

const tierIcons = new Map([
  ['standard', House],
  ['premium', Building2],
  ['luxury', Crown],
]);

export function PricingShowcase({ config }: { config: Catalog }) {
  const tiers = config.tiers.filter((t) => t.unit === 'area');

  return (
    <section className={styles.section} aria-labelledby="pricing-tiers-heading">
      <div className="wrap">
        <div className={styles.introRow}>
          <div>
            <p className={styles.eyebrow}>Residential Construction Packages</p>
            <h2 id="pricing-tiers-heading" className={styles.heading}>Choose a specification tier to estimate</h2>
            <p className={styles.subtext}>
              Compare our Standard, Premium and Luxury planning tiers, then calculate a floor-by-floor estimate for your plot.
            </p>
          </div>
          <Link href="/cost-calculator" className={styles.calcPill}>
            <Calculator size={16} aria-hidden="true" />
            <span>Open cost calculator</span>
          </Link>
        </div>

        <div className={styles.grid}>
          {tiers.map((tier, idx) => {
            const Icon = tierIcons.get(tier.id) ?? Package;
            const meta = tierMeta[tier.id];
            const isFeatured = Boolean(meta?.featured);
            const isLuxury = tier.id === 'luxury';
            const cardClass = isFeatured
              ? `${styles.card} ${styles.featured}`
              : isLuxury
                ? `${styles.card} ${styles.luxury}`
                : styles.card;
            const bullets = tier.includes.length > 0 ? tier.includes : (meta?.highlights ?? []);

            return (
              <article
                key={tier.id}
                className={cardClass}
                style={{ animationDelay: `${idx * 90}ms` }}
              >
                <div className={styles.cardTop}>
                  <span className={styles.iconWrap} aria-hidden="true">
                    <Icon size={23} />
                  </span>
                  {meta?.badge && <span className={styles.badge}>{meta.badge}</span>}
                </div>

                <h3 className={styles.tierName}>{tier.name}</h3>
                <div className={styles.rateRow}>
                  <span className={styles.rateValue}>
                    {tier.ratePaise === null ? 'Custom quote' : inr(tier.ratePaise)}
                  </span>
                  {tier.ratePaise !== null && <span className={styles.rateUnit}>/ sq.ft</span>}
                </div>

                <p className={styles.description}>{tier.description}</p>

                {bullets.length > 0 && (
                  <ul className={styles.features}>
                    {bullets.map((item) => (
                      <li key={item}>
                        <CheckCircle2 size={16} className={styles.checkIcon} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className={styles.actions}>
                  <Link href={`/cost-calculator?tier=${tier.id}`} className={styles.primaryBtn}>
                    <span>Estimate with {tier.name}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link href={`/contact?service=total-contract`} className={styles.secondaryBtn}>
                    Request a detailed quote
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <p className={styles.disclaimer}>{config.disclaimer}</p>
      </div>
    </section>
  );
}
