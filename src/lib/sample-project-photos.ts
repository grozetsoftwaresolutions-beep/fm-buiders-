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

export interface ClientSampleProject {
  id: string;
  title: string;
  summary: string;
  status: 'COMPLETED' | 'ONGOING' | 'PLANNED';
  locality: string;
  type: string;
  plot: string;
  built: string;
  coverSrc: string;
  coverAlt: string;
}

export const CLIENT_SAMPLE_PROJECTS: Record<'COMPLETED' | 'ONGOING' | 'PLANNED', ClientSampleProject[]> = {
  COMPLETED: [
    {
      id: 'sample-completed-1',
      title: 'Srinivasapuram Duplex Residence',
      summary: 'Turnkey 3BHK duplex home with double-height living area, teakwood main door and shaded sit-out.',
      status: 'COMPLETED',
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
      locality: 'Thanjavur',
      type: 'G+1 Residence',
      plot: '1,200 sq.ft',
      built: '1,850 sq.ft',
      coverSrc: '/images/planning.webp',
      coverAlt: 'Planned G+1 residence in Thanjavur',
    },
  ],
};
