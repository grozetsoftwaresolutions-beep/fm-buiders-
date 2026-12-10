const rows = [
  ['architectural-planning','Architectural planning','Design & engineering','Floor plans shaped around your plot, daily routines and future needs.','Plot and requirement review|Architectural layouts and plans tailored to the brief|Drawings coordinated with the project brief','Bring the plot dimensions, orientation and a list of rooms or spaces you need.','We review the site and brief, explore layouts, then agree which drawings belong in your design package.','Will a floor plan include construction?','Design and site execution are scoped separately. We can discuss either a design brief or a full construction contract.'],
  ['elevation-design','Elevation design','Design & engineering','See how proportions, materials and openings can come together before the façade is built.','Front elevation concepts|Material and finish direction|Agreed visualisations','Bring your layout and references for finishes, privacy and daylight.','We develop a façade direction alongside the floor plan and review material options with you.','Can I request views from more than one side?','Tell us which sides need design attention so the quote can specify the views and revisions.'],
  ['estimation-budgeting','Estimation & budgeting','Design & engineering','Set a working budget from the proposed built-up area, materials and construction scope.','Area and scope review|Cost estimates for materials, labour and time|Itemised project budgeting where agreed','Bring your planned areas, drawings and any material preferences.','We review what is in scope, document assumptions and refine the estimate as drawings and specifications develop.','Is a preliminary estimate a bill of quantities?','A bill of quantities requires detailed drawings, measured items and a defined scope.'],
  ['building-plan-approval','Building plan approval','Design & engineering','Understand the likely submission path and who is responsible at each step.','Local authority and scope review|Engineer-reviewed submission checklist|Coordination and clarification support','Know your locality and plot details. Keep private ownership documents off enquiry forms.','We identify the relevant authority with you, review the applicable checklist and discuss assistance with submissions or clarification.','Can FM Builders guarantee a permit?','The relevant authority decides whether to grant permission. We can explain what assistance is available.'],
  ['structural-design','Structural design','Design & engineering','Engineer-led structural design based on site conditions and how the building will be used.','Site and soil input review|Structural analysis for stability and safety|Design drawings and details coordinated with the applicable engineering standards','Share architectural drawings, site constraints and soil information when available.','We review engineering inputs, agree the design scope and coordinate details with the building plan.','When should structural design start?','Discuss it while the architectural layout is being developed so the disciplines can coordinate early.'],
  ['total-contract','Total contract','Construction','Coordinate materials, labour and construction through one agreed scope.','Construction planning|Agreed materials and labour|Project timelines, resources and site coordination|Quality and safety checks|Handover and post-construction support','Bring the drawings, project brief, site details and desired construction timeline.','We agree specifications and responsibilities before scheduling construction, quality reviews and handover.','What is included in a total contract?','Your written scope defines specifications, exclusions, handover requirements and any support arrangement.'],
  ['labour-contract','Labour contract','Construction','Arrange skilled labour and clarify who supplies materials and supervises the site.','Skilled labour for the agreed trades|Responsibility and supervision review|Milestone and measurement terms','Bring the drawings, expected site dates and a list of materials or equipment you will supply.','We define the trades, site responsibilities and measurement basis before agreeing a labour quote.','Who supplies materials?','Material procurement and delivery responsibilities are agreed for each contract.'],
  ['civil-engineering-consulting','Civil engineering consulting','Specialised services','Get technical input before committing to a design, repair or construction scope.','Advice on civil, structural and technical questions|Feasibility studies and risk assessment|Options and next steps','Describe your decision, location and any drawings or existing reports.','We review the question and agree whether available information or a site assessment can support the advice.','Can I book consulting independently?','Yes. Describe the question when requesting a consultation so we can discuss an appropriate scope.'],
  ['renovation-repairs','Renovations & rehabilitation','Specialised services','Assess existing conditions before deciding what to repair or upgrade.','Existing-condition assessment|Repair and strengthening options|A scoped renovation proposal','Describe the building and visible issues. Arrange a site assessment before agreeing structural repairs.','We review the condition, discuss whether further checks are needed and propose suitable next steps.','Can you quote without a visit?','An initial conversation can help define the brief. A site review may be needed before a reliable proposal.'],
  ['interior-exterior-finishing','Interior & exterior finishing','Specialised services','Plan finish choices around appearance, maintenance and the way each space is used.','Finish and material selection support|Agreed installation scope|Finishing review','Bring drawings or photos and examples of finishes you like.','We review surfaces, finishes and site readiness before agreeing labour, materials and exclusions.','Can I request exterior finishing alone?','Tell us which surfaces need attention and we can discuss a separate scope.'],
  ['commercial-construction','Commercial construction','Construction','Plan and build commercial spaces such as offices, retail stores, showrooms and business complexes.','Business requirements review|Scope and budget discussion|Delivery planning','Bring your business requirements and site details.','We review feasibility, circulation and fit-out interfaces before agreeing deliverables.','Can I request an itemised commercial quote?','Share your outline brief so we can discuss the drawings and specifications needed for a quote.'],
] as const;
export const services = rows.map(([slug,title,group,summary,deliverables,inputs,process,question,answer])=>({
  slug,title,group,summary,deliverables:deliverables.split('|'),inputs,process,question,answer,
}));
export const reasons = [
  ['A coordinated scope','Planning, estimating and construction can be handled together, with a clear handoff at each stage.'],
  ['Civil engineering leadership','Founder Er. S. A. Farith Ahamed brings civil engineering and QA/QC experience to the firm.'],
  ['Design shaped by your brief','Start with your site, budget and how you want to use the building.'],
  ['Quality checks during construction','Agree the specifications and review key work before the next stage starts.'],
  ['Clear responsibilities','Discuss inclusions, exclusions and changes as the scope develops.'],
  ['Community involvement','The company brochure highlights participation in Rotary and YES alongside its construction work across the Delta District.'],
];
export const aftercare = 'Our brochure outlines six months of maintenance after project completion and ongoing support. Confirm the maintenance scope and support terms with us for your project.';

export const faq = [
  ['Can I start with planning only?','Yes. At FM Builders Kumbakonam, you can begin with architectural planning, 3D elevation, structural design, or cost estimation as a standalone scope before committing to full construction.'],
  ['What should I bring to a consultation?','Visit our office at No. 76, A.R.R. Road, Kumbakonam (or message us on WhatsApp at +91 97914 66531) with your plot dimensions, site locality, and room requirements. Keep private ownership documents for secure review only.'],
  ['Do you take on labour contract work?','Yes. FM Builders undertakes both turnkey Total Contracts and skilled Labour Contracts in and around Kumbakonam—we clearly define site supervision, material procurement, and stage-wise measurement terms before starting.'],
  ['How much does house construction cost per sq.ft in Kumbakonam?','At FM Builders Kumbakonam, residential construction starts from ₹2,500 per sq.ft for the ground floor (and ₹2,200 per sq.ft for 1st–3rd floors) under our Standard package, and ₹3,000 per sq.ft under our Premium package. Final estimates vary based on soil conditions, structural design, and extras like compound walls, sumps, or solar panels.'],
  ['How do Standard and Premium construction packages differ?','Our Standard package (₹2,500/sq.ft ground floor; ₹2,200/sq.ft 1st–3rd floors) covers durable everyday structural and finishing materials, while our Premium package (₹3,000/sq.ft) offers upgraded flooring, refined interior detailing, and a wider choice of kitchen and bathroom fixtures.'],
  ['How are payments structured during construction?','FM Builders follows transparent, milestone-based stage payments tied to verified site progress—such as foundation, plinth beam, lintel, roof slab, masonry, plastering, and finishing—backed by QA/QC checks led by Er. S. A. Farith Ahamed.'],
  ['How long does a typical residential build take?','With 220+ projects and 187,000+ sq.ft delivered, FM Builders typically completes a Ground or G+1 home in 6 to 10 months depending on built-up area, Delta soil conditions, and finishing selections, following a stage-wise schedule.'],
  ['Can I customise the floor plan or material brands?','Yes. Every layout is customised to your plot orientation, Vastu, and family needs during planning, and material brands or fixtures can be upgraded at finishing stages with clear rate differences agreed in advance.'],
  ['What support is available after completion?','FM Builders provides six months of maintenance support after project handover, along with ongoing technical guidance from our Kumbakonam engineering team for your home.'],
  ['Where do you work?','FM Builders is headquartered at No. 76, A.R.R. Road (Opposite A.R.R. Mahal), Kumbakonam, and serves Kumbakonam and the entire Delta District (Thanjavur, Thiruvarur, Mayiladuthurai, and surrounding areas) as well as select projects across Tamil Nadu.'],
] as const;
export const process = [
  ['Consultation','Tell us the locality, scope and priorities.'],
  ['Site requirements','Review the plot, access and constraints.'],
  ['Planning and design','Agree the layout and engineering scope.'],
  ['Estimate and approvals','Review costs, specifications and submission needs.'],
  ['Construction','Coordinate work against the agreed scope.'],
  ['Quality and finishing','Review workmanship and finish details.'],
  ['Handover','Confirm outstanding items and any agreed aftercare.'],
];

export const founderTimeline = [
  ['2012 · Civil engineering', 'Completed a B.E. in Civil Engineering and began his career at Landmark & Planners in Kumbakonam, working alongside Er. Gandhi.'],
  ['2014 · Quality assurance at L&T', 'Joined L&T as a Quality Assurance and Quality Control (QA/QC) Engineer.'],
  ['Project engineering in the UAE', 'Worked as a Project Engineer at Al Bader Construction & General Contracting.'],
  ['FM Builders · Kumbakonam', 'Leads the company’s civil engineering and construction work in the Delta District, with a focus on quality, integrity and client communication.'],
] as const;

export const founderAffiliations = [
  ['Building Technocrats Welfare Association of Kumbakonam','Joint Secretary, 2024–2025','building-technocrats'],
  ['Federation of All Civil Engineers Association of Tamilnadu and Pondi','','faceat'],
  ['Junior Chamber International','Past Treasurer, 2022','jci'],
  ['Builders Association of India','','builders-association-india'],
  ['BNI (Business Network International)','','bni'],
  ['YES (Young Entrepreneur School)','','yes'],
  ['Rotary International','','rotary'],
] as const;
