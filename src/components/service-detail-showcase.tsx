import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, CheckCircle2, ClipboardList, PhoneCall } from 'lucide-react';
import { servicePhotos } from './services-showcase';
import styles from './service-detail-showcase.module.css';

interface TopicGalleryItem {
  src: string;
  alt: string;
  caption: string;
}

interface TopicDetail {
  overview: string[];
  focusPoints: Array<{ title: string; detail: string }>;
  workflow: Array<{ title: string; detail: string }>;
  checklist: string[];
  gallery: TopicGalleryItem[];
}

const topicDetails: Record<string, TopicDetail> = {
  'architectural-planning': {
    overview: [
      'Good residential and commercial architecture starts long before excavation. We study your plot dimensions, road frontage, solar path, wind direction and setback requirements so every square foot serves daily life comfortably.',
      'Whether you need a compact 2BHK home or a multi-level residence, we balance room proportions, staircase placement, natural daylight, cross-ventilation and future expansion flexibility.',
    ],
    focusPoints: [
      { title: 'Site & Setback Study', detail: 'Plot orientation, road access, drainage slope and local authority setback norms.' },
      { title: 'Functional Zoning', detail: 'Clear separation between living, dining, kitchen utility and private bedrooms.' },
      { title: 'Daylight & Ventilation', detail: 'Window alignment, courtyard options and heat-gain control for Tamil Nadu climate.' },
      { title: 'Coordinated Drawings', detail: 'Plans aligned early with structural column grids and plumbing/electrical routing.' },
    ],
    workflow: [
      { title: 'Plot & Brief Discovery', detail: 'Review plot dimensions, family requirements, parking needs and budget target.' },
      { title: 'Concept Floor Plans', detail: 'Explore 2D layout options comparing circulation, room sizes and orientation.' },
      { title: 'Design Refinement', detail: 'Fine-tune openings, furniture layout, staircase geometry and utility zones.' },
      { title: 'Final Architectural Set', detail: 'Deliver coordinated working drawings ready for structural design and approvals.' },
    ],
    checklist: ['Plot survey / FMB sketch & dimensions', 'Road width & facing direction', 'Number of floors & bedrooms needed', 'Parking & setback preferences'],
    gallery: [
      { src: '/images/planning.webp', alt: 'Architectural floor plans and material samples', caption: 'Floor plan drafting & material coordination' },
      { src: '/images/home-process/planning.webp', alt: 'Design team reviewing layout plans', caption: 'Space planning & circulation review' },
      { src: '/images/construction/courtyard.webp', alt: 'Daylit residential courtyard home', caption: 'Daylight, shade & cross-ventilation' },
    ],
  },
  'elevation-design': {
    overview: [
      'Your building elevation defines its character, weather protection and street presence. We design facades that look balanced in real daylight—combining clean proportions, recessed balconies, sunshades and durable exterior materials.',
      'Instead of decorative clutter that increases maintenance, we select exterior textures, cladding, railings and glazing details that stay practical in heat and monsoon rain.',
    ],
    focusPoints: [
      { title: 'Proportion & Massing', detail: 'Balanced roof lines, projections, pergolas and balcony depths.' },
      { title: 'Weather-Ready Finishes', detail: 'Exterior paints, stone/tile cladding and shading overhangs suited to local climate.' },
      { title: 'Daylight & Privacy', detail: 'Thoughtful window placement, louvers and compound wall integration.' },
      { title: 'Constructible Detailing', detail: 'Elevation concepts coordinated directly with structural beams and slabs.' },
    ],
    workflow: [
      { title: 'Style & Reference Alignment', detail: 'Discuss contemporary, traditional or minimalist facade preferences.' },
      { title: 'Massing & 3D Views', detail: 'Develop front and corner perspective views matched to your floor plan.' },
      { title: 'Material & Colour Palette', detail: 'Select exterior textures, railings, gate style and lighting accents.' },
      { title: 'Working Elevation Drawings', detail: 'Provide dimensioned facade details for accurate site execution.' },
    ],
    checklist: ['Approved or draft floor plans', 'Preferred facade style references', 'Compound wall & gate requirements', 'Exterior material preferences'],
    gallery: [
      { src: '/images/services/elevation-design.webp', alt: 'Modern architectural facade and glazing', caption: 'Clean facade proportions & glazing' },
      { src: '/images/construction/finished-house.webp', alt: 'Completed residential elevation with tiled roof', caption: 'Balanced roofline & veranda detailing' },
      { src: '/images/construction/finishes.webp', alt: 'Exterior stone and timber finish palette', caption: 'Material & texture coordination' },
    ],
  },
  'estimation-budgeting': {
    overview: [
      'A clear budget prevents mid-project surprises. We translate your proposed built-up area, floor count, structural scope and finish tier into a transparent cost breakdown covering materials, labour and realistic timelines.',
      'As drawings mature from concept to working sets, we refine quantities and clarify inclusions, exclusions and prime-cost allowances so you can compare options with confidence.',
    ],
    focusPoints: [
      { title: 'Area-Based & Itemised Options', detail: 'Preliminary per-sq.ft estimates or detailed quantity take-offs from drawings.' },
      { title: 'Material Specification Clarity', detail: 'Steel, cement, brick/block, flooring, joinery and sanitary allowances.' },
      { title: 'Stage-Wise Cashflow', detail: 'Expected spend across foundation, superstructure, brickwork and finishing.' },
      { title: 'Scope & Exclusion Notes', detail: 'Clear separation of sump, septic tank, compound wall, EB/water & interiors.' },
    ],
    workflow: [
      { title: 'Scope & Area Audit', detail: 'Verify built-up area, headroom, portico, compound wall and site conditions.' },
      { title: 'Specification Selection', detail: 'Map structural and finishing material grades to your target budget.' },
      { title: 'Cost & Timeline Modelling', detail: 'Prepare an itemised estimate with assumptions and stage milestones.' },
      { title: 'Value Engineering', detail: 'Adjust finishes or structural spans where needed to hit budget goals.' },
    ],
    checklist: ['Proposed built-up area per floor', 'Draft floor plans (if available)', 'Preferred package or material tier', 'External works (sump, compound, gate)'],
    gallery: [
      { src: '/images/home-process/planning.webp', alt: 'Construction cost planning and drawings', caption: 'Built-up area & scope review' },
      { src: '/images/planning.webp', alt: 'Material samples and architectural plans', caption: 'Material grade & finish comparison' },
      { src: '/images/home-process/construction.webp', alt: 'Active residential construction stage', caption: 'Stage-wise milestone budgeting' },
    ],
  },
  'building-plan-approval': {
    overview: [
      'Navigating municipal, panchayat or DTCP building plan submissions requires accurate drawings, site measurements and complete documentation. We help you understand the submission path and prepare engineer-reviewed drawing sets.',
      'While the local authority grants final permission, early checklist verification avoids costly resubmissions and construction delays.',
    ],
    focusPoints: [
      { title: 'Authority Path Mapping', detail: 'Identify municipality, town panchayat or local body requirements early.' },
      { title: 'Setback & Coverage Check', detail: 'Verify FSI, plot coverage, road width and parking norms before finalising plans.' },
      { title: 'Submission Drawing Set', detail: 'Prepare key plan, site plan, floor plans, elevation and section drawings.' },
      { title: 'Clarification Support', detail: 'Address technical scrutiny queries raised during authority review.' },
    ],
    workflow: [
      { title: 'Jurisdiction & Plot Check', detail: 'Confirm local authority rules, road width and land classification.' },
      { title: 'Compliance Verification', detail: 'Check architectural layout against setback, height and coverage limits.' },
      { title: 'Approval Drawing Package', detail: 'Format drawings and engineering sign-off checklists for submission.' },
      { title: 'Scrutiny Follow-Up', detail: 'Support drawing revisions or clarifications until permit review concludes.' },
    ],
    checklist: ['Plot locality & local body name', 'Exact plot measurements & road width', 'Draft or proposed floor plan', 'Keep original deeds off public forms'],
    gallery: [
      { src: '/images/home-process/consultation.webp', alt: 'Project consultation and approval checklist', caption: 'Authority checklist & scope review' },
      { src: '/images/planning.webp', alt: 'Architectural drawings prepared for review', caption: 'Engineer-reviewed drawing sets' },
      { src: '/images/about-engineering-site.webp', alt: 'Engineers reviewing site drawings', caption: 'Site verification & coordination' },
    ],
  },
  'structural-design': {
    overview: [
      'Safe, economical structures depend on accurate load calculations and practical reinforcement detailing. Led by civil engineering expertise, we design foundations, columns, beams and slabs tailored to your soil conditions and building usage.',
      'Early coordination between architectural plans and structural framing eliminates awkward column projections inside rooms and keeps steel and concrete quantities optimal.',
    ],
    focusPoints: [
      { title: 'Foundation & Soil Alignment', detail: 'Footing sizing and depth matched to site soil strata and water table.' },
      { title: 'RCC Frame Optimisation', detail: 'Column grid, plinth beams, lintels and roof slab thickness engineered to IS codes.' },
      { title: 'Bar Bending & Detailing', detail: 'Clear reinforcement schedules, lap lengths, stirrup spacing and cover blocks.' },
      { title: 'Site Steel Checks', detail: 'Verification of bar diameters and reinforcement placement before concreting.' },
    ],
    workflow: [
      { title: 'Input & Soil Review', detail: 'Review architectural plans, storey height, future floors and soil report.' },
      { title: 'Structural Analysis', detail: 'Model dead, live and lateral loads to size structural members safely.' },
      { title: 'Working Structural Drawings', detail: 'Issue foundation, column, beam and slab reinforcement drawings.' },
      { title: 'Pre-Pour Coordination', detail: 'Support site teams with reinforcement clarifications before concrete pours.' },
    ],
    checklist: ['Architectural floor plans & sections', 'Soil test report (if available)', 'Number of current & future floors', 'Overhead tank / lift / terrace loads'],
    gallery: [
      { src: '/images/construction/site-structure.webp', alt: 'Steel reinforcement and concrete formwork', caption: 'Column & slab reinforcement detailing' },
      { src: '/images/construction/inspection.webp', alt: 'Civil engineers checking site drawings', caption: 'Pre-pour QA/QC inspection' },
      { src: '/images/about-engineering-site.webp', alt: 'Engineering blueprint review on site', caption: 'Structural & architectural coordination' },
    ],
  },
  'total-contract': {
    overview: [
      'Our turnkey Total Contract service gives you a single accountable partner from excavation to key handover. We coordinate materials, skilled trades, site supervision, quality checks and milestone schedules under one written agreement.',
      'You receive transparent stage updates, material brand verification and six months of post-completion maintenance support as outlined in our aftercare terms.',
    ],
    focusPoints: [
      { title: 'Single-Point Accountability', detail: 'Materials, labour, machinery and site coordination managed under one contract.' },
      { title: 'Verified Material Brands', detail: 'Agreed cement, steel, brick, plumbing, electrical and finishing specifications.' },
      { title: 'QA/QC Stage Inspections', detail: 'Formwork, reinforcement, concrete curing, waterproofing and plumb checks.' },
      { title: 'Post-Handover Support', detail: 'Structured handover checklist and 6-month maintenance support window.' },
    ],
    workflow: [
      { title: 'Scope & Spec Agreement', detail: 'Lock drawings, material brands, exclusions, payment stages and timeline.' },
      { title: 'Foundation & Structure', detail: 'Execute earthwork, footings, plinth, RCC frame and brickwork with QA checks.' },
      { title: 'MEP & Finishing Works', detail: 'Complete plastering, plumbing, electrical, waterproofing, tiling and painting.' },
      { title: 'Testing & Key Handover', detail: 'Inspect all systems, rectify snag items and hand over with aftercare support.' },
    ],
    checklist: ['Approved architectural & structural drawings', 'Target start month & completion timeline', 'Preferred package tier (material specs)', 'Site access & water/power availability'],
    gallery: [
      { src: '/images/construction/finished-house.webp', alt: 'Completed turnkey residential home', caption: 'Turnkey residential delivery' },
      { src: '/images/home-process/construction.webp', alt: 'Active building construction stage', caption: 'Managed site execution & curing' },
      { src: '/images/home-process/handover.webp', alt: 'Project completion and home handover', caption: 'Snag-checked key handover' },
    ],
  },
  'labour-contract': {
    overview: [
      'If you prefer to procure your own cement, steel, bricks and finishing materials, our Labour Contract provides experienced masonry, bar-bending, shuttering, plastering and finishing teams with clear site supervision.',
      'We define exact trade responsibilities, measurement rules, curing expectations and material-delivery lead times before work starts so site progress never stalls.',
    ],
    focusPoints: [
      { title: 'Skilled Trade Teams', detail: 'Experienced masons, bar benders, carpenters and plastering crews.' },
      { title: 'Clear Measurement Terms', detail: 'Agreed sq.ft / item-rate measurement basis before mobilisation.' },
      { title: 'Quality & Line-Level Control', detail: 'Plumb, right-angle, mortar ratio and curing discipline on site.' },
      { title: 'Material Schedule Support', detail: 'Advance indent lists so owner-supplied materials arrive on time.' },
    ],
    workflow: [
      { title: 'Drawing & Scope Review', detail: 'Identify which trades are included and what owner-supplied items are needed.' },
      { title: 'Rate & Responsibility Agreement', detail: 'Confirm labour rates, scaffolding/equipment scope and payment milestones.' },
      { title: 'Stage-Wise Execution', detail: 'Mobilise crews for structure, masonry, plastering and finishing stages.' },
      { title: 'Milestone Sign-Off', detail: 'Verify workmanship and measurements at each completed stage.' },
    ],
    checklist: ['Working architectural & structural drawings', 'List of owner-supplied materials & tools', 'Expected mobilisation date', 'Site water & temporary power status'],
    gallery: [
      { src: '/images/construction/brickwork.webp', alt: 'Brick masonry work in progress', caption: 'Skilled masonry & wall alignment' },
      { src: '/images/construction/site-structure.webp', alt: 'Reinforcement and formwork crew', caption: 'Shuttering & bar-bending teams' },
      { src: '/images/home-process/quality.webp', alt: 'Site quality and level check', caption: 'Milestone supervision & sign-off' },
    ],
  },
  'commercial-construction': {
    overview: [
      'Commercial spaces—retail showrooms, offices, clinics and mixed-use buildings—demand efficient column grids, higher live-load capacity, clear customer circulation and reliable utility routing.',
      'We coordinate structural engineering, facade durability, fire/safety circulation and fit-out interfaces so your commercial building is practical to operate and maintain.',
    ],
    focusPoints: [
      { title: 'Flexible Span Planning', detail: 'Column-free display or office zones engineered for commercial loads.' },
      { title: 'Utility & MEP Readiness', detail: 'Three-phase power, HVAC, signage, drainage and parking provisions.' },
      { title: 'Durable Facade & Flooring', detail: 'High-traffic flooring, glazing and low-maintenance exterior finishes.' },
      { title: 'Timeline Discipline', detail: 'Phased execution to help businesses open on schedule.' },
    ],
    workflow: [
      { title: 'Operational Brief', detail: 'Understand customer flow, floor loads, parking and service access.' },
      { title: 'Feasibility & Budget', detail: 'Align structural system, facade and MEP scope with commercial ROI.' },
      { title: 'Construction Execution', detail: 'Coordinate RCC frame, services rough-in and facade installation.' },
      { title: 'Commissioning & Handover', detail: 'Test utilities, safety access and finishes prior to fit-out.' },
    ],
    checklist: ['Business type & floor-wise usage', 'Site dimensions & main-road frontage', 'Parking, lift & power load needs', 'Target launch timeline'],
    gallery: [
      { src: '/images/services/commercial-construction.webp', alt: 'Modern commercial building exterior', caption: 'Commercial facade & structural span' },
      { src: '/images/construction/site-structure.webp', alt: 'Multi-storey RCC structural framing', caption: 'Heavy-duty RCC framing' },
      { src: '/images/construction/inspection.webp', alt: 'Engineers reviewing commercial drawings', caption: 'MEP & quality coordination' },
    ],
  },
  'civil-engineering-consulting': {
    overview: [
      'Need an independent technical opinion before buying a plot, modifying an existing slab, resolving dampness or checking contractor work? Our Civil Engineering Consulting service gives you clear, engineer-led answers.',
      'Led by B.E. Civil Engineering and QA/QC experience, we assess structural feasibility, construction quality, crack causes and cost-effective technical options.',
    ],
    focusPoints: [
      { title: 'Pre-Construction Feasibility', detail: 'Plot suitability, soil/drainage observations and extension feasibility.' },
      { title: 'QA/QC & Workmanship Audits', detail: 'Independent checks on reinforcement, concrete, masonry and finishes.' },
      { title: 'Structural Diagnostics', detail: 'Assess cracks, dampness, settlement or slab deflection before repairs.' },
      { title: 'Actionable Recommendations', detail: 'Clear written next steps so you can proceed safely.' },
    ],
    workflow: [
      { title: 'Question & Document Review', detail: 'Share your technical concern, photos, drawings or existing reports.' },
      { title: 'Site Assessment (If Needed)', detail: 'Inspect site conditions, structural members and visible distress.' },
      { title: 'Engineering Evaluation', detail: 'Analyse root causes, safety margins and practical options.' },
      { title: 'Advisory Summary', detail: 'Deliver clear recommendations and scope guidance for next steps.' },
    ],
    checklist: ['Clear description of the technical question', 'Site location & building age', 'Existing drawings or photos', 'Urgency or upcoming work milestone'],
    gallery: [
      { src: '/images/about-engineering-site.webp', alt: 'Civil engineers reviewing site plans', caption: 'On-site engineering evaluation' },
      { src: '/images/construction/inspection.webp', alt: 'QA/QC inspection on site', caption: 'Quality & structural audit' },
      { src: '/images/home-process/survey.webp', alt: 'Site survey and measurement check', caption: 'Feasibility & site diagnostics' },
    ],
  },
  'renovation-repairs': {
    overview: [
      'Upgrading an older home or repairing structural wear requires careful diagnosis before breaking walls. We inspect existing columns, beams, roofs, waterproofing and plumbing lines to recommend safe, lasting repairs.',
      'From dampness and terrace waterproofing to room extensions, kitchen remodelling and facade refreshes, we scope work clearly so occupied or vacant properties are upgraded cleanly.',
    ],
    focusPoints: [
      { title: 'Condition Assessment', detail: 'Check spalling concrete, hairline vs structural cracks and moisture paths.' },
      { title: 'Waterproofing & Roof Care', detail: 'Terrace, sunken slab, bathroom and exterior wall leak rectification.' },
      { title: 'Layout & Floor Extensions', detail: 'Safe wall alterations, lintel support and additional room planning.' },
      { title: 'Clean Phased Execution', detail: 'Minimise disruption with sequenced demolition, repair and finishing.' },
    ],
    workflow: [
      { title: 'Site Inspection', detail: 'Assess visible issues, structural capacity and utility routing.' },
      { title: 'Repair & Upgrade Options', detail: 'Compare essential strengthening works against aesthetic upgrades.' },
      { title: 'Scoped Renovation Quote', detail: 'Agree itemised scope, contingencies and timeline.' },
      { title: 'Repair & Refinishing', detail: 'Execute strengthening, waterproofing, plastering and painting.' },
    ],
    checklist: ['Building age & construction type', 'Photos of cracks, leaks or areas to upgrade', 'Whether the home is occupied', 'Desired layout or finish changes'],
    gallery: [
      { src: '/images/home-process/quality.webp', alt: 'Inspection of existing building finishes', caption: 'Existing condition & quality check' },
      { src: '/images/construction/brickwork.webp', alt: 'Masonry repair and wall reconstruction', caption: 'Masonry & structural repairs' },
      { src: '/images/construction/finishes.webp', alt: 'Refreshed interior and surface finishes', caption: 'Waterproofing & surface renewal' },
    ],
  },
  'interior-exterior-finishing': {
    overview: [
      'Finishes are what you see and touch every day. We help you coordinate flooring, wall tiling, woodwork, ceiling details, exterior textures, waterproofing and paint systems around durability and easy upkeep.',
      'By aligning surface preparation, electrical points and joinery tolerances early, finishes look crisp and stay trouble-free.',
    ],
    focusPoints: [
      { title: 'Flooring & Wall Cladding', detail: 'Vitrified, granite, natural stone and anti-skid wet-area tile layouts.' },
      { title: 'Doors, Windows & Joinery', detail: 'Teak/engineered frames, UPVC/aluminium windows and hardware alignment.' },
      { title: 'Putty, Primer & Paint Systems', detail: 'Interior emulsions and weather-resistant exterior coatings.' },
      { title: 'Lighting & Fixture Coordination', detail: 'Clean alignment of switches, false ceilings, sanitaryware and fittings.' },
    ],
    workflow: [
      { title: 'Surface & Readiness Check', detail: 'Inspect plastering levels, dampness and MEP rough-in completion.' },
      { title: 'Material & Finish Selection', detail: 'Finalise tile sizes, stone trims, paint shades and hardware.' },
      { title: 'Sequenced Installation', detail: 'Execute tiling, carpentry, painting and fixture fitting in clean order.' },
      { title: 'Final Detailing Review', detail: 'Check joints, grouting, polish and paint finish under daylight.' },
    ],
    checklist: ['Current site stage (plastered / bare shell)', 'Rooms or exterior elevations in scope', 'Reference photos of preferred finishes', 'Whether materials are owner-supplied'],
    gallery: [
      { src: '/images/construction/finishes.webp', alt: 'Timber and stone finish materials', caption: 'Curated timber, stone & tile finishes' },
      { src: '/images/construction/finished-house.webp', alt: 'Crisp exterior paint and roof finish', caption: 'Weather-ready exterior finishing' },
      { src: '/images/construction/courtyard.webp', alt: 'Finished courtyard living space', caption: 'Indoor-outdoor finish harmony' },
    ],
  },
  'sustainable-construction': {
    overview: [
      'Energy-conscious building design lowers cooling bills and improves everyday comfort without gimmicks. We plan roof insulation, shaded openings, cross-ventilation, rainwater harvesting and solar-ready conduits while design choices are still open.',
      'Addressing orientation and solar routing at the drawing stage costs far less than retrofitting after handover.',
    ],
    focusPoints: [
      { title: 'Passive Cooling & Shading', detail: 'Sun-breaker overhangs, courtyard airflow and reduced west-wall heat gain.' },
      { title: 'Solar-Ready Infrastructure', detail: 'Shadow-free roof zoning, conduit routing and inverter space planning.' },
      { title: 'Water Conservation', detail: 'Roof rainwater harvesting, recharge pits and greywater-ready plumbing.' },
      { title: 'Low-Energy Materials', detail: 'Cool-roof tiles, AAC/fly-ash blocks and daylight-maximising windows.' },
    ],
    workflow: [
      { title: 'Orientation & Climate Audit', detail: 'Evaluate sun path, prevailing breeze and roof area on your plot.' },
      { title: 'Passive Design Integration', detail: 'Incorporate shading, ventilation shafts and cool-roof specifications.' },
      { title: 'Solar & Water Provisioning', detail: 'Reserve structural support, conduits and recharge pit locations.' },
      { title: 'Specialist Coordination', detail: 'Align solar or rainwater vendors cleanly with construction milestones.' },
    ],
    checklist: ['Plot facing & surrounding building heights', 'Target solar kW or backup goals', 'Interest in rainwater harvesting', 'Roof usage preferences (terrace garden / utility)'],
    gallery: [
      { src: '/images/services/sustainable-construction.webp', alt: 'Rooftop solar panels on residential home', caption: 'Rooftop solar integration planning' },
      { src: '/images/construction/courtyard.webp', alt: 'Shaded ventilated courtyard home', caption: 'Passive cooling & natural daylight' },
      { src: '/images/planning.webp', alt: 'Sustainable material and layout planning', caption: 'Climate-responsive material selection' },
    ],
  },
};

export function ServiceDetailShowcase({
  service,
  commercial,
  children,
}: {
  service: {
    slug: string;
    title: string;
    group: string;
    summary: string;
    deliverables: string[];
    inputs: string;
    process: string;
  };
  commercial: boolean;
  children?: ReactNode;
}) {
  const heroPhoto = servicePhotos[service.slug] ?? {
    src: '/images/construction/site-structure.webp',
    alt: service.title,
  };
  const detail = topicDetails[service.slug] ?? {
    overview: [service.summary, service.process],
    focusPoints: service.deliverables.map((d) => ({ title: d, detail: 'Scoped and agreed before execution begins.' })),
    workflow: [
      { title: 'Requirement Review', detail: service.inputs },
      { title: 'Scope & Proposal', detail: service.process },
    ],
    checklist: [service.inputs],
    gallery: [
      { src: heroPhoto.src, alt: heroPhoto.alt, caption: service.title },
      { src: '/images/construction/inspection.webp', alt: 'Quality check on site', caption: 'Site review & quality assurance' },
      { src: '/images/home-process/handover.webp', alt: 'Completed handover', caption: 'Structured delivery & handover' },
    ],
  };

  return (
    <>
      <section className={styles.heroBand}>
        <div className={`wrap ${styles.heroGrid}`}>
          <div>
            <nav className={styles.breadcrumb} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/services">Services</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{service.title}</span>
            </nav>
            <span className={styles.groupPill}>{service.group}</span>
            <h1 className={styles.heroTitle}>{service.title}</h1>
            <p className={styles.heroSummary}>{service.summary}</p>
            <div className={styles.heroActions}>
              <Link href={`/contact?service=${service.slug}`} className={styles.primaryCta}>
                <PhoneCall size={16} aria-hidden="true" />
                <span>Request a quote</span>
              </Link>
            </div>
          </div>
          <div className={styles.heroMedia}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroPhoto.src} alt={heroPhoto.alt} className={styles.heroImg} width={960} height={600} />
          </div>
        </div>
      </section>

      <section className={styles.gallerySection} aria-label={`${service.title} visual highlights`}>
        <div className="wrap">
          <p className={styles.sectionEyebrow}>Visual Scope</p>
          <h2 className={styles.sectionHeading}>How {service.title.toLowerCase()} looks in practice</h2>
          <div className={styles.photoStrip}>
            {detail.gallery.map((item, idx) => (
              <figure key={item.caption} className={styles.photoCard} style={{ animationDelay: `${idx * 70}ms` }}>
                <div className={styles.photoWrap}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.src}
                    alt={item.alt}
                    className={styles.photoImg}
                    width={960}
                    height={600}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                </div>
                <figcaption className={styles.photoCaption}>{item.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.detailSection}>
        <div className={`wrap ${styles.detailGrid}`}>
          <div className={styles.mainColumn}>
            <div className={styles.proseCard}>
              <p className={styles.sectionEyebrow}>Overview &amp; Scope</p>
              <h2>What this service covers</h2>
              {detail.overview.map((para) => (
                <p key={para}>{para}</p>
              ))}
              <p>{service.process}</p>
              {children}
            </div>

            <div className={styles.proseCard}>
              <p className={styles.sectionEyebrow}>Deliverables &amp; Focus Areas</p>
              <h2>What we deliver</h2>
              <div className={styles.deliverGrid}>
                {detail.focusPoints.map((pt) => (
                  <div key={pt.title} className={styles.deliverItem}>
                    <CheckCircle2 size={18} className={styles.deliverIcon} aria-hidden="true" />
                    <div>
                      <strong>{pt.title}</strong>
                      <span>{pt.detail}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.proseCard}>
              <p className={styles.sectionEyebrow}>Step-by-Step Execution</p>
              <h2>How we work through {service.title.toLowerCase()}</h2>
              <div className={styles.stepsGrid}>
                {detail.workflow.map((step, idx) => (
                  <div key={step.title} className={styles.stepBox}>
                    <span className={styles.stepBadge}>0{idx + 1}</span>
                    <h3>{step.title}</h3>
                    <p>{step.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className={styles.sideColumn}>
            <div className={styles.sidePanel}>
              <p className={styles.sectionEyebrow}>Preparation Checklist</p>
              <h2>What to bring</h2>
              <p>{service.inputs}</p>
              <ul className={styles.checkList}>
                {detail.checklist.map((item) => (
                  <li key={item}>
                    <ClipboardList size={16} className={styles.deliverIcon} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link href={`/contact?service=${service.slug}`} className={styles.sideBtn}>
                <span>Discuss {service.title}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="/services" className={styles.sideLink}>
                <ArrowRight size={14} aria-hidden="true" />
                <span>View all {commercial ? '12' : '11'} services</span>
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
