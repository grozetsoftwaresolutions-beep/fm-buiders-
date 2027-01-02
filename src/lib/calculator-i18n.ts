export type CalcLang = 'en' | 'ta';

export interface CalcText {
  langLabel: string;
  stages: readonly [string, string, string, string, string, string];
  stepOf: (step: number) => string;
  estimateReady: string;
  titles: readonly [string, string, string, string, string];
  stageNotes: readonly [string, string, string, string, string];
  areaUnit: string;
  units: {
    sqft: string;
    sqm: string;
    sqyd: string;
    cent: string;
  };
  unitSymbols: {
    sqft: string;
    sqm: string;
    sqyd: string;
    cent: string;
  };
  plotAreaLabel: (symbol: string) => string;
  groundFloorAreaLabel: (symbol: string) => string;
  floorAreaLabel: (floorNum: number, symbol: string) => string;
  sameAreaForAllFloors: string;
  numberOfFloors: string;
  groundOnly: string;
  groundPlus: (upper: number) => string;
  floorsShownInPreview: (n: number) => string;
  publishedPackages: string;
  planningPackages: string;
  badges: {
    practical: string;
    popular: string;
  };
  tierNames: Record<string, string>;
  perSqft: string;
  groundTag: string;
  upperFloorsTag: string;
  specGroups: Record<string, string>;
  includedWork: string;
  quotedSeparately: string;
  askForScope: string;
  includedInPackage: string;
  byHouseholdSize: string;
  customQuote: string;
  clearOtherOption: string;
  howMeasured: (name: string) => string;
  additionalToArea: string;
  includedInArea: string;
  parkingArea: string;
  carSpaces: string;
  knownParkingCost: string;
  parkingNote: string;
  knownExtraCost: string;
  quantityLabel: (name: string, unit: string) => string;
  otherRequirementsNote: string;
  fullName: string;
  fullNamePlaceholder: string;
  mobileNumber: string;
  mobilePlaceholder: string;
  siteLocation: string;
  siteLocationPlaceholder: string;
  additionalNotes: string;
  additionalNotesPlaceholder: string;
  back: string;
  nextButtons: readonly [string, string, string, string];
  sendWhatsAppBtn: string;
  preparing: string;
  waitingWhatsApp: string;
  sidebarTitle: string;
  sidebarPlotArea: string;
  sidebarFloors: string;
  sidebarTotalArea: string;
  sidebarCoverage: string;
  sidebarFar: string;
  sidebarPackage: string;
  quotationTotal: string;
  unlockStep2: string;
  unlockStep3: string;
  unlockFinal: string;
  unlockAlmost: string;
  unlockNote: (sqftText: string) => string;
  ratesEffective: (dateStr: string) => string;
  rangeError: (min: number, max: number) => string;
  validationError: string;
  plotFitError: string;
  reportTitle: string;
  planningEstimate: string;
  rateEffective: (dateStr: string) => string;
  reference: string;
  knownCost: string;
  estimatedCost: string;
  baseConstruction: string;
  pricedExtras: string;
  configuration: string;
  measuredBuiltUp: string;
  baseBillable: string;
  costBreakdown: string;
  itemCol: string;
  amountCol: string;
  taxIncluded: string;
  additionalTax: string;
  taxPending: string;
  customQuoteRequired: (items: string) => string;
  costByPhase: string;
  constructionTimeframe: string;
  discussSchedule: string;
  indicativeDuration: (min: number, max: number) => string;
  dayRange: (from: number, to: number) => string;
  otherPackages: string;
  unavailable: string;
  materialAllowances: string;
  materialAllowancesNote: string;
  materialSpecs: string;
  inclusions: string;
  exclusions: string;
  estimateConditions: string;
  downloadPdf: string;
  requestDetailedQuote: string;
  editEstimate: string;
  print: string;
  printOrPdf: string;
  consentNote: string;
}

export const CALC_TEXT: Record<CalcLang, CalcText> = {
  en: {
    langLabel: 'Language',
    stages: ['Site & area', 'Floors', 'Package', 'Extras', 'Your details', 'Report'],
    stepOf: (step) => `Step ${step + 1} of 5`,
    estimateReady: 'Estimate ready',
    titles: [
      'Set your site dimensions',
      'Choose how many floors',
      'Choose a construction package',
      'Any extra requirements?',
      'Your contact details',
    ],
    stageNotes: [
      'Enter the plot size and the area to be built at ground level.',
      'Choose a floor count and adjust upper floors if needed.',
      'Compare the rates and review the scope for each package.',
      'These add-ons are on top of the base construction estimate.',
      'Enter your details to send your requirements and view your estimation report.',
    ],
    areaUnit: 'Area unit',
    units: { sqft: 'Square feet', sqm: 'Square metres', sqyd: 'Square yards', cent: 'Cents' },
    unitSymbols: { sqft: 'sq.ft', sqm: 'sq.m', sqyd: 'sq.yd', cent: 'cents' },
    plotAreaLabel: (s) => `Plot area in ${s} (optional)`,
    groundFloorAreaLabel: (s) => `Ground floor area in ${s}`,
    floorAreaLabel: (n, s) => `Floor ${n} area in ${s}`,
    sameAreaForAllFloors: 'Use the ground floor area for every floor',
    numberOfFloors: 'Number of floors',
    groundOnly: 'Ground only',
    groundPlus: (u) => `Ground + ${u}`,
    floorsShownInPreview: (n) => `${n} ${n === 1 ? 'floor' : 'floors'} shown in preview.`,
    publishedPackages: 'Published residential packages',
    planningPackages: 'Residential planning packages',
    badges: { practical: 'Practical Build', popular: 'Most Popular' },
    tierNames: { standard: 'Standard', premium: 'Premium' },
    perSqft: 'per sq.ft',
    groundTag: 'Ground',
    upperFloorsTag: '1st–3rd floors',
    specGroups: {
      'Structure & Masonry': 'Structure & Masonry',
      'Electrical & Plumbing': 'Electrical & Plumbing',
      'Flooring, Doors & Painting': 'Flooring, Doors & Painting',
    },
    includedWork: 'Included work',
    quotedSeparately: 'Quoted separately',
    askForScope: 'Ask FM Builders for the detailed package scope.',
    includedInPackage: 'Included in package',
    byHouseholdSize: 'By household size',
    customQuote: 'Custom quote',
    clearOtherOption: 'Clear the other selected option to choose this one.',
    howMeasured: (name) => `How is ${name.toLowerCase()} measured?`,
    additionalToArea: 'Additional to the entered floor area',
    includedInArea: 'Already included in the entered floor area',
    parkingArea: 'Parking area',
    carSpaces: 'Car spaces (approx.)',
    knownParkingCost: 'Known parking cost',
    parkingNote: 'Space count uses 200 sq.ft per car for planning. Actual parking layout depends on the site.',
    knownExtraCost: 'Known cost for this selection',
    quantityLabel: (name, unit) => `${name} quantity (${unit})`,
    otherRequirementsNote: 'Any other requirements can be priced in your detailed quote.',
    fullName: 'Your full name',
    fullNamePlaceholder: '',
    mobileNumber: 'Mobile / WhatsApp number',
    mobilePlaceholder: '',
    siteLocation: 'Site location / Town / District',
    siteLocationPlaceholder: 'Select Tamil Nadu district',
    additionalNotes: 'Additional notes (optional)',
    additionalNotesPlaceholder: 'Any specific site details or timeline preferences',
    back: 'Back',
    nextButtons: [
      'Continue to floors',
      'Continue to packages',
      'Continue to extras',
      'Continue to your details',
    ],
    sendWhatsAppBtn: 'Send via WhatsApp & View Report',
    preparing: 'Preparing…',
    waitingWhatsApp: 'Waiting for WhatsApp…',
    sidebarTitle: 'Your project at a glance',
    sidebarPlotArea: 'Plot area',
    sidebarFloors: 'Floors',
    sidebarTotalArea: 'Total floor area',
    sidebarCoverage: 'Ground coverage',
    sidebarFar: 'Floor area ratio',
    sidebarPackage: 'Package',
    quotationTotal: 'Quotation total',
    unlockStep2: '2 steps away to unlock',
    unlockStep3: '1 step away to unlock',
    unlockFinal: 'Final step to unlock',
    unlockAlmost: 'Almost unlocked',
    unlockNote: (sq) => `${sq} sq.ft measured built-up · Send your details to the owner via WhatsApp to unlock the report.`,
    ratesEffective: (d) => `Rates effective ${d}`,
    rangeError: (min, max) => `Enter a value from ${min} to ${max}.`,
    validationError: 'Please enter your name, a valid 10-digit mobile number, and your location.',
    plotFitError: 'The ground floor and any additional covered parking must fit within the plot.',
    reportTitle: 'Your construction estimate',
    planningEstimate: '· Planning estimate',
    rateEffective: (d) => `· Rate effective ${d}`,
    reference: 'Reference',
    knownCost: 'Known construction cost',
    estimatedCost: 'Estimated construction cost',
    baseConstruction: 'Base construction',
    pricedExtras: 'Priced extras',
    configuration: 'Configuration',
    measuredBuiltUp: 'Measured built-up',
    baseBillable: 'Base billable',
    costBreakdown: 'Cost breakdown',
    itemCol: 'Item',
    amountCol: 'Amount',
    taxIncluded: 'Tax already included',
    additionalTax: 'Additional tax',
    taxPending: 'Applicable taxes are pending for part of this estimate.',
    customQuoteRequired: (items) => `Custom quote required for ${items}.`,
    costByPhase: 'Cost by construction phase',
    constructionTimeframe: 'Construction timeframe',
    discussSchedule: 'Discuss the schedule with your engineer.',
    indicativeDuration: (min, max) => `Indicative duration: ${min}–${max} days.`,
    dayRange: (f, t) => `Day ${f}–${t}`,
    otherPackages: 'Same inputs, other packages',
    unavailable: 'Unavailable',
    materialAllowances: 'Indicative material allowances',
    materialAllowancesNote: 'Based on the billable floor area and published allowances. Confirm quantities before ordering.',
    materialSpecs: 'Material & brand specifications',
    inclusions: 'Inclusions',
    exclusions: 'Exclusions',
    estimateConditions: 'Estimate conditions',
    downloadPdf: 'Download PDF',
    requestDetailedQuote: 'Request a detailed quote',
    editEstimate: 'Edit estimate',
    print: 'Print',
    printOrPdf: 'Print or save as PDF',
    consentNote: 'Submitting saves your enquiry for our engineering team and opens WhatsApp to send your details to FM Builders.',
  },
  ta: {
    langLabel: 'மொழி',
    stages: ['மனை & பரப்பு', 'தளங்கள்', 'தொகுப்பு', 'கூடுதல் வசதிகள்', 'உங்கள் விவரங்கள்', 'அறிக்கை'],
    stepOf: (step) => `படி ${step + 1} / 5`,
    estimateReady: 'மதிப்பீடு தயார்',
    titles: [
      'மனை அளவுகளை உள்ளிடவும்',
      'தளங்களின் எண்ணிக்கையைத் தேர்ந்தெடுக்கவும்',
      'கட்டுமானத் தொகுப்பைத் தேர்ந்தெடுக்கவும்',
      'கூடுதல் தேவைகள் உள்ளதா?',
      'உங்கள் தொடர்பு விவரங்கள்',
    ],
    stageNotes: [
      'மனையின் பரப்பளவு மற்றும் தரை தளத்தில் கட்டப்படும் பரப்பளவை உள்ளிடவும்.',
      'தளங்களின் எண்ணிக்கையைத் தேர்ந்தெடுத்து மேல் தளங்களின் அளவை மாற்றலாம்.',
      'தொகுப்புகளின் விலை மற்றும் விவரங்களை ஒப்பிட்டுத் தேர்ந்தெடுக்கவும்.',
      'இவை அடிப்படை கட்டுமான மதிப்பீட்டுடன் கூடுதலாக சேர்க்கப்படும்.',
      'உங்கள் விவரங்களை WhatsApp மூலம் அனுப்பிய பிறகு மதிப்பீட்டு அறிக்கையைப் பார்க்கலாம்.',
    ],
    areaUnit: 'பரப்பளவு அலகு',
    units: { sqft: 'சதுர அடி (sq.ft)', sqm: 'சதுர மீட்டர் (sq.m)', sqyd: 'சதுர கெஜம் (sq.yd)', cent: 'சென்ட் (cents)' },
    unitSymbols: { sqft: 'ச.அடி', sqm: 'ச.மீ', sqyd: 'ச.கெஜம்', cent: 'சென்ட்' },
    plotAreaLabel: (s) => `மனை பரப்பளவு (${s}) (விருப்பத்தேர்வு)`,
    groundFloorAreaLabel: (s) => `தரை தள பரப்பளவு (${s})`,
    floorAreaLabel: (n, s) => `தளம் ${n} பரப்பளவு (${s})`,
    sameAreaForAllFloors: 'எல்லா தளங்களுக்கும் தரை தள பரப்பளவைப் பயன்படுத்துக',
    numberOfFloors: 'தளங்களின் எண்ணிக்கை',
    groundOnly: 'தரை தளம் மட்டும்',
    groundPlus: (u) => `தரை + ${u} தளம்`,
    floorsShownInPreview: (n) => `முன்னோட்டத்தில் ${n} ${n === 1 ? 'தளம்' : 'தளங்கள்'} காட்டப்படுகிறது.`,
    publishedPackages: 'வெளியிடப்பட்ட குடியிருப்பு தொகுப்புகள்',
    planningPackages: 'குடியிருப்பு திட்டமிடல் தொகுப்புகள்',
    badges: { practical: 'நடைமுறை தொகுப்பு', popular: 'அதிகம் விரும்பப்படுவது' },
    tierNames: { standard: 'ஸ்டாண்டர்ட் (Standard)', premium: 'பிரீமியம் (Premium)' },
    perSqft: 'ஒரு ச.அடிக்கு',
    groundTag: 'தரை தளம்',
    upperFloorsTag: '1–3வது தளங்கள்',
    specGroups: {
      'Structure & Masonry': 'கட்டமைப்பு & கட்டுமானம்',
      'Electrical & Plumbing': 'மின்சாரம் & பிளம்பிங்',
      'Flooring, Doors & Painting': 'தளம், கதவுகள் & பெயிண்டிங்',
    },
    includedWork: 'உள்ளடக்கிய பணிகள்',
    quotedSeparately: 'தனித்தனியாக மதிப்பிடப்படுபவை',
    askForScope: 'விரிவான தொகுப்பு விவரங்களுக்கு FM Builders-ஐ அணுகவும்.',
    includedInPackage: 'தொகுப்பில் உள்ளடக்கியது',
    byHouseholdSize: 'குடும்ப அளவிற்கு ஏற்ப',
    customQuote: 'தனிப்பட்ட மதிப்பீடு',
    clearOtherOption: 'இதைத் தேர்ந்தெடுக்க மற்ற தேர்வை நீக்கவும்.',
    howMeasured: (name) => `${name} எவ்வாறு அளவிடப்படுகிறது?`,
    additionalToArea: 'உள்ளிட்ட தள பரப்பளவிற்கு கூடுதலாக',
    includedInArea: 'உள்ளிட்ட தள பரப்பளவில் ஏற்கனவே உள்ளது',
    parkingArea: 'பார்க்கிங் பரப்பு',
    carSpaces: 'கார் இடங்கள் (சுமார்)',
    knownParkingCost: 'பார்க்கிங் செலவு',
    parkingNote: 'ஒரு காருக்கு 200 ச.அடி எனக் கணக்கிடப்பட்டுள்ளது. தளத்திற்கு ஏற்ப மாறலாம்.',
    knownExtraCost: 'இந்தத் தேர்விற்கான செலவு',
    quantityLabel: (name, unit) => `${name} அளவு (${unit})`,
    otherRequirementsNote: 'மற்ற தேவைகளுக்கு விரிவான மதிப்பீட்டில் விலை வழங்கப்படும்.',
    fullName: 'உங்கள் முழுப் பெயர்',
    fullNamePlaceholder: '',
    mobileNumber: 'மொபைல் / WhatsApp எண்',
    mobilePlaceholder: '',
    siteLocation: 'மனை இடம் / நகரம் / மாவட்டம்',
    siteLocationPlaceholder: 'தமிழ்நாடு மாவட்டத்தைத் தேர்ந்தெடுக்கவும்',
    additionalNotes: 'கூடுதல் குறிப்புகள் (விருப்பத்தேர்வு)',
    additionalNotesPlaceholder: 'மனை அல்லது கால அளவு பற்றிய குறிப்புகள்',
    back: 'பின்செல்க',
    nextButtons: [
      'தளங்களுக்குச் செல்க',
      'தொகுப்புகளுக்குச் செல்க',
      'கூடுதல் வசதிகளுக்குச் செல்க',
      'உங்கள் விவரங்களுக்குச் செல்க',
    ],
    sendWhatsAppBtn: 'WhatsApp-ல் அனுப்பி அறிக்கையைப் பார்க்கவும்',
    preparing: 'தயாராகிறது…',
    waitingWhatsApp: 'WhatsApp-க்காக காத்திருக்கிறது…',
    sidebarTitle: 'உங்கள் திட்டச் சுருக்கம்',
    sidebarPlotArea: 'மனை பரப்பு',
    sidebarFloors: 'தளங்கள்',
    sidebarTotalArea: 'மொத்த தள பரப்பு',
    sidebarCoverage: 'தரை பரப்பு விகிதம்',
    sidebarFar: 'தள பரப்பு விகிதம் (FAR)',
    sidebarPackage: 'தொகுப்பு',
    quotationTotal: 'மதிப்பீட்டுத் தொகை',
    unlockStep2: 'திறக்க இன்னும் 2 படிகள்',
    unlockStep3: 'திறக்க இன்னும் 1 படி',
    unlockFinal: 'திறக்க இறுதிப் படி',
    unlockAlmost: 'திறக்கப்படுகிறது…',
    unlockNote: (sq) => `${sq} ச.அடி மொத்தக் கட்டுமானப் பரப்பு · அறிக்கையைத் திறக்க உங்கள் விவரங்களை WhatsApp மூலம் அனுப்பவும்.`,
    ratesEffective: (d) => `விலை அமல் தேதி: ${d}`,
    rangeError: (min, max) => `${min} முதல் ${max} வரை உள்ளிடவும்.`,
    validationError: 'உங்கள் பெயர், சரியான 10 இலக்க மொபைல் எண் மற்றும் இடத்தை உள்ளிடவும்.',
    plotFitError: 'தரை தளமும் கூடுதல் பார்க்கிங்கும் மனைக்குள் அடங்க வேண்டும்.',
    reportTitle: 'உங்கள் கட்டுமான மதிப்பீடு',
    planningEstimate: '· திட்டமிடல் மதிப்பீடு',
    rateEffective: (d) => `· விலை அமல் தேதி ${d}`,
    reference: 'குறிப்பு எண்',
    knownCost: 'அறியப்பட்ட கட்டுமான செலவு',
    estimatedCost: 'மதிப்பிடப்பட்ட கட்டுமான செலவு',
    baseConstruction: 'அடிப்படை கட்டுமானம்',
    pricedExtras: 'கூடுதல் வசதிகள்',
    configuration: 'அமைப்பு',
    measuredBuiltUp: 'அளவிடப்பட்ட பரப்பு',
    baseBillable: 'அடிப்படை பரப்பு',
    costBreakdown: 'செலவு விவரம்',
    itemCol: 'விவரம்',
    amountCol: 'தொகை',
    taxIncluded: 'வரி ஏற்கனவே உள்ளடக்கியது',
    additionalTax: 'கூடுதல் வரி',
    taxPending: 'இந்த மதிப்பீட்டின் ஒரு பகுதிக்கு வரிகள் நிலுவையில் உள்ளன.',
    customQuoteRequired: (items) => `${items} ஆகியவற்றிற்கு தனிப்பட்ட விலை தேவை.`,
    costByPhase: 'கட்டுமான நிலை வாரியான செலவு',
    constructionTimeframe: 'கட்டுமான கால அளவு',
    discussSchedule: 'கால அட்டவணையை பொறியாளருடன் ஆலோசிக்கவும்.',
    indicativeDuration: (min, max) => `உத்தேச கால அளவு: ${min}–${max} நாட்கள்.`,
    dayRange: (f, t) => `நாள் ${f}–${t}`,
    otherPackages: 'மற்ற தொகுப்புகளின் ஒப்பீட்டு விலை',
    unavailable: 'கிடைக்கவில்லை',
    materialAllowances: 'பொருட்களின் உத்தேச அளவுகள்',
    materialAllowancesNote: 'கட்டுமானப் பரப்பளவின் அடிப்படையில் கணக்கிடப்பட்டது.',
    materialSpecs: 'பொருட்கள் மற்றும் பிராண்ட் விவரங்கள்',
    inclusions: 'உள்ளடக்கியவை',
    exclusions: 'தவிர்க்கப்பட்டவை',
    estimateConditions: 'மதிப்பீட்டு நிபந்தனைகள்',
    downloadPdf: 'PDF பதிவிறக்கம்',
    requestDetailedQuote: 'விரிவான விலைப்புள்ளி கோருக',
    editEstimate: 'மதிப்பீட்டைத் திருத்துக',
    print: 'அச்சிடுக',
    printOrPdf: 'அச்சிடுக / PDF ஆகச் சேமிக்கவும்',
    consentNote: 'சமர்ப்பிக்கும்போது உங்கள் விவரங்கள் FM Builders குழுவிற்குப் பதிவாகி WhatsApp திறக்கப்படும்.',
  },
};
