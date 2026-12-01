import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageBanner } from '@/components/layout/PageBanner';
import { PageShell } from '@/components/layout/PageShell';
import { BlogCard } from '@/components/ui/BlogCard';
import { FilterChips } from '@/components/ui/FilterChips';
import { ShowMoreGrid } from '@/components/ui/ShowMoreGrid';
import { isLocale } from '@/i18n/config';
import { getBlogPosts } from '@/lib/api';
import { getBrand, getSiteDictionary, pageAlternates } from '@/lib/siteSettings';
import { RichText, plainText } from '@/components/ui/RichText';

export const revalidate = 60;

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
};

export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const [t, brand] = await Promise.all([getSiteDictionary(locale).then((dictionary) => dictionary.blog), getBrand()]);
  const title = `${t.title} | ${brand.siteName}`;
  return {
    title: plainText(title),
    description: plainText(t.subtitle),
    alternates: await pageAlternates(locale, '/insights'),
    openGraph: { title: plainText(title), description: plainText(t.subtitle), url: `/${locale}/insights`, siteName: brand.siteName, type: 'website' },
  };
};

export default async function BlogPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const { category } = await searchParams;
  const dictionary = await getSiteDictionary(locale);
  const t = dictionary.blog;
  const basePath = `/${locale}/insights`;

  // The chips are the posts' categories, the busiest first, in the visitor's language
  const all = await getBlogPosts(locale);
  const counts = new Map<string, number>();
  for (const post of all) if (post.category.trim()) counts.set(post.category.trim(), (counts.get(post.category.trim()) ?? 0) + 1);
  const categories = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name).slice(0, 20);
  const active = category ? categories.find((name) => name.toLowerCase() === category.toLowerCase()) : undefined;
  const posts = active ? all.filter((post) => post.category.trim() === active) : all;

  return (
    <PageShell locale={locale}>
      <PageBanner titleLines={[t.title]} subtitle={t.subtitle} homeHref={`/${locale}`} homeLabel={dictionary.nav.home} crumb={t.crumb} />

      <div className="container-page section-y">
        {categories.length > 0 && (
          <FilterChips
            label={t.categories}
            chips={[
              { key: 'all', label: t.allTags, href: basePath, active: !active },
              ...categories.map((name) => ({ key: name, label: name, href: `${basePath}?category=${encodeURIComponent(name)}`, active: name === active })),
            ]}
          />
        )}

        {posts.length === 0 ? (
          <p className="py-16 text-center text-muted"><RichText text={t.empty} /></p>
        ) : (
          // A new category starts again from the first twelve
          <ShowMoreGrid key={active ?? 'all'} className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" moreLabel={t.showMore} statusLabel={t.showing} locale={locale}>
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
