import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import type { BlogPostSummary } from '@/lib/types';
import { BlogCard } from '../ui/BlogCard';
import { SecondaryLink } from '../ui/Button';
import { SectionHeading } from '../ui/SectionHeading';
import { RichText } from '../ui/RichText';

// The three newest posts. Nothing shows until the first post is published.
// afterPlain: the section above shares this one's background, so its bottom space already separates them (DESIGN.md)
export const BlogSection = ({ locale, t, posts, afterPlain = false }: { locale: Locale; t: Dictionary['blog']; posts: BlogPostSummary[]; afterPlain?: boolean }) => {
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="blog-title" className={afterPlain ? 'section-b' : 'section-y'}>
      <div className="container-page">
        <SectionHeading id="blog-title" title={t.sectionTitle} subtitle={t.sectionSubtitle} />
        <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <li key={post.id} className="reveal">
              <BlogCard post={post} locale={locale} t={t} />
            </li>
          ))}
        </ul>
        <div className="mt-10 flex justify-center">
          <SecondaryLink href={`/${locale}/insights`}><RichText text={t.viewAll} /></SecondaryLink>
        </div>
      </div>
    </section>
  );
};
