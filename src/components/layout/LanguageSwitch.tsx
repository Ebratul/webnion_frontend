'use client';

import { usePathname } from 'next/navigation';
import { LOCALE_COOKIE, PAGE_LOCALE_COOKIE, type Locale } from '@/i18n/config';
import { RichText } from '../ui/RichText';

const ONE_YEAR = 60 * 60 * 24 * 365;

export const LanguageSwitch = ({ locale, text, label }: { locale: Locale; text: string; label: string }) => {
  const target: Locale = locale === 'en' ? 'bn' : 'en';
  // Stays on the same page when switching language, not just the homepage
  const pathname = usePathname();

  const href = pathname.replace(/^\/[^/]+/, `/${target}`);

  // Pages can open in a set language (Website → Languages). The button switches this page only: a cookie limited to the
  // page's address in the other language lets it through, for this visit, while other pages keep opening in their own.
  // The last choice is also kept for the homepage when it is on Auto. A full page load, not a client-side one, so an
  // address prefetched before the cookie was set cannot lead back to the old language.
  return (
    <a
      href={href}
      hrefLang={target}
      lang={target}
      aria-label={label}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
        document.cookie = `${PAGE_LOCALE_COOKIE}=${encodeURIComponent(href)}; path=${href}; samesite=lax`;
      }}
      className="inline-flex h-9 items-center rounded-full px-3 text-sm font-medium sm:h-10 sm:px-4 bg-primary text-white transition-colors duration-200 hover:bg-primary-hover"
    >
      <RichText text={text} />
    </a>
  );
};
