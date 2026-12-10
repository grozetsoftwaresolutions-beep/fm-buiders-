export interface SampleProjectPhoto {
  src: string;
  alt: string;
  caption: string;
}

export const sampleProjectPhotos: Record<string, { src: string; alt: string; gallery: SampleProjectPhoto[] }> = {
  'kumbakonam-courtyard-residence': {
    src: '/images/hero-villa-4.webp',
    alt: 'Contemporary two-storey residence with wooden louvers and landscaped courtyard',
    gallery: [
      {
        src: '/images/hero-villa-4.webp',
        alt: 'Front elevation with wooden louvers and covered garage',
        caption: 'Front elevation & landscaped courtyard',
      },
      {
        src: '/images/construction/courtyard.webp',
        alt: 'Shaded central courtyard with natural ventilation',
        caption: 'Shaded central courtyard & veranda',
      },
      {
        src: '/images/construction/finishes.webp',
        alt: 'Timber and natural stone finishing details',
        caption: 'Timber & stone finishing details',
      },
      {
        src: '/images/construction/site-structure.webp',
        alt: 'RCC structural frame during construction',
        caption: 'RCC structural frame stage',
      },
    ],
  },
  'thanjavur-two-storey-home': {
    src: '/images/hero-villa-5.webp',
    alt: 'Warmly lit tropical two-storey family home surrounded by palm trees',
    gallery: [
      {
        src: '/images/hero-villa-5.webp',
        alt: 'Evening view of the two-storey family residence',
        caption: 'Evening exterior & garden setback',
      },
      {
        src: '/images/services/elevation-design.webp',
        alt: 'Modern facade proportions and full-height glazing',
        caption: 'Facade glazing & sun-shading',
      },
      {
        src: '/images/construction/brickwork.webp',
        alt: 'Brick masonry and wall construction stage',
        caption: 'Masonry & wall alignment',
      },
      {
        src: '/images/about-engineering-site.webp',
        alt: 'Engineers reviewing drawings on site',
        caption: 'On-site engineering & QA/QC review',
      },
    ],
  },
  'papanasam-modern-elevation': {
    src: '/images/hero-villa-6.webp',
    alt: 'Modern sloped-roof residence with covered carport and garden lawn',
    gallery: [
      {
        src: '/images/hero-villa-6.webp',
        alt: 'Sloped-roof residence with covered two-car carport',
        caption: 'Main elevation & covered carport',
      },
      {
        src: '/images/construction/finished-house.webp',
        alt: 'Completed exterior plaster and roof detailing',
        caption: 'Exterior plaster & roof detailing',
      },
      {
        src: '/images/services/sustainable-construction.webp',
        alt: 'Solar-ready roof and energy-conscious planning',
        caption: 'Solar & ventilation provisions',
      },
      {
        src: '/images/planning.webp',
        alt: 'Architectural floor plans and material samples',
        caption: 'Architectural planning & finishes',
      },
    ],
  },
};
