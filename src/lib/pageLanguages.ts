import type { Locale } from '@/i18n/config';

// The language each page opens in, chosen under Website → Languages. Every page is in both languages and keeps the
// language button; this only decides which one a visitor sees first:
//   'bn'    Bangla first
//   'en'    English first
//   'both'  Auto: the visitor's browser language (the homepage), or the address as it is. The default for every page.
// Once the visitor presses the language button, their choice (the locale cookie) wins on every page.
// No server code here: the proxy, the pages and the admin screen all use it.
export type PageLanguage = 'en' | 'bn' | 'both';
export type PageLanguages = Record<string, PageLanguage>;

export const PAGE_LANGUAGE_CHOICES: { value: PageLanguage; label: string; all: string }[] = [
  { value: 'bn', label: 'বাংলা', all: 'All Bangla' },
  { value: 'en', label: 'English', all: 'All English' },
  { value: 'both', label: 'Auto', all: 'All Auto' },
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

// The language a page opens in, or null when it follows the visitor (Auto)
export const defaultLocaleFor = (languages: PageLanguages, path: string): Locale | null => {
  const key = pageKeyFor(path);
  const language = key ? languages[key] : undefined;
  return language === 'en' || language === 'bn' ? language : null;
};

// The address without its language: '/en/project/abc' → '/project/abc', '/bn' → ''
export const withoutLocale = (pathname: string) => pathname.replace(/^\/(?:en|bn)(?=\/|$)/, '');
