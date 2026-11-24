export const LOCALES = ['en', 'bn'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'locale';
// Set by the language button for the one page it was pressed on (the cookie's path is that page's address), so that page
// stays in the language the visitor picked while every other page opens in its own language (Website → Languages)
export const PAGE_LOCALE_COOKIE = 'page-locale';

export const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);
