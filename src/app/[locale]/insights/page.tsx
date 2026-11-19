import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageBanner } from '@/components/layout/PageBanner';
import { PageShell } from '@/components/layout/PageShell';
import { BlogCard } from '@/components/ui/BlogCard';
import { ShowMoreGrid } from '@/components/ui/ShowMoreGrid';
import { isLocale } from '@/i18n/config';
import { getBlogPosts } from '@/lib/api';
import { getBrand, getSiteDictionary } from '@/lib/siteSettings';
import { RichText, plainText } from '@/components/ui/RichText';

export const revalidate = 60;

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tag?: string }>;
};

export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const [t, brand] = await Promise.all([getSiteDictionary(locale).then((dictionary) => dictionary.blog), getBrand()]);
  const title = `${t.title} | ${brand.siteName}`;
  return {
    title: plainText(title),
    description: plainText(t.subtitle),
    alternates: { canonical: `/${locale}/insights`, languages: { en: '/en/insights', bn: '/bn/insights', 'x-default': '/en/insights' } },
    openGraph: { title: plainText(title), description: plainText(t.subtitle), url: `/${locale}/insights`, siteName: brand.siteName, type: 'website' },
  };
};

export default async function BlogPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const { tag } = await searchParams;
  const dictionary = await getSiteDictionary(locale);
  const t = dictionary.blog;
  const basePath = `/${locale}/insights`;

  const all = await getBlogPosts(locale);
  const tags = [...new Set(all.flatMap((post) => post.tags))].slice(0, 20);
  const matching = tag ? all.filter((post) => post.tags.some((item) => item.toLowerCase() === tag.toLowerCase())) : all;
  const posts = matching;

  const chip = (active: boolean) =>
    `inline-flex min-h-9 items-center rounded-full border px-4 text-sm transition-colors duration-200 ${active ? 'border-primary bg-primary text-white' : 'border-line hover:border-primary hover:text-primary dark:hover:text-accent'}`;

  return (
    <PageShell locale={locale}>
      <PageBanner titleLines={[t.title]} subtitle={t.subtitle} homeHref={`/${locale}`} homeLabel={dictionary.nav.home} crumb={t.crumb} />

      <div className="container-page section-y">
        {tags.length > 0 && (
          <nav aria-label={plainText(t.tags)} className="mb-10 flex flex-wrap justify-center gap-2">
            <Link href={basePath} scroll={false} aria-current={!tag ? 'page' : undefined} className={chip(!tag)}><RichText text={t.allTags} /></Link>
            {tags.map((item) => (
              <Link key={item} href={`${basePath}?tag=${encodeURIComponent(item)}`} scroll={false} aria-current={tag === item ? 'page' : undefined} className={chip(tag?.toLowerCase() === item.toLowerCase())}>
                <RichText text={item} />
              </Link>
            ))}
          </nav>
        )}

        {posts.length === 0 ? (
          <p className="py-16 text-center text-muted"><RichText text={t.empty} /></p>
        ) : (
          // A new topic starts again from the first twelve
          <ShowMoreGrid key={tag?.toLowerCase() ?? 'all'} className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" moreLabel={t.showMore} statusLabel={t.showing} locale={locale}>
            {posts.map((post, index) => (
              <li key={post.id} className="reveal">
                <BlogCard post={post} locale={locale} t={t} priority={index < 3} level={2} keepScroll />
              </li>
            ))}
          </ShowMoreGrid>
        )}

      </div>
    </PageShell>
  );
}
