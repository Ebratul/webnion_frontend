import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { cache } from 'react';
import type { Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { getCustomPages, REVALIDATE_SECONDS } from './api';
import { DEFAULT_TAKA_PRICES, type TakaPrices } from './format';
import { buildContact, DEFAULT_BRAND, DEFAULT_CONTACT, DEFAULT_IMAGES } from './site';
import { defaultNavigation, localizeLinks, withCurrentPaths, withSavedUpdates, type NavigationSettings } from './navigation';
import { localesForPath, settingFor, withCustomPages, type PageLanguages } from './pageLanguages';
import { DEFAULT_PRICING_PAGE, localizePricingPage, type PricingPageSettings } from './pricingPage';
import { applyTextOverrides, type TextOverrides } from './siteText';

export interface SiteSettings {
  contact: Partial<typeof DEFAULT_CONTACT> | null;
  images: Partial<typeof DEFAULT_IMAGES> | null;
  brand: Partial<typeof DEFAULT_BRAND> | null;
  homepage: { hidden: string[] } | null;
  navigation: NavigationSettings | null;
  options: SiteOptions | null;
  pricingPage?: PricingPageSettings | null;
  // Each page's language button and language (lib/pageLanguages.ts); a page not listed is Auto, with the button
  languages?: PageLanguages | null;
  text: Record<Locale, TextOverrides>;
}

export interface SiteOptions {
  whatsappButton: boolean;
  inquiryEmails: string[];
  budgets: { en: string; bn: string }[];
  takaPrices?: TakaPrices;
}

const EMPTY: SiteSettings = { contact: null, images: null, brand: null, homepage: null, navigation: null, options: null, text: { en: {}, bn: {} } };

// Once per render, however many components ask
const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const response = await fetch(`${process.env.API_URL}/site-settings`, { next: { revalidate: REVALIDATE_SECONDS, tags: ['site'] } });
    if (!response.ok) throw new Error(`Site settings API responded with ${response.status}`);
    const body: { data: SiteSettings } = await response.json();
    return body.data;
  } catch (error) {
    if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return EMPTY;
    // As with the homepage data: throwing keeps the last good page, instead of caching one without the admin's edits
    throw error;
  }
});

export const getSiteDictionary = cache(async (locale: Locale) => {
  const settings = await getSettings();
  const dictionary = applyTextOverrides(getDictionary(locale), settings.text[locale]);
  // The budget choices are a list the admin sets under Contact & Links, so they can be added and removed, not only renamed
  const budgets = settings.options?.budgets;
  if (!budgets?.length) return dictionary;
  return { ...dictionary, contactPage: { ...dictionary.contactPage, form: { ...dictionary.contactPage.form, budgets: budgets.map((budget) => budget[locale] || budget.en) } } };
});

export const getContact = cache(async () => buildContact({ ...DEFAULT_CONTACT, ...(await getSettings()).contact }));

export const getSiteImages = cache(async () => ({ ...DEFAULT_IMAGES, ...(await getSettings()).images }));

export const getBrand = cache(async () => ({ ...DEFAULT_BRAND, ...(await getSettings()).brand }));

// The admin panel must open even when the API cannot be reached, so it falls back to the original brand
export const getBrandOrDefault = async () => getBrand().catch(() => DEFAULT_BRAND);

// The Pricing page's lists in the current language: saved in the admin panel, or the built-in ones
export const getPricingPage = cache(async (locale: Locale) => localizePricingPage((await getSettings()).pricingPage ?? DEFAULT_PRICING_PAGE, locale));

export const getOptions = cache(async () => {
  const options = (await getSettings()).options;
  return { whatsappButton: true, ...options, takaPrices: { ...DEFAULT_TAKA_PRICES, ...options?.takaPrices } };
});

// Saved menus, or the ones the site showed before, in the current language
export const getNavigationSettings = cache(async (): Promise<NavigationSettings> => {
  const settings = await getSettings();
  const [en, bn] = await Promise.all([getSiteDictionary('en'), getSiteDictionary('bn')]);
  const contact = { ...DEFAULT_CONTACT, ...settings.contact };
  const saved = settings.navigation && withCurrentPaths(settings.navigation);
  if (!saved) return defaultNavigation(en, bn, contact);
  return withSavedUpdates(saved, en, bn, contact);
});

export const getNavigation = cache(async (locale: Locale) => {
  const navigation = await getNavigationSettings();
  return {
    header: localizeLinks(navigation.header, locale),
    headerButton: localizeLinks([{ label: { en: '', bn: '' }, href: navigation.headerButton.href }], locale)[0]!,
    footerQuick: localizeLinks(navigation.footerQuick, locale),
    footerCompany: localizeLinks(navigation.footerCompany ?? [], locale),
    footerServices: localizeLinks(navigation.footerServices, locale),
    socials: navigation.socials,
    offices: navigation.offices.map((office) => ({ name: office.name[locale] || office.name.en, address: office.address[locale] || office.address.en })),
  };
});

export type SiteNavigation = Awaited<ReturnType<typeof getNavigation>>;

// The Languages screen's settings, with custom pages written in one language fixed to it
export const getPageLanguages = cache(async (): Promise<PageLanguages> => {
  const [settings, pages] = await Promise.all([getSettings(), getCustomPages('en')]);
  return withCustomPages(settings.languages ?? {}, pages);
});

// A page's own address and its language versions for search engines: both, or only its one language when the page has
// no language button. x-default, the version for everyone else, is the page's language (English when Auto).
// path is the address without its language, such as '/project' or '' for the homepage.
export const pageAlternates = async (locale: Locale, path: string) => {
  const languages = await getPageLanguages();
  const locales = localesForPath(languages, path);
  const first = settingFor(languages, path).locale ?? 'en';
  return {
    canonical: `/${locale}${path}`,
    languages: { ...Object.fromEntries(locales.map((code) => [code, `/${code}${path}`])), 'x-default': `/${first}${path}` },
  };
};

export const getHiddenSections = cache(async () => new Set((await getSettings()).homepage?.hidden ?? []));
