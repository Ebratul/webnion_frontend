import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageBanner } from '@/components/layout/PageBanner';
import { PageShell } from '@/components/layout/PageShell';
import { BlogCard } from '@/components/ui/BlogCard';
import { FilterChips } from '@/components/ui/FilterChips';
import { ShowMoreGrid } from '@/components/ui/ShowMoreGrid';
import { isLocale } from '@/i18n/config';
import { getBlogPosts } from '@/lib/api';
import { getBrand, getSiteDictionary } from '@/lib/siteSettings';

export const revalidate = 60;

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tag?: string; category?: string }>;
};

export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const [t, brand] = await Promise.all([getSiteDictionary(locale).then((dictionary) => dictionary.blog), getBrand()]);
  const title = `${t.title} | ${brand.siteName}`;
  return {
    title,
    description: t.subtitle,
    alternates: { canonical: `/${locale}/insights`, languages: { en: '/en/insights', bn: '/bn/insights', 'x-default': '/en/insights' } },
    openGraph: { title, description: t.subtitle, url: `/${locale}/insights`, siteName: brand.siteName, type: 'website' },
  };
};

export default async function BlogPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const { tag, category } = await searchParams;
  const dictionary = await getSiteDictionary(locale);
  const t = dictionary.blog;
  const basePath = `/${locale}/insights`;

  const all = await getBlogPosts(locale);
  // Categories in use, the ones with most posts first
  const counts = new Map<string, number>();
  for (const post of all) if (post.category) counts.set(post.category, (counts.get(post.category) ?? 0) + 1);
  const categories = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], locale)).map(([name]) => name);
  const active = category && counts.has(category) ? category : undefined;
  const topic = tag?.trim().toLowerCase();
  const posts = all.filter((post) => (!active || post.category === active) && (!topic || post.tags.some((item) => item.toLowerCase() === topic)));
  // Opened from a topic link: say which topic, with a way back to everything
  const topicLabel = topic ? all.flatMap((post) => post.tags).find((item) => item.toLowerCase() === topic) ?? tag : null;

  return (
    <PageShell locale={locale}>
      <PageBanner titleLines={[t.title]} subtitle={t.subtitle} homeHref={`/${locale}`} homeLabel={dictionary.nav.home} crumb={t.crumb} />

      <div className="container-page section-y">
        {categories.length > 0 && (
          <FilterChips
            label={t.categories}
            chips={[
              { key: 'all', label: t.allTags, href: basePath, active: !active && !topic },
              ...categories.map((name) => ({ key: name, label: name, href: `${basePath}?category=${encodeURIComponent(name)}`, active: active === name })),
            ]}
          />
        )}

        {topicLabel && (
          <p className="mb-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm">
            <span className="text-muted">{t.showingTag}:</span>
            <span className="font-medium">{topicLabel}</span>
            <Link href={active ? `${basePath}?category=${encodeURIComponent(active)}` : basePath} scroll={false} className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline dark:text-accent">
              {t.allTags}
            </Link>
          </p>
        )}

        {posts.length === 0 ? (
          <p className="py-16 text-center text-muted">{t.empty}</p>
        ) : (
          // A new topic starts again from the first twelve
          <ShowMoreGrid key={`${active ?? 'all'}-${topic ?? ''}`} className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" moreLabel={t.showMore} statusLabel={t.showing} locale={locale}>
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
