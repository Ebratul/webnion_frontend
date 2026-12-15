export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://webnion.com';

// What an admin can change under Site Settings. These are the values until the first save.
export const DEFAULT_CONTACT = {
  email: 'hello@webnion.com',
  phoneLocal: '01774029768',
  phoneBdLabel: '+880 1774-029768',
  phoneItLabel: '+39 344 489 9827',
  whatsappNumber: '8801774029768',
  facebook: 'https://www.facebook.com/meetwebnion',
  instagram: 'https://www.instagram.com/meetwebnion/',
  privacy: 'https://webnion.com/p/privacy-policy',
  // Registration numbers shown in the footer; empty hides them
  tradeLicense: '20266916394000061',
  // Digital Business ID, set under Contact & Links once issued
  dbid: '',
};

export const DEFAULT_IMAGES = {
  inquiryBackground: '/images/inquiry-technology.svg',
  outcomeFounder: '/images/outcomes/founder.webp',
  outcomeHandover: '/images/outcomes/client-handover.webp',
  outcomeTeam: '/images/outcomes/team-at-work.webp',
  serviceContactCard: '/images/services/contact-card.webp',
  // No longer shown: kept because saved image settings still carry it
  servicesClosingPreview: '/images/fan/preview.webp',
  problems: '/images/services/optimization.webp',
};

// Name, logos and colour, set under Brand in the admin panel. The logo for dark backgrounds is the white one.
export const DEFAULT_BRAND = {
  siteName: 'Webnion',
  primaryColor: '#8224e3',
  logoOnDark: '/images/brand/logo-white.png',
  logoOnLight: '/images/brand/logo-dark.png',
  favicon: null as string | null,
  // The picture shown when a page is shared on Facebook, WhatsApp or LinkedIn
  shareImage: null as string | null,
  defaultTheme: 'dark' as 'dark' | 'light',
};

export type BrandSettings = typeof DEFAULT_BRAND;

export type ContactSettings = typeof DEFAULT_CONTACT;
export type ImageSettings = typeof DEFAULT_IMAGES;

const telephone = (label: string) => label.replace(/[\s-]/g, '');

// The links are built from what the admin types, so a number is only ever entered once
export const buildContact = (settings: ContactSettings) => ({
  ...settings,
  phoneBd: telephone(settings.phoneBdLabel),
  phoneIt: settings.phoneItLabel ? telephone(settings.phoneItLabel) : '',
  whatsapp: `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}`,
});

export type Contact = ReturnType<typeof buildContact>;

// Section links carry the locale path so they also work from project and case study pages
export const sectionHref = (locale: string, id: string) => `/${locale}#${id}`;

export const SECTION_IDS = {
  services: 'services',
  portfolio: 'portfolio',
  pricing: 'pricing',
  contact: 'contact',
};
