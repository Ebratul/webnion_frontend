import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHero } from '@/components/layout/PageHero';
import { PageShell } from '@/components/layout/PageShell';
import { ContentBlocks } from '@/components/ui/ContentBlocks';
import { isLocale } from '@/i18n/config';
import { getCustomPage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { getBrand, getSiteDictionary } from '@/lib/siteSettings';
import { RichText, plainText } from '@/components/ui/RichText';

export const revalidate = 60;

type PageProps = { params: Promise<{ locale: string; page: string }> };

// Only addresses a page could have reach the API; anything else is a 404 straight away
const isPageSlug = (slug: string) => /^[a-z0-9-]{1,160}$/.test(slug);

export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const { locale, page: slug } = await params;
  if (!isLocale(locale) || !isPageSlug(slug)) return {};
  const [page, brand] = await Promise.all([getCustomPage(slug, locale), getBrand()]);
  if (!page) return {};
  const title = `${page.title} | ${brand.siteName}`;
  const path = `/${slug}`;
  return {
    title: plainText(title),
    description: plainText(page.summary || undefined),
    alternates: { canonical: `/${locale}${path}`, languages: { en: `/en${path}`, bn: `/bn${path}`, 'x-default': `/en${path}` } },
    openGraph: { title: plainText(title), description: plainText(page.summary || undefined), url: `/${locale}${path}`, siteName: brand.siteName, type: 'article' },
  };
};

// Pages written under Website → Pages in the admin panel, such as Privacy Policy or Terms and Conditions
export default async function CustomPageView({ params }: PageProps) {
  const { locale, page: slug } = await params;
  if (!isLocale(locale) || !isPageSlug(slug)) notFound();

  const page = await getCustomPage(slug, locale);
  if (!page) notFound();

  const dictionary = await getSiteDictionary(locale);
  const t = dictionary.customPage;

  return (
    <PageShell locale={locale}>
      <PageHero title={page.title} homeHref={`/${locale}`} homeLabel={dictionary.nav.home} crumb={page.title} />

      <div className="container-page section-y max-w-3xl">
        {page.summary && <p className="text-base leading-relaxed text-muted sm:text-lg"><RichText text={page.summary} /></p>}

        <p className={`${page.summary ? 'mt-4' : ''} flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted`}>
          <span>
            <RichText text={t.updated} />: <time dateTime={page.updatedAt}><RichText text={formatDate(page.updatedAt, locale)} /></time>
          </span>
          {page.contentLocale !== locale && <span lang="bn"><RichText text={t.englishOnly} /></span>}
        </p>

        <article lang={page.contentLocale} className="mt-6 rounded-3xl border border-line bg-surface p-6 sm:p-8">
          <ContentBlocks blocks={page.content} locale={page.contentLocale} />
        </article>

        <Link href={`/${locale}`} className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm text-muted transition-colors duration-200 hover:text-accent">
          <ArrowLeft aria-hidden className="size-4" />
          <RichText text={t.back} />
        </Link>
      </div>
    </PageShell>
  );
}
