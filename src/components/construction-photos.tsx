const photos = {
  planning: {src:'/images/planning.webp',alt:'Architectural floor plans beside timber and stone samples',caption:'Drawings and material planning'},
  structure: {src:'/images/construction/site-structure.webp',alt:'Steel reinforcement and formwork at a concrete construction site',caption:'Reinforcement and concrete work'},
  brickwork: {src:'/images/construction/brickwork.webp',alt:'Brick masonry in progress on a building site',caption:'Masonry and wall construction'},
  inspection: {src:'/images/construction/inspection.webp',alt:'Civil engineering professionals reviewing drawings on a construction site',caption:'Site review and quality checks'},
  finishes: {src:'/images/construction/finishes.webp',alt:'Close-up of timber and stone finishes on a residential site',caption:'Materials and finishing details'},
  finishedHouse: {src:'/images/construction/finished-house.webp',alt:'White house with a dark tiled roof and palm trees in the front garden',caption:'Materials and finishing details'},
  courtyard: {src:'/images/construction/courtyard.webp',alt:'Contemporary South Indian home with a shaded, planted courtyard',caption:'Daylight, shade and ventilation'},
} as const;

type Photo = keyof typeof photos;
const stories = {
  home: {title:'From drawing board to building site', sequence:['structure','inspection','finishedHouse']},
  about: {title:'Engineering on site', sequence:['inspection','structure','brickwork']},
  design: {title:'Planning and detailing', sequence:['planning','courtyard','finishes']},
  structure: {title:'From drawings to structure', sequence:['structure','inspection','brickwork']},
  construction: {title:'How a build takes shape', sequence:['brickwork','structure','finishes']},
  finishes: {title:'Materials that shape a home', sequence:['finishes','courtyard','brickwork']},
  sustainability: {title:'Designing around light and shade', sequence:['courtyard','finishes','planning']},
  pricing: {title:'What goes into the build', sequence:['structure','brickwork','finishes']},
  calculator: {title:'Work stages to include in a budget', sequence:['structure','finishes','inspection']},
  projects: {title:'Construction stages and design inspiration', sequence:['courtyard','structure','finishes']},
  careers: {title:'Work on a construction site', sequence:['inspection','brickwork','structure']},
  areas: {title:'Building for the Delta District', sequence:['courtyard','brickwork','finishes']},
  contact: {title:'From your requirements to the site', sequence:['planning','inspection','structure']},
  reference: {title:'Construction illustrations', sequence:['structure','finishes','courtyard']},
} as const satisfies Record<string,{title:string;sequence:readonly Photo[]}>;

export type PhotoStory = keyof typeof stories;
const serviceStories: Partial<Record<string,PhotoStory>> = {
  'structural-design':'structure', 'total-contract':'construction', 'labour-contract':'construction',
  'commercial-construction':'construction', 'civil-engineering-consulting':'about',
  'renovation-repairs':'finishes', 'interior-exterior-finishing':'finishes',
  'sustainable-construction':'sustainability', 'estimation-budgeting':'calculator',
};

export function serviceStory(slug:string):PhotoStory {
  return serviceStories[slug]??'design';
}

export function ConstructionPhotos({story,compact=false}:{story:PhotoStory;compact?:boolean}) {
  const {title,sequence}=stories[story];
  return <section className={compact?'photo-story photo-story-compact':'section photo-story'} aria-label={title}>
    <div className="wrap">
      <div className="photo-story-heading">
        {story==='reference'?<h2>{title}</h2>:<><h2>{title}</h2><p>Illustrative construction imagery</p></>}
      </div>
      <div className="photo-story-grid">
        {sequence.map((key,index)=>{
          const photo=photos[key];
          return <figure key={key}>
            {/* Bundled variants are served directly to keep the gallery small. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} srcSet={photo.src.replace('.webp','-480.webp')+' 480w, '+photo.src+' 960w'}
              sizes={index===0?'(max-width: 560px) calc(100vw - 36px), 38vw':'(max-width: 560px) calc(50vw - 23px), 31vw'} alt={photo.alt} width={960} height={640} loading="lazy" decoding="async"/>
            <figcaption>{photo.caption}</figcaption>
          </figure>;
        })}
      </div>
    </div>
  </section>;
}
