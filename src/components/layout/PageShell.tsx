import type { ReactNode } from 'react';
import type { Locale } from '@/i18n/config';
import { getAiPublicConfig, getCustomPages } from '@/lib/api';
import { getBrand, getContact, getNavigation, getOptions, getPageLanguages, getSiteDictionary } from '@/lib/siteSettings';
import { ChatWidget } from '../chat/ChatWidget';
import { ReplayOnNavigate } from '../ui/ReplayOnNavigate';
import { Footer } from './Footer';
import { Header } from './Header';
import { WhatsAppButton } from './WhatsAppButton';
import { RichText } from '../ui/RichText';

export const PageShell = async ({ locale, children }: { locale: Locale; children: ReactNode }) => {
  const [t, contact, brand, navigation, options, assistant, pages, languages] = await Promise.all([
    getSiteDictionary(locale),
    getContact(),
    getBrand(),
    getNavigation(locale),
    getOptions(),
    getAiPublicConfig(locale),
    getCustomPages(locale),
    getPageLanguages(),
  ]);

  // The menu's own links, then custom pages marked "Link in the header menu" that it does not already have
  const headerLinks = [
    ...navigation.header,
    ...pages
      .filter((page) => page.inHeader)
      .map((page) => ({ label: page.title, href: `/${locale}/${page.slug}`, external: false }))
      .filter((page) => !navigation.header.some((link) => link.href === page.href)),
  ];

  return (
    <>
      <ReplayOnNavigate />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
      >
        <RichText text={t.a11y.skipToContent} />
      </a>
      <Header locale={locale} nav={t.nav} a11y={t.a11y} brand={brand} links={headerLinks} button={navigation.headerButton} contact={{ email: contact.email, phone: contact.phoneBd, phoneLabel: contact.phoneBdLabel }} socials={navigation.socials} languages={languages} />
      <main id="main">{children}</main>
      <Footer locale={locale} t={t.footer} nav={t.nav} label={t.a11y.footerNav} contact={contact} brand={brand} navigation={navigation} pages={pages.filter((page) => page.inFooter)} />
      {options.whatsappButton && <WhatsAppButton label={t.a11y.whatsapp} href={contact.whatsapp} />}
      {assistant.available && (
        <ChatWidget locale={locale} t={t.chat} inquiryErrors={t.inquiry.errors} config={assistant} endpoint={`${process.env.NEXT_PUBLIC_API_URL}/ai/chat`} storageKey={`webnion-chat-${locale}`} aboveWhatsApp={options.whatsappButton} />
      )}
    </>
  );
};
