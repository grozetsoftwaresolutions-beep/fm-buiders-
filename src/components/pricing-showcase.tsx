'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, Calculator, CheckCircle2, ChevronDown, House, Package } from 'lucide-react';
import { inr, tierUpperFloorRatePaise, type Catalog } from '@/lib/estimate';
import styles from './pricing-showcase.module.css';

const tierMeta: Record<string, { badge: string; highlights: string[]; featured?: boolean }> = {
  standard: {
    badge: 'Practical Build',
    featured: true,
    highlights: [
      'Durable everyday structural & finishing materials',
      'Straightforward, low-maintenance fixture budget',
      'Stage-wise site quality & curing checks',
    ],
  },
  premium: {
    badge: 'Most Popular',
    highlights: [
      'Upgraded flooring & refined interior detailing',
      'Wider choice of kitchen & bathroom fixtures',
      'Balanced specification for modern family homes',
    ],
  },
};

const tierIcons = new Map([
  ['standard', House],
  ['premium', Building2],
]);

export function PricingShowcase({ config }: { config: Catalog }) {
  const tiers = config.tiers.filter((t) => t.unit === 'area' && t.id !== 'luxury');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [calcClicked, setCalcClicked] = useState(false);

  return (
    <section className={styles.section} aria-labelledby="pricing-tiers-heading">
      <div className="wrap">
        <div className={styles.introRow}>
          <div>
            <p className={styles.eyebrow}>Residential Construction Packages</p>
            <h2 id="pricing-tiers-heading" className={styles.heading}>Choose a specification tier to estimate</h2>
            <p className={styles.subtext}>
              Compare our Standard and Premium planning tiers, then calculate a floor-by-floor estimate for your plot.
            </p>
          </div>
          <Link
            href="/cost-calculator"
            className={`${styles.calcPill} ${calcClicked ? '' : styles.calcPillShake}`}
            onClick={() => setCalcClicked(true)}
          >
            <Calculator size={16} aria-hidden="true" />
            <span>Open cost calculator</span>
          </Link>
        </div>

        <div className={styles.grid}>
          {tiers.map((tier, idx) => {
            const Icon = tierIcons.get(tier.id) ?? Package;
            const meta = tierMeta[tier.id];
            const isStandard = tier.id === 'standard';
            const isPremium = tier.id === 'premium';
            const cardClass = isStandard
              ? `${styles.card} ${styles.featured}`
              : isPremium
                ? `${styles.card} ${styles.luxury}`
                : styles.card;
            const bullets = tier.includes.length > 0 ? tier.includes : (meta?.highlights ?? []);
            const upperRate = tier.ratePaise !== null ? tierUpperFloorRatePaise(tier) : null;
            const specRows = config.specs.filter((s) => Boolean(tier.specs[s.id]?.trim()));
            const isExpanded = expandedId === tier.id;

            return (
              <article
                key={tier.id}
                className={`${cardClass} ${styles.clickableCard}`}
                style={{ animationDelay: `${idx * 90}ms` }}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('a, button')) return;
                  if (specRows.length > 0) setExpandedId(isExpanded ? null : tier.id);
                }}
              >
                <div className={styles.cardTop}>
                  <span className={styles.iconWrap} aria-hidden="true">
                    <Icon size={23} />
                  </span>
                  {meta?.badge && <span className={styles.badge}>{meta.badge}</span>}
                </div>

                <h3 className={styles.tierName}>{tier.name}</h3>
                <div className={styles.rateRow}>
                  <div className={styles.rateMain}>
                    <span className={styles.rateValue}>
                      {tier.ratePaise === null ? 'Custom quote' : inr(tier.ratePaise)}
                    </span>
                    {tier.ratePaise !== null && (
                      <span className={styles.rateUnit}>
                        / sq.ft{upperRate !== null ? ' (Ground floor)' : ''}
                      </span>
                    )}
                  </div>
                  {upperRate !== null && (
                    <div className={styles.upperRate}>
                      <strong>{inr(upperRate)}</strong> <span>/ sq.ft (1st, 2nd &amp; 3rd floors)</span>
                    </div>
                  )}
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

                {specRows.length > 0 && (
                  <>
                    <button
                      type="button"
                      className={styles.specToggle}
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedId(isExpanded ? null : tier.id)}
                    >
                      <span>{isExpanded ? 'Hide material specifications' : 'View material specifications'}</span>
                      <ChevronDown
                        size={16}
                        className={`${styles.specChevron} ${isExpanded ? styles.specChevronOpen : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isExpanded && (
                      <dl className={styles.specList}>
                        {specRows.map((spec) => (
                          <div key={spec.id} className={styles.specItem}>
                            <dt>{spec.name}</dt>
                            <dd>{tier.specs[spec.id]}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </>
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
