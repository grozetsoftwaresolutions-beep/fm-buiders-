'use client';

import { useEffect, useState } from 'react';
import { mediaSrc } from '@/lib/paths';
import type { PublicImage } from '@/lib/media';
import styles from './home-hero-photo.module.css';

export const desktopHero = '/images/home-panorama-hero.webp';
const desktopVariants = '/images/home-panorama-hero-1280.webp 1280w, ' + desktopHero + ' 1920w';
const mobileHeroFirst = '/images/hero-mobile-1.jpg';

const extraSlides = [
  { src: '/images/hero-villa-4.webp', mobileSrc: '/images/hero-mobile-2.jpg', alt: 'Contemporary two-storey tropical residence with landscaped courtyard' },
  { src: '/images/hero-villa-5.webp', mobileSrc: '/images/hero-mobile-3.jpg', alt: 'Warmly lit tropical home surrounded by coconut palms at twilight' },
  { src: '/images/hero-villa-6.webp', mobileSrc: '/images/hero-mobile-4.jpg', alt: 'Modern tropical home with sloped roof and covered carport' },
  { src: '/images/hero-villa-7.webp', mobileSrc: '/images/hero-mobile-1.jpg', alt: 'Modern white stone two-storey villa illuminated at twilight' },
];

export function HomeHeroPhoto({ image }: { image?: PublicImage }) {
  const [active, setActive] = useState(0);
  const firstSrc = image ? mediaSrc(image.id, 1200) : desktopHero;
  const firstSrcSet = image
    ? [480, 768, 1200, 1800].map((width) => mediaSrc(image.id, width) + ' ' + width + 'w').join(', ')
    : desktopVariants;

  const totalSlides = 1 + extraSlides.length;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive((prev) => (prev + 1) % totalSlides);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [totalSlides]);

  return (
    <figure className="hero-photo">
      <div className={active === 0 ? `${styles.slide} ${styles.slideActive}` : styles.slide}>
        <picture>
          <source media="(max-width: 740px)" srcSet={mobileHeroFirst} sizes="100vw" />
          <img
            src={firstSrc}
            srcSet={firstSrcSet}
            sizes="100vw"
            fetchPriority="high"
            alt="Residential architecture"
            width={image?.width ?? 1920}
            height={image?.height ?? 800}
          />
        </picture>
      </div>

      {extraSlides.map((slide, idx) => {
        const slideIndex = idx + 1;
        return (
          <div
            key={slide.src}
            className={active === slideIndex ? `${styles.slide} ${styles.slideActive}` : styles.slide}
            aria-hidden={active !== slideIndex}
          >
            <picture>
              <source media="(max-width: 740px)" srcSet={slide.mobileSrc} sizes="100vw" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slide.src}
                sizes="100vw"
              alt={slide.alt}
              width={1920}
              height={800}
              loading="eager"
              decoding="async"
            />
            </picture>
          </div>
        );
      })}
    </figure>
  );
}
