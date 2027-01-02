import { z } from 'zod';
import { parsePhoneNumberFromString } from 'libphonenumber-js/min';

export const kinds = ['page','service','project','post','category','testimonial','faq','job','area','legal','company'] as const;
export type Kind = typeof kinds[number];
export const movableKinds:Kind[] = ['project','post','job','area'];
export const slugSchema = z.string().trim().max(90).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const phone = (value: string) => {
  if (!/^[+\d ().-]{7,30}$/.test(value)) return null;
  const parsed = parsePhoneNumberFromString(value,'IN');
  return parsed?.isValid() ? parsed.number : null;
};
export const safeLink = (value:string) => {
  try { const url=new URL(value); return url.protocol==='https:' && !url.username && !url.password; }
  catch { return false; }
};
export const dateOnly = z.iso.date();
const text = z.string().trim().max(2400);
const optional = text.default('');
const url = z.string().trim().max(500).refine(safeLink,'Use a valid HTTPS link.').or(z.literal('')).default('');
const media = z.uuid();
const strings = z.array(z.string().trim().min(1).max(180)).max(24).default([]);
export const contentSchema = z.object({
  title:z.string().trim().min(2).max(160), summary:optional,
  blocks:z.array(z.object({heading:z.string().trim().max(160),body:text})).max(32).default([]),
  approved:z.boolean().default(false), consent:z.string().trim().max(200).default(''),
  order:z.number().int().min(0).max(10000).default(0), images:z.array(media).max(30).refine(ids=>new Set(ids).size===ids.length,'Each image may appear only once.').default([]),
  category:slugSchema.or(z.literal('')).default(''), related:strings,
  locality:z.string().max(100).default(''), type:z.string().max(120).default(''),
  status:z.enum(['COMPLETED','ONGOING','PLANNED']).default('ONGOING'),
  plot:z.string().max(30).default(''), built:z.string().max(30).default(''),
  author:z.string().max(120).default(''), closing:dateOnly.or(z.literal('')).default(''),
  contexts:strings, link:url, seoTitle:z.string().max(90).default(''), seoDescription:z.string().max(180).default(''),
  policyVersion:z.string().max(40).default(''), compareImages:z.boolean().default(false),
  showOnHome:z.boolean().default(true), platform:z.enum(['YouTube','Instagram','Facebook']).optional(),
  hiddenSamplePhotos:z.array(z.string().max(240)).max(10).default([]),
});
export type Content = z.infer<typeof contentSchema>;
const normalizedPhone = z.string().trim().max(30).refine(v=>!v || Boolean(phone(v)),'Enter a valid phone number.').transform(v=>phone(v)??'').default('');
export const companySchema = z.object({
  title:z.string().trim().min(2).max(65), tagline:z.string().max(100), locality:z.string().trim().min(2).max(140),
  region:z.string().trim().min(2).max(140), phone:normalizedPhone, whatsapp:normalizedPhone,
  email:z.email().or(z.literal('')).default(''), address:z.string().max(320).default(''), map:url, hours:z.string().max(180).default(''),
  instagram:url,
  facebook:url,
  youtube:url,
  instagramFollowers:z.string().trim().max(30).default('1.5K'),
  facebookFollowers:z.string().trim().max(30).default('1.2K'),
  youtubeSubscribers:z.string().trim().max(30).default('1K'),
  projectsCount:z.string().trim().max(30).default('220+'),
  completedArea:z.string().trim().max(30).default('187,000+'),
  maintenanceText:z.string().trim().max(40).default('6 months'),
  logo:media.or(z.literal('')).default(''), portrait:media.or(z.literal('')).default(''),
  founder:z.string().max(140).default(''), experience:z.string().max(160).default(''),
  mission:optional, vision:optional, quoteLabel:z.string().trim().min(3).max(40).default('Request a consultation'),
  areas:strings, memberships:strings,
  consultationTypes:z.array(z.string().trim().min(1).max(120)).max(30).default([]),
  calculatorDistricts:z.array(z.string().trim().min(1).max(120)).max(60).default([]),
  bannerItems:z.array(z.string().trim().min(1).max(200)).max(20).default([]),
  commercial:z.boolean().default(false), jv:z.boolean().default(false), referral:z.boolean().default(false),
  storiesEyebrow:z.string().trim().max(80).default('200+ house owners'),
  storiesHeading:z.string().trim().max(160).default('House owner stories & construction insights'),
  approved:z.boolean().default(false),
});
export type Company = z.infer<typeof companySchema>;
export const defaultCompany = companySchema.parse({
  title:'FM Builders', tagline:'Dream it ! Believe it ! Build it !', locality:'Kumbakonam, Tamil Nadu',
  region:'Delta District', instagram:'https://www.instagram.com/fmbuilders_kumbakonam/',
  founder:'Er. S. A. Farith Ahamed',
  mission:'Deliver innovative, reliable and sustainable construction. Create living and working spaces that serve their communities, uphold quality and safety, and earn long-term trust through ethical, client-centred work.',
  vision:'Build a leading engineering and design practice in the Delta District and beyond. Keep pace with industry developments, strengthen professional relationships, and contribute to more sustainable buildings and communities.',
});
export const leadTypes = ['GENERAL','SERVICE','ESTIMATE','PACKAGE','SITE_VISIT','JV','REFERRAL'] as const;
export const leadStatuses = ['NEW','CONTACTED','QUALIFIED','QUOTE_SENT','WON','LOST','SPAM','ARCHIVED'] as const;
export const appStatuses = ['NEW','REVIEW','SHORTLIST','REJECTED','HIRED','ARCHIVED'] as const;
export const leadSchema = z.object({
  key:z.uuid(), type:z.enum(leadTypes), name:z.string().trim().min(2).max(100),
  phone:z.string().trim().max(30).transform(phone).pipe(z.string()), locality:z.string().trim().max(120).default(''),
  email:z.email().or(z.literal('')).default(''), area:z.string().regex(/^\d{1,7}(?:\.\d{1,2})?$/).or(z.literal('')).default(''),
  notes:z.string().trim().max(1800).default(''), consent:z.literal(true), marketing:z.boolean().default(false),
  website:z.literal('').default(''), service:slugSchema.optional(), project:slugSchema.optional(),
  tier:slugSchema.optional(), rateId:z.uuid().optional(), estimateToken:z.string().regex(/^[\w-]{43}$/).optional(),
  source:z.enum(['contact','home','calculator','pricing','joint-venture','referral']).default('contact'),
  referredName:z.string().trim().max(100).optional(), referredPhone:z.string().trim().max(30).optional(),
  permission:z.boolean().optional(), access:z.string().trim().max(140).optional(), ownership:z.string().trim().max(140).optional(),
}).superRefine((v,ctx)=>{
  if (v.type!=='GENERAL' && v.locality.length<2) ctx.addIssue({code:'custom',path:['locality'],message:'Enter the project locality.'});
  if (v.type==='REFERRAL' && (!v.referredName || !phone(v.referredPhone??'') || !v.permission)) ctx.addIssue({code:'custom',path:['permission'],message:'Enter the referred customer’s name and phone and confirm permission.'});
});
