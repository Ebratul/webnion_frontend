import { LOCALES, type Locale } from '@/i18n/config';

// The languages of each page, chosen under Website → Languages. Each page either has the language button or not:
//   With the button, the language the page opens in. Once the visitor presses the button, their choice (the locale
//   cookie) wins on every page that has it.
//     'bn' / 'en'   opens in Bangla / English
//     'both'        Auto: the address as it is, and the browser's language for the homepage. The default for every page.
//   Without the button, the one language the page is shown in. Its address in the other language always leads to it,
//   whatever the visitor chose, and search engines only hear about that language.
//     'bn-only' / 'en-only'
// No server code here: the proxy, the header, the pages and the admin screen all use it.
export type PageLanguage = 'en' | 'bn' | 'both' | 'en-only' | 'bn-only';
export type PageLanguages = Record<string, PageLanguage>;

// A setting taken apart: whether the language button shows, and the page's language (null for Auto)
export interface PageLanguageSetting {
  button: boolean;
  locale: Locale | null;
}

export const readSetting = (value: PageLanguage | undefined): PageLanguageSetting => {
  if (value === 'en-only' || value === 'bn-only') return { button: false, locale: value === 'en-only' ? 'en' : 'bn' };
  return { button: true, locale: value === 'en' || value === 'bn' ? value : null };
};

// A page without the button always has a language; English if none was picked
export const writeSetting = ({ button, locale }: PageLanguageSetting): PageLanguage => (button ? (locale ?? 'both') : `${locale ?? 'en'}-only`);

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

export const settingFor = (languages: PageLanguages, path: string): PageLanguageSetting => {
  const key = pageKeyFor(path);
  return readSetting(key ? languages[key] : undefined);
};

// The languages a page exists in: both, or the one it is fixed to when the button is hidden
export const localesForPath = (languages: PageLanguages, path: string): Locale[] => {
  const setting = settingFor(languages, path);
  return setting.button ? [...LOCALES] : [setting.locale!];
};

// A custom page written in one language (Website → Pages → Language) is in that language only, whatever the Languages
// screen says; a page in both keeps the Languages setting
export const withCustomPages = (languages: PageLanguages, pages: { slug: string; language?: string }[]): PageLanguages => {
  const fixed = pages.filter((page) => page.language === 'en' || page.language === 'bn');
  if (fixed.length === 0) return languages;
  return { ...languages, ...Object.fromEntries(fixed.map((page) => [customPageKey(page.slug), `${page.language}-only` as PageLanguage])) };
};

// The address without its language: '/en/project/abc' → '/project/abc', '/bn' → ''
export const withoutLocale = (pathname: string) => pathname.replace(/^\/(?:en|bn)(?=\/|$)/, '');
