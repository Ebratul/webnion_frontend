'use client';

import { ArrowUpRight, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import type { BrandSettings } from '@/lib/site';
import type { ResolvedLink } from '@/lib/navigation';
import { PrimaryLink } from '../ui/Button';
import { LanguageSwitch } from './LanguageSwitch';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  locale: Locale;
  nav: Dictionary['nav'];
  a11y: Dictionary['a11y'];
  brand: BrandSettings;
  links: ResolvedLink[];
  button: ResolvedLink;
}

export const Header = ({ locale, nav, a11y, brand, links, button }: HeaderProps) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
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
    root.style.overflow = 'hidden';
    const panel = drawer.current;
    // After the slide has started, so the browser does not jump to the link
    const focusTimer = window.setTimeout(() => panel?.querySelector<HTMLElement>('nav a')?.focus({ preventScroll: true }), 60);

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
      window.clearTimeout(focusTimer);
      root.style.overflow = before;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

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

        <nav aria-label={a11y.primaryNav} className="hidden xl:block">
          <ul className="flex items-center gap-3.5">
            {links.map((link) => (
              <li key={`${link.href}-${link.label}`}>
                <Link href={link.href} {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} aria-current={pathname === link.href ? 'page' : undefined} className="text-sm font-medium text-fg/90 transition-colors duration-200 hover:text-accent aria-[current=page]:text-accent">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <LanguageSwitch locale={locale} text={nav.switchLanguage} label={nav.switchLanguageLabel} />
          <ThemeToggle label={a11y.toggleTheme} />
          <div className="hidden xl:block">
            <PrimaryLink size="xs" href={button.href}>{nav.cta}</PrimaryLink>
          </div>
          <button
            ref={toggle}
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? a11y.closeMenu : a11y.openMenu}
            className="grid size-9 place-items-center rounded-full bg-primary text-white transition-colors duration-200 hover:bg-primary-hover sm:size-10 xl:hidden"
          >
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
      </div>

    </header>

    {/* Phones and tablets: the menu slides in from the right over a dimmed page. It stays in the page while closed, hidden
        and out of the tab order, so it can slide out again instead of vanishing. */}
    <div className="xl:hidden">
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`menu-backdrop fixed inset-0 z-50 bg-black/60 transition-opacity duration-300 ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <div
        ref={drawer}
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label={a11y.primaryNav}
        inert={!open}
        data-open={open ? '' : undefined}
        className={`menu-drawer fixed inset-y-0 right-0 z-50 flex w-[min(22rem,86vw)] flex-col border-l border-line bg-bg shadow-[-24px_0_60px_-20px_rgb(0_0_0/0.5)] dark:bg-[#0b0b10] ${
          open ? 'translate-x-0 visible' : 'invisible translate-x-full'
        }`}
      >
        <div className="flex h-[4.5rem] shrink-0 items-center justify-between gap-3 border-b border-line px-5">
          <Logo locale={locale} brand={brand} />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={a11y.closeMenu}
            className="grid size-9 place-items-center rounded-full bg-primary text-white transition-colors duration-200 hover:bg-primary-hover sm:size-10"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        <nav aria-label={a11y.primaryNav} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
          <ul className="space-y-1">
            {links.map((link, index) => {
              const current = pathname === link.href;
              return (
                <li key={`${link.href}-${link.label}`} className="menu-item" style={{ '--item': index } as CSSProperties}>
                  <Link
                    href={link.href}
                    {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    onClick={() => setOpen(false)}
                    aria-current={current ? 'page' : undefined}
                    className={`group/item relative flex min-h-12 items-center justify-between rounded-xl px-4 text-base font-medium transition-colors duration-200 ${
                      current ? 'bg-primary/10 text-primary dark:text-accent' : 'text-fg hover:bg-fg/[0.04]'
                    }`}
                  >
                    {current && <span aria-hidden className="absolute inset-y-3 left-0 w-[3px] rounded-full bg-primary" />}
                    {link.label}
                    <ArrowUpRight aria-hidden className="size-4 text-muted transition-transform duration-200 group-hover/item:-translate-y-0.5 group-hover/item:translate-x-0.5" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="menu-item shrink-0 border-t border-line p-5" style={{ '--item': links.length } as CSSProperties}>
          <Link
            href={button.href}
            onClick={() => setOpen(false)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_var(--primary)] transition-colors duration-200 hover:bg-primary-hover"
          >
            {nav.cta}
            <ArrowUpRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
    </div>
    </>
  );
};
