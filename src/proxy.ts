import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from '@/i18n/config';
import { ADMIN_COOKIE, ADMIN_LOGIN_PATH } from '@/lib/admin/constants';
import { settingFor, withoutLocale, type PageLanguages } from '@/lib/pageLanguages';

// The language the visitor chose with the language button, which wins over every page's default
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

// Search engines and link previews read both languages of a page with the language button as they are, so they are not
// sent to its opening language
const CRAWLER = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|lighthouse|pagespeed/i;

// The language each page opens in (Website → Languages), kept for 30 seconds. An expired copy is still used while a
// fresh one loads, so a visitor never waits for the API; if the API cannot be reached every page follows the visitor.
const LANGUAGES_TTL = 30_000;
let languages: { value: PageLanguages; at: number } | null = null;
let loading: Promise<PageLanguages> | null = null;

const loadLanguages = () => {
  loading ??= fetch(`${process.env.API_URL}/site-settings`, { cache: 'no-store', signal: AbortSignal.timeout(2500) })
    .then(async (response) => {
      if (!response.ok) throw new Error(`Site settings API responded with ${response.status}`);
      const body: { data?: { languages?: PageLanguages | null } } = await response.json();
      languages = { value: body.data?.languages ?? {}, at: Date.now() };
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
    // A homepage in one language goes there; otherwise the visitor's own choice, then the homepage's language, then the
    // browser's
    const homepage = settingFor(all, '');
    url.pathname = `/${homepage.button ? (chosenLocale(request) ?? homepage.locale ?? detectLocale(request)) : homepage.locale}`;
    return NextResponse.redirect(url);
  }

  const locale = url.pathname.split('/')[1];
  const path = withoutLocale(url.pathname);
  const setting = settingFor(all, path);
  // A page in one language (no language button): its address in the other language always leads to it, for everyone
  // A page with the button opens in its set language for a visitor who has not chosen one yet; both stay reachable with
  // the button, which saves the choice
  const target = setting.button ? (chosenLocale(request) || CRAWLER.test(request.headers.get('user-agent') ?? '') ? null : setting.locale) : setting.locale;
  if (!target || target === locale) return NextResponse.next();
  url.pathname = `/${target}${path}`;
  return NextResponse.redirect(url);
};

export const config = { matcher: ['/', '/admin/:path*', '/(en|bn)', '/(en|bn)/:path*'] };
