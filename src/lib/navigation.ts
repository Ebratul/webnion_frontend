import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import type { LocalizedValue } from './admin/resources';
import type { ContactSettings } from './site';

// The header menu, the footer's link columns, social links and offices, as edited under Menu & Footer.
// Links are stored without the language: /contact becomes /en/contact or /bn/contact, and #pricing the homepage section.

export interface NavLink {
  label: LocalizedValue;
  href: string;
  children?: NavLink[];
}

export const SOCIAL_NETWORKS = ['facebook', 'instagram', 'linkedin', 'youtube', 'x', 'tiktok', 'whatsapp', 'telegram', 'messenger', 'pinterest', 'threads', 'github', 'behance', 'dribbble', 'website'] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

export const SOCIAL_LABELS: Record<SocialNetwork, string> = {
  facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', youtube: 'YouTube', x: 'X (Twitter)', tiktok: 'TikTok', whatsapp: 'WhatsApp',
  telegram: 'Telegram', messenger: 'Messenger', pinterest: 'Pinterest', threads: 'Threads', github: 'GitHub', behance: 'Behance', dribbble: 'Dribbble', website: 'Website',
};

export interface NavigationSettings {
  header: NavLink[];
  headerButton: { href: string };
  footerQuick: NavLink[];
  // Company: the business's brands and pages. Settings saved before this column existed have none, so the default fills in.
  footerCompany?: NavLink[];
  footerServices: NavLink[];
  socials: { network: SocialNetwork; url: string }[];
  offices: { name: LocalizedValue; address: LocalizedValue }[];
  // New pages the site has already put in this saved menu (see NEW_PAGES), so one the admin removed stays removed
  offered?: string[];
}

const both = (en: string, bn: string): LocalizedValue => ({ en, bn });

// The Company column until it is edited: the brand, the blog, the team and the privacy policy
export const defaultCompanyLinks = (en: Dictionary, bn: Dictionary, contact: ContactSettings): NavLink[] => [
  { label: both('Webnion', 'Webnion'), href: '/' },
  { label: both(en.blog.crumb, bn.blog.crumb), href: '/insights' },
  { label: both(en.nav.team, bn.nav.team), href: '/team' },
  { label: both(en.footer.privacy, bn.footer.privacy), href: contact.privacy },
];

// What the site showed before anything was saved, built from the current text so earlier edits carry over
export const defaultNavigation = (en: Dictionary, bn: Dictionary, contact: ContactSettings): NavigationSettings => {
  const nav = (key: keyof Dictionary['nav']) => both(en.nav[key], bn.nav[key]);
  return {
    header: [
      { label: nav('services'), href: '/service' },
      { label: nav('portfolio'), href: '/project' },
      { label: nav('products'), href: '/products' },
      { label: nav('pricing'), href: '/pricing' },
      { label: nav('caseStudies'), href: '/case-studies' },
      { label: nav('reviews'), href: '/reviews' },
      { label: nav('contact'), href: '/contact' },
      { label: nav('team'), href: '/team' },
    ],
    headerButton: { href: '/contact' },
    footerQuick: [
      { label: nav('portfolio'), href: '/project' },
      { label: nav('products'), href: '/products' },
      { label: nav('pricing'), href: '/pricing' },
    ],
    footerCompany: defaultCompanyLinks(en, bn, contact),
    footerServices: en.footer.serviceLinks.map((service, index) => ({ label: both(service.label, bn.footer.serviceLinks[index]?.label ?? service.label), href: `/services/${service.slug}` })),
    socials: [
      { network: 'facebook', url: contact.facebook },
      { network: 'instagram', url: contact.instagram },
    ],
    offices: [
      { name: both(en.footer.bangladesh, bn.footer.bangladesh), address: both(en.footer.bangladeshAddress, bn.footer.bangladeshAddress) },
      { name: both(en.footer.italy, bn.footer.italy), address: both(en.footer.italyAddress, bn.footer.italyAddress) },
    ],
    offered: [...NEW_PAGES.map((page) => page.key), COMPANY_RESET],
  };
};

// Pages added after the owner first saved the menu. Each is put into a saved header menu once, after the link named in
// `after` (or before Contact), and noted in `offered`, so removing it in Menu & Footer keeps it removed.
const NEW_PAGES = [{ key: 'reviews', href: '/reviews', label: 'reviews', after: '/case-studies' }] as const satisfies {
  key: string;
  href: string;
  label: keyof Dictionary['nav'];
  after: string;
}[];

const HEADER_LIMIT = 12;

export const withNewPages = (navigation: NavigationSettings, en: Dictionary, bn: Dictionary): NavigationSettings => {
  const offered = navigation.offered ?? [];
  const pending = NEW_PAGES.filter((page) => !offered.includes(page.key));
  if (pending.length === 0) return navigation;

  const header = [...navigation.header];
  for (const page of pending) {
    if (header.length >= HEADER_LIMIT || header.some((link) => link.href === page.href)) continue;
    const after = header.findIndex((link) => link.href === page.after);
    const contact = header.findIndex((link) => link.href === '/contact');
    const at = after >= 0 ? after + 1 : contact >= 0 ? contact : header.length;
    header.splice(at, 0, { label: both(en.nav[page.label], bn.nav[page.label]), href: page.href });
  }
  return { ...navigation, header, offered: [...offered, ...pending.map((page) => page.key)] };
};

// The Company column had been filled with every policy page, which the footer's bottom line already links to. It goes
// back to its four links (the brand, Insights, the team and the privacy policy) once; the privacy link already saved is
// kept, as it may point to the Privacy Policy page. Noted in `offered`, so later edits in Menu & Footer are kept.
const COMPANY_RESET = 'company-links-2026-11';

const withCompanyReset = (navigation: NavigationSettings, defaults: NavLink[]): NavigationSettings => {
  const offered = navigation.offered ?? [];
  if (offered.includes(COMPANY_RESET)) return { ...navigation, footerCompany: navigation.footerCompany ?? defaults };
  const privacy = navigation.footerCompany?.find((link) => /privacy/i.test(link.href) || /privacy/i.test(link.label.en));
  const footerCompany = defaults.map((link, index) => (index === defaults.length - 1 && privacy ? privacy : link));
  return { ...navigation, footerCompany, offered: [...offered, COMPANY_RESET] };
};

// A saved menu brought up to date: the Company column (added later, then reset once) and links to pages added since
export const withSavedUpdates = (navigation: NavigationSettings, en: Dictionary, bn: Dictionary, contact: ContactSettings): NavigationSettings =>
  withNewPages(withCompanyReset(navigation, defaultCompanyLinks(en, bn, contact)), en, bn);

export const isExternal = (href: string) => /^(https?:|mailto:|tel:)/.test(href);

// Pages that moved: menus saved before the move still hold the old address
const MOVED = [{ from: /^\/blog(?=[/?#]|$)/, to: '/insights' }];
export const currentPath = (href: string) => MOVED.reduce((path, move) => path.replace(move.from, move.to), href);

// The blog is called Insights. A saved link to it that still has the old default name gets the new one; a name the admin
// chose themselves, such as "Articles", is kept.
const RENAMED: { path: RegExp; from: LocalizedValue; to: LocalizedValue }[] = [
  { path: /^\/insights(?=[/?#]|$)/, from: { en: 'blog', bn: 'ব্লগ' }, to: { en: 'Insights', bn: 'ইনসাইটস' } },
];
const currentLabel = (label: LocalizedValue, href: string): LocalizedValue => {
  const rename = RENAMED.find((item) => item.path.test(href));
  if (!rename) return label;
  return {
    en: label.en.trim().toLowerCase() === rename.from.en ? rename.to.en : label.en,
    bn: label.bn.trim() === rename.from.bn || label.bn.trim().toLowerCase() === rename.from.en ? rename.to.bn : label.bn,
  };
};

// Saved menus with old addresses and names show and save the new ones
export const withCurrentPaths = (navigation: NavigationSettings): NavigationSettings => {
  const lists = ['header', 'footerQuick', 'footerCompany', 'footerServices'] as const;
  const next = { ...navigation, headerButton: { href: currentPath(navigation.headerButton.href) } };
  for (const key of lists) {
    next[key] = navigation[key]?.map((link) => {
      const href = currentPath(link.href);
      return { label: currentLabel(link.label, href), href, ...(link.children ? { children: link.children.map((child) => { const path = currentPath(child.href); return { label: currentLabel(child.label, path), href: path }; }) } : {}) };
    }) as NavLink[];
  }
  return next;
};

// Turns a stored link into one for the current language
export const resolveHref = (rawHref: string, locale: Locale) => {
  const href = currentPath(rawHref);
  if (href.startsWith('#')) return `/${locale}${href}`;
  if (href.startsWith('/') && !/^\/(en|bn|images|uploads)(\/|$)/.test(href)) return `/${locale}${href === '/' ? '' : href}`;
  return href;
};

export interface ResolvedLink {
  label: string;
  href: string;
  external: boolean;
  children?: ResolvedLink[];
}

export const localizeLinks = (links: NavLink[], locale: Locale): ResolvedLink[] =>
  links.map((link) => ({ label: link.label[locale] || link.label.en, href: resolveHref(link.href, locale), external: isExternal(link.href), ...(link.children?.length ? { children: localizeLinks(link.children, locale) } : {}) }));
