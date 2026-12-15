'use client';

import { ArrowUpRight, ChevronDown, Mail, Menu, Phone, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { memo, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import type { BrandSettings } from '@/lib/site';
import { SOCIAL_LABELS, type ResolvedLink, type SocialNetwork } from '@/lib/navigation';
import { settingFor, withoutLocale, type PageLanguages } from '@/lib/pageLanguages';
import { PrimaryLink } from '../ui/Button';
import { SocialIcon } from '../ui/SocialIcon';
import { LanguageSwitch } from './LanguageSwitch';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { RichText, plainText } from '../ui/RichText';

interface HeaderProps {
  locale: Locale;
  nav: Dictionary['nav'];
  a11y: Dictionary['a11y'];
  brand: BrandSettings;
  links: ResolvedLink[];
  button: ResolvedLink;
  // Shown at the foot of the phone menu
  contact: { email: string; phone: string; phoneLabel: string };
  socials: { network: SocialNetwork; url: string }[];
  // Each page's language setting (Website → Languages): the language button shows only on pages that have it
  languages: PageLanguages;
}

// The menu's links. Memoised, so pressing the menu button re-renders only the panel's frame, not every link, and the
// slide starts on the next frame.
const DrawerLinks = memo(function DrawerLinks({ links, pathname, locale, onNavigate }: { links: ResolvedLink[]; pathname: string; locale: Locale; onNavigate: () => void }) {
  const number = new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-US', { minimumIntegerDigits: 2 });
  return (
    <ul>
      {links.map((link, index) => {
        const current = pathname === link.href;
        return (
          <li key={`${link.href}-${link.label}`} className="menu-item border-b border-line/70" style={{ '--item': index + 1 } as CSSProperties}>
            <Link
              href={link.href}
              {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              onClick={onNavigate}
              aria-current={current ? 'page' : undefined}
              className={`group/item flex min-h-14 items-center gap-4 py-2 text-xl font-medium transition-colors duration-200 [&:lang(en)]:tracking-[-0.02em] ${
                current ? 'text-primary dark:text-accent' : 'text-fg hover:text-primary dark:hover:text-accent'
              }`}
            >
              <span aria-hidden className={`w-6 shrink-0 text-xs font-medium tabular-nums ${current ? 'text-primary dark:text-accent' : 'text-muted'}`}>
                {number.format(index + 1)}
              </span>
              <span className="min-w-0 flex-1 transition-transform duration-300 group-hover/item:translate-x-1"><RichText text={link.label} /></span>
              {current ? (
                <span aria-hidden className="size-2 rounded-full bg-primary shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_22%,transparent)]" />
              ) : (
                <ArrowUpRight aria-hidden className="size-[1.125rem] text-muted transition-[translate,color] duration-300 group-hover/item:-translate-y-0.5 group-hover/item:translate-x-0.5 group-hover/item:text-primary dark:group-hover/item:text-accent" />
              )}
            </Link>
            {!!link.children?.length && <details className="mb-3 ml-10"><summary className="cursor-pointer py-2 text-sm font-medium text-muted">{locale === "bn" ? "আরও দেখুন" : "Submenu"}</summary><ul className="space-y-1 border-l border-line pl-3">{link.children.map((child) => <li key={`${child.href}-${child.label}`}><Link href={child.href} {...(child.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} onClick={onNavigate} aria-current={pathname === child.href ? "page" : undefined} className="block py-2.5 text-sm hover:text-accent aria-[current=page]:text-accent"><RichText text={child.label} /></Link></li>)}</ul></details>}
          </li>
        );
      })}
    </ul>
  );
});

export const Header = ({ locale, nav, a11y, brand, links, button, contact, socials, languages }: HeaderProps) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Nine links fit beside the buttons from 1280px. A longer menu (custom pages added to it) keeps the menu button up to
  // 1536px, so the links never run into the buttons.
  const crowded = links.length + links.filter((link) => link.children?.length).length > 9;
  const languageButton = settingFor(languages, withoutLocale(pathname)).button;
  const drawer = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const [scrolled, setScrolled] = useState(false);
  // On the homepage the header sits on the hero's background until the page scrolls
  const overHero = pathname === `/${locale}` && !scrolled && !open;

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  // The menu is a panel over the page: the page underneath stays still, Escape closes it, Tab stays inside it, and focus
  // goes back to the menu button when it closes
  useEffect(() => {
    if (!open) {
      if (wasOpen.current) toggle.current?.focus({ preventScroll: true });
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const root = document.documentElement;
    const before = root.style.overflow;
    const panel = drawer.current;
    // Locking the page and moving focus both make the browser do work, so they wait until the panel has slid in and the
    // slide gets every frame. Until then the dimmed page does not take scroll gestures (touch-none).
    const settleTimer = window.setTimeout(() => {
      root.style.overflow = 'hidden';
      panel?.querySelector<HTMLElement>('nav a')?.focus({ preventScroll: true });
    }, 420);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(settleTimer);
      root.style.overflow = before;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const close = useCallback(() => setOpen(false), []);

  // A page change closes the menu, including one made with the browser's back button
  useEffect(() => setOpen(false), [pathname]);


  return (
    <>
    {/* The header is fixed, so it is out of the page's flow. This keeps its place, and the hero slides up behind it. */}
    <div aria-hidden className="h-[calc(4.5rem+1px)] xl:h-[calc(5rem+1px)]" />
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color] duration-300 [will-change:transform] ${
        overHero ? 'border-transparent bg-transparent' : 'border-line bg-bg dark:border-transparent dark:bg-black'
      }`}
    >
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-2 sm:gap-4 xl:h-20">
        <Logo locale={locale} brand={brand} />

        <nav aria-label={plainText(a11y.primaryNav)} className={`hidden ${crowded ? '2xl:block' : 'xl:block'}`}>
          <ul className="flex items-center gap-3.5">
            {links.map((link) => (
              <li key={`${link.href}-${link.label}`} className="group/nav relative flex items-center gap-1">
                <Link href={link.href} {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} aria-current={pathname === link.href ? 'page' : undefined} className="text-sm font-medium text-fg/90 transition-colors duration-200 hover:text-accent aria-[current=page]:text-accent">
                  <RichText text={link.label} />
                </Link>
                {!!link.children?.length && <><button type="button" aria-label={`${plainText(link.label)} submenu`} className="grid size-6 place-items-center text-muted"><ChevronDown className="size-3.5" /></button><ul className="invisible absolute left-0 top-full z-50 min-w-48 max-w-72 translate-y-1 rounded-xl border border-line bg-bg p-2 opacity-0 shadow-xl transition-all duration-200 group-hover/nav:visible group-hover/nav:translate-y-0 group-hover/nav:opacity-100 group-focus-within/nav:visible group-focus-within/nav:translate-y-0 group-focus-within/nav:opacity-100">{link.children.map((child) => <li key={`${child.href}-${child.label}`}><Link href={child.href} {...(child.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} aria-current={pathname === child.href ? "page" : undefined} className="block rounded-lg px-3 py-2.5 text-sm text-fg hover:bg-surface-2 hover:text-accent aria-[current=page]:text-accent"><RichText text={child.label} /></Link></li>)}</ul></>}
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {languageButton && <LanguageSwitch locale={locale} text={nav.switchLanguage} label={nav.switchLanguageLabel} />}
          <ThemeToggle label={a11y.toggleTheme} />
          <div className="hidden xl:block">
            <PrimaryLink size="xs" href={button.href}><RichText text={nav.cta} /></PrimaryLink>
          </div>
          <button
            ref={toggle}
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={plainText(open ? a11y.closeMenu : a11y.openMenu)}
            className={`grid size-9 place-items-center rounded-full bg-primary text-white transition-colors duration-200 hover:bg-primary-hover sm:size-10 ${crowded ? '2xl:hidden' : 'xl:hidden'}`}
          >
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
      </div>

    </header>

    {/* Phones and tablets: the menu slides in from the right over a dimmed page. It stays in the page while
        closed, hidden and out of the tab order, so it can slide out again instead of vanishing. Numbered links in large
        type, then the ways to get in touch and the main button, kept at the foot so the thumb finds them. */}
    <div className={crowded ? '2xl:hidden' : 'xl:hidden'}>
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`menu-backdrop fixed inset-0 z-50 touch-none bg-black/60 ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <div
        ref={drawer}
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label={plainText(a11y.primaryNav)}
        inert={!open}
        data-open={open ? '' : undefined}
        className={`menu-drawer fixed inset-y-0 right-0 z-50 flex w-[min(23rem,88vw)] flex-col rounded-l-[1.75rem] border-l border-line bg-bg shadow-[-24px_0_60px_-20px_rgb(0_0_0/0.5)] dark:bg-[#0b0b10] ${
          open ? 'translate-x-0 visible' : 'invisible translate-x-full'
        }`}
      >
        {/* A soft glow of the brand colour behind the top corner, drawn as a gradient: a blur filter would be repainted on
            every frame of the slide */}
        <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(18rem_15rem_at_100%_0%,color-mix(in_srgb,var(--primary)_24%,transparent),transparent_70%)]" />

        <div className="relative flex h-[4.5rem] shrink-0 items-center justify-between gap-3 px-5">
          <Logo locale={locale} brand={brand} />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={plainText(a11y.closeMenu)}
            className="grid size-10 place-items-center rounded-full border border-line bg-fg/[0.04] text-fg transition-[background-color,border-color,rotate] duration-300 hover:rotate-90 hover:border-primary hover:bg-primary hover:text-white"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        <nav aria-label={plainText(a11y.primaryNav)} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 pt-3">
          <p className="menu-item mb-1 flex items-center gap-3 text-[0.6875rem] font-semibold uppercase text-muted [&:lang(en)]:tracking-[0.18em]" style={{ '--item': 0 } as CSSProperties}>
            <RichText text={nav.menu} />
            <span aria-hidden className="h-px flex-1 bg-line" />
          </p>
          <DrawerLinks links={links} pathname={pathname} locale={locale} onNavigate={close} />
        </nav>

        <div className="menu-item relative shrink-0 border-t border-line bg-fg/[0.02] px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5" style={{ '--item': links.length + 1 } as CSSProperties}>
          <p className="text-[0.6875rem] font-semibold uppercase text-muted [&:lang(en)]:tracking-[0.18em]"><RichText text={nav.getInTouch} /></p>
          <div className="mt-3 flex items-end justify-between gap-3">
            <ul className="min-w-0 space-y-1.5 text-sm">
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`} className="inline-flex min-h-7 max-w-full items-center gap-2.5 text-fg/85 transition-colors duration-200 hover:text-primary dark:hover:text-accent">
                    <Mail aria-hidden className="size-4 shrink-0 text-accent" />
                    <span className="truncate">{contact.email}</span>
                  </a>
                </li>
              )}
              {contact.phoneLabel && (
                <li>
                  <a href={`tel:${contact.phone}`} dir="ltr" className="inline-flex min-h-7 items-center gap-2.5 text-fg/85 transition-colors duration-200 hover:text-primary dark:hover:text-accent">
                    <Phone aria-hidden className="size-4 shrink-0 text-accent" />
                    {contact.phoneLabel}
                  </a>
                </li>
              )}
            </ul>
            {socials.length > 0 && (
              <ul className="flex shrink-0 gap-2">
                {socials.slice(0, 3).map(({ network, url }) => (
                  <li key={`${network}-${url}`}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={SOCIAL_LABELS[network]}
                      className="grid size-9 place-items-center rounded-full border border-line text-fg transition-colors duration-200 hover:border-primary hover:bg-primary hover:text-white"
                    >
                      <SocialIcon network={network} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link
            href={button.href}
            onClick={() => setOpen(false)}
            className="group/cta mt-5 flex min-h-[3.25rem] w-full items-center justify-between gap-2 rounded-full bg-primary py-1.5 pl-6 pr-1.5 text-sm font-semibold text-white shadow-[0_14px_30px_-14px_var(--primary)] transition-colors duration-200 hover:bg-primary-hover"
          >
            <RichText text={nav.cta} />
            <span aria-hidden className="grid size-10 place-items-center rounded-full bg-black text-white transition-transform duration-300 group-hover/cta:rotate-45">
              <ArrowUpRight className="size-4" />
            </span>
          </Link>
        </div>
      </div>
    </div>
    </>
  );
};
