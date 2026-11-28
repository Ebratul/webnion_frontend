import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_LOCALE, LOCALE_COOKIE, PAGE_LOCALE_COOKIE, isLocale } from '@/i18n/config';
import { ADMIN_COOKIE, ADMIN_LOGIN_PATH } from '@/lib/admin/constants';
import { settingFor, withCustomPages, withoutLocale, type PageLanguages } from '@/lib/pageLanguages';

// The language the visitor last chose with the language button, used where a page leaves the language open (Auto on the
// homepage)
const chosenLocale = (request: NextRequest) => {
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  return saved && isLocale(saved) ? saved : null;
};

const detectLocale = (request: NextRequest) => {
  const saved = chosenLocale(request);
  if (saved) return saved;

  const preferred = request.headers.get('accept-language')?.split(',')[0]?.trim().slice(0, 2).toLowerCase();
  return preferred && isLocale(preferred) ? preferred : DEFAULT_LOCALE;
};

// Whether the language button was pressed for this very address. Read from the raw header: the browser sends one
// page-locale cookie per page the button was pressed on (each limited to its own path), and request.cookies keeps only one.
const switchedHere = (request: NextRequest, pathname: string) =>
  (request.headers.get('cookie') ?? '')
    .split(';')
    .map((part) => part.trim())
    .some((part) => {
      if (!part.startsWith(`${PAGE_LOCALE_COOKIE}=`)) return false;
      try {
        return decodeURIComponent(part.slice(PAGE_LOCALE_COOKIE.length + 1)) === pathname;
      } catch {
        return false;
      }
    });

// Search engines and link previews read both languages of a page with the language button as they are, so they are not
// sent to its opening language
const CRAWLER = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|lighthouse|pagespeed/i;

// The language each page opens in (Website → Languages), kept for 30 seconds. An expired copy is still used while a
// fresh one loads, so a visitor never waits for the API; if the API cannot be reached every page follows the visitor.
const LANGUAGES_TTL = 30_000;
let languages: { value: PageLanguages; at: number } | null = null;
let loading: Promise<PageLanguages> | null = null;

// The Languages screen's settings, plus custom pages written in one language, which are fixed to it
const loadLanguages = () => {
  const get = async <T,>(path: string): Promise<T> => {
    const response = await fetch(`${process.env.API_URL}${path}`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
    if (!response.ok) throw new Error(`${path} responded with ${response.status}`);
    return ((await response.json()) as { data: T }).data;
  };
  loading ??= Promise.all([get<{ languages?: PageLanguages | null }>('/site-settings'), get<{ slug: string; language?: string }[]>('/pages?locale=en').catch(() => [])])
    .then(([settings, pages]) => {
      languages = { value: withCustomPages(settings.languages ?? {}, pages), at: Date.now() };
      return languages.value;
    })
    .catch(() => {
      // Try again in a few seconds rather than on every request
      languages = { value: languages?.value ?? {}, at: Date.now() - LANGUAGES_TTL + 5_000 };
      return languages.value;
    })
    .finally(() => {
      loading = null;
    });
  return loading;
};

const getLanguages = async (): Promise<PageLanguages> => {
  if (!languages) return loadLanguages();
  if (Date.now() - languages.at > LANGUAGES_TTL) void loadLanguages();
  return languages.value;
};

export const proxy = async (request: NextRequest) => {
  const url = request.nextUrl.clone();

  // A quick gate only. The admin layout checks the token with the API on every page.
  if (url.pathname.startsWith('/admin')) {
    if (url.pathname === ADMIN_LOGIN_PATH || request.cookies.has(ADMIN_COOKIE)) return NextResponse.next();
    url.pathname = ADMIN_LOGIN_PATH;
    return NextResponse.redirect(url);
  }

  const all = await getLanguages();

  if (url.pathname === '/') {
    // The homepage's own language when it has one; with Auto, the visitor's last choice, then the browser's
    const homepage = settingFor(all, '');
    url.pathname = `/${homepage.locale ?? detectLocale(request)}`;
    return NextResponse.redirect(url);
  }

  const locale = url.pathname.split('/')[1];
  const path = withoutLocale(url.pathname);
  const setting = settingFor(all, path);
  // Auto: the page stays in the language of its address, the one the visitor is browsing in
  if (!setting.locale || setting.locale === locale) return NextResponse.next();
  if (setting.button) {
    // A page with the button opens in its own language. The button switches only the page it was pressed on: the
    // page-locale cookie names that address, so other pages still open in theirs. Crawlers read both languages.
    // The cookie holds the address it was set for: one set on the homepage (/bn) is also sent to every /bn/... page
    if (switchedHere(request, url.pathname)) return NextResponse.next();
    if (CRAWLER.test(request.headers.get('user-agent') ?? '')) return NextResponse.next();
  }
  // A page without the button exists in one language only, so its other address always leads to it
  url.pathname = `/${setting.locale}${path}`;
  return NextResponse.redirect(url);
};

export const config = { matcher: ['/', '/admin/:path*', '/(en|bn)', '/(en|bn)/:path*'] };
