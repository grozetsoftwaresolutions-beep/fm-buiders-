export const primary = [
  ['Home','/'],['About','/about'],['Services','/services'],['Pricing','/pricing'],
  ['Projects','/projects'],['Blog','/blog'],['Careers','/careers'],['Contact','/contact'],
] as const;
export const legalPaths = ['privacy','terms','estimate-disclaimer'] as const;
export const corePaths = [...primary.map(p=>p[1]),'/cost-calculator','/pricing/residential','/pricing/design','/service-areas'];
export const mediaSrc = (id:string,w=768) => '/api/media/'+id+'/'+w;

export const brochureLogo='/images/fm-builders-logo.svg';
export const brochureSymbol='/images/fm-builders-symbol.svg';
