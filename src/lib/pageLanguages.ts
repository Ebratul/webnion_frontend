import { LOCALES, type Locale } from '@/i18n/config';

// Which languages each page of the website is shown in, chosen under Website → Languages:
//   'bn'    Bangla only. /en/... addresses go to the Bangla page, and the language button is hidden there.
//   'en'    English only, the same the other way round.
//   'both'  Both, with the language button. The default for every page.
// No server code here: the proxy, the header and the admin screen all use it.
export type PageLanguage = 'en' | 'bn' | 'both';
export type PageLanguages = Record<string, PageLanguage>;

export const PAGE_LANGUAGE_CHOICES: { value: PageLanguage; label: string }[] = [
  { value: 'bn', label: 'বাংলা' },
  { value: 'en', label: 'English' },
  { value: 'both', label: 'Both' },
];

// The site's own pages. A list page and its detail pages share one setting. Custom pages use "page:<address>".
export const LANGUAGE_PAGES = [
  { key: 'home', label: 'Homepage', path: '', also: null },
  { key: 'services', label: 'Services', detail: 'and every service page', path: '/service', also: '/services' },
  { key: 'portfolio', label: 'Portfolio', detail: 'and every project', path: '/project', also: null },
  { key: 'products', label: 'Products', path: '/products', also: null },
  { key: 'pricing', label: 'Pricing', path: '/pricing', also: null },
  { key: 'caseStudies', label: 'Case Studies', detail: 'and every case study', path: '/case-studies', also: null },
  { key: 'reviews', label: 'Reviews', path: '/reviews', also: null },
  { key: 'team', label: 'Team', path: '/team', also: null },
  { key: 'contact', label: 'Contact', path: '/contact', also: null },
  { key: 'insights', label: 'Insights', detail: 'and every article', path: '/insights', also: null },
] as const satisfies { key: string; label: string; detail?: string; path: string; also: string | null }[];

export const customPageKey = (slug: string) => `page:${slug}`;

// The setting that applies to an address without its language, such as '' (the homepage), '/project/abc' or '/privacy-policy'
export const pageKeyFor = (path: string): string | null => {
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) return 'home';
  const first = `/${parts[0]}`;
  const page = LANGUAGE_PAGES.find((item) => item.path === first || item.also === first);
  if (page) return page.key;
  return parts.length === 1 ? customPageKey(parts[0]!) : null;
};

// The languages a page is shown in, English first
export const localesFor = (language: PageLanguage | undefined): Locale[] => (language === 'en' ? ['en'] : language === 'bn' ? ['bn'] : [...LOCALES]);

export const localesForPath = (languages: PageLanguages, path: string) => {
  const key = pageKeyFor(path);
  return localesFor(key ? languages[key] : undefined);
};

// The address without its language: '/en/project/abc' → '/project/abc', '/bn' → ''
export const withoutLocale = (pathname: string) => pathname.replace(/^\/(?:en|bn)(?=\/|$)/, '');
