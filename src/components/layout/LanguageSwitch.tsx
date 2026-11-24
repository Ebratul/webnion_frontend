'use client';

import { usePathname } from 'next/navigation';
import { LOCALE_COOKIE, type Locale } from '@/i18n/config';
import { RichText } from '../ui/RichText';

const ONE_YEAR = 60 * 60 * 24 * 365;

export const LanguageSwitch = ({ locale, text, label }: { locale: Locale; text: string; label: string }) => {
  const target: Locale = locale === 'en' ? 'bn' : 'en';
  // Stays on the same page when switching language, not just the homepage
  const pathname = usePathname();

  // A full page load, not a client-side one: the choice is saved in a cookie first, and pages can open in a set language
  // (Website → Languages), so an address prefetched before the choice could still lead to the old language.
  return (
    <a
      href={pathname.replace(/^\/[^/]+/, `/${target}`)}
      hrefLang={target}
      lang={target}
      aria-label={label}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
      }}
      className="inline-flex h-9 items-center rounded-full px-3 text-sm font-medium sm:h-10 sm:px-4 bg-primary text-white transition-colors duration-200 hover:bg-primary-hover"
    >
      <RichText text={text} />
    </a>
  );
};
