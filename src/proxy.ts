import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from '@/i18n/config';
import { ADMIN_COOKIE, ADMIN_LOGIN_PATH } from '@/lib/admin/constants';
import { localesForPath, withoutLocale, type PageLanguages } from '@/lib/pageLanguages';

const detectLocale = (request: NextRequest) => {
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  if (saved && isLocale(saved)) return saved;

  const preferred = request.headers.get('accept-language')?.split(',')[0]?.trim().slice(0, 2).toLowerCase();
  return preferred && isLocale(preferred) ? preferred : DEFAULT_LOCALE;
};

// The languages each page is shown in (Website → Languages), kept for 30 seconds. An expired copy is still used while a
// fresh one loads, so a visitor never waits for the API; if the API cannot be reached every page stays in both languages.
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

  if (url.pathname === '/') {
    // The visitor's language, unless the homepage is shown in only one
    const allowed = localesForPath(await getLanguages(), '');
    const preferred = detectLocale(request);
    url.pathname = `/${allowed.includes(preferred) ? preferred : allowed[0]!}`;
    return NextResponse.redirect(url);
  }

  // A page shown in one language only: its address in the other language goes to it, keeping the rest of the address
  const locale = url.pathname.split('/')[1] as Locale;
  const path = withoutLocale(url.pathname);
  const allowed = localesForPath(await getLanguages(), path);
  if (allowed.includes(locale)) return NextResponse.next();
  url.pathname = `/${allowed[0]}${path}`;
  return NextResponse.redirect(url);
};

export const config = { matcher: ['/', '/admin/:path*', '/(en|bn)', '/(en|bn)/:path*'] };
