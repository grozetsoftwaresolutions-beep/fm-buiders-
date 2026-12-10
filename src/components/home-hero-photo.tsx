'use client';

import { useEffect, useState } from 'react';
import { mediaSrc } from '@/lib/paths';
import type { PublicImage } from '@/lib/media';
import styles from './home-hero-photo.module.css';

export const desktopHero = '/images/home-panorama-hero.webp';
const desktopVariants = '/images/home-panorama-hero-1280.webp 1280w, ' + desktopHero + ' 1920w';
const mobileAvif = '/images/home-portrait-hero-640.avif 640w, /images/home-portrait-hero.avif 1024w';
const mobileVariants = '/images/home-portrait-hero-640.webp 640w, /images/home-portrait-hero.webp 1024w';

const extraSlides = [
  { src: '/images/hero-villa-4.webp', alt: 'Contemporary two-storey tropical residence with landscaped courtyard' },
  { src: '/images/hero-villa-5.webp', alt: 'Warmly lit tropical home surrounded by coconut palms at twilight' },
  { src: '/images/hero-villa-6.webp', alt: 'Modern tropical home with sloped roof and covered carport' },
  { src: '/images/hero-villa-7.webp', alt: 'Modern white stone two-storey villa illuminated at twilight' },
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
          <source media="(max-width: 740px)" type="image/avif" srcSet={mobileAvif} sizes="100vw" width={640} height={960} />
          <source media="(max-width: 740px)" type="image/webp" srcSet={mobileVariants} sizes="100vw" width={640} height={960} />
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
          </div>
        );
      })}

      <figcaption>
        <span className="hero-caption-desktop">{image?.caption || 'Architectural illustration'}</span>
        <span className="hero-caption-mobile">Architectural illustration</span>
      </figcaption>
    </figure>
  );
}
