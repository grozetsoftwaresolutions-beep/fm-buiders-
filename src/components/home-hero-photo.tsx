import {mediaSrc} from '@/lib/paths';
import type {PublicImage} from '@/lib/media';

export const desktopHero='/images/home-panorama-hero.webp';
const desktopVariants='/images/home-panorama-hero-1280.webp 1280w, '+desktopHero+' 1920w';
const mobileAvif='/images/home-portrait-hero-640.avif 640w, /images/home-portrait-hero.avif 1024w';
const mobileVariants='/images/home-portrait-hero-640.webp 640w, /images/home-portrait-hero.webp 1024w';

export function HomeHeroPhoto({image}:{image?:PublicImage}) {
  const src=image?mediaSrc(image.id,1200):desktopHero;
  const srcSet=image?[480,768,1200,1800].map(width=>mediaSrc(image.id,width)+' '+width+'w').join(', '):desktopVariants;
  return <figure className="hero-photo">
    <picture>
      <source media="(max-width: 740px)" type="image/avif" srcSet={mobileAvif} sizes="100vw" width={640} height={960}/>
      <source media="(max-width: 740px)" type="image/webp" srcSet={mobileVariants} sizes="100vw" width={640} height={960}/>
      <img src={src} srcSet={srcSet} sizes="100vw" fetchPriority="high"
        alt="Residential architecture" width={image?.width??1920} height={image?.height??800}/>
    </picture>
    <figcaption>
      <span className="hero-caption-desktop">{image?.caption||'Architectural illustration'}</span>
      <span className="hero-caption-mobile">Architectural illustration</span>
    </figcaption>
  </figure>;
}
