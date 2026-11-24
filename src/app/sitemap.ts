import type { MetadataRoute } from 'next';
import { LOCALES } from '@/i18n/config';
import { getBlogPosts, getCustomPages, getHomeData } from '@/lib/api';
import { defaultLocaleFor, type PageLanguages } from '@/lib/pageLanguages';
import { SITE_URL } from '@/lib/site';
import { getPageLanguages } from '@/lib/siteSettings';

// Both languages of every page; x-default is the language the page opens in (Website → Languages)
const entriesFor = (languages: PageLanguages, path: string, priority: number): MetadataRoute.Sitemap => {
  const first = defaultLocaleFor(languages, path) ?? 'en';
  return LOCALES.map((locale) => ({
    url: `${SITE_URL}/${locale}${path}`,
    changeFrequency: 'weekly',
    priority,
    alternates: { languages: { en: `${SITE_URL}/en${path}`, bn: `${SITE_URL}/bn${path}`, 'x-default': `${SITE_URL}/${first}${path}` } },
  }));
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const languages = await getPageLanguages().catch(() => ({}));
  const entries = (path: string, priority: number) => entriesFor(languages, path, priority);
  const { services, projects, caseStudies } = await getHomeData('en');
  // A sitemap without the blog is better than none when the API is down
  const posts = await getBlogPosts('en').catch(() => []);
  const pages = await getCustomPages('en');

  return [
    ...entries('', 1),
    ...entries('/service', 0.8),
    ...entries('/project', 0.8),
    ...entries('/products', 0.8),
    ...entries('/contact', 0.8),
    ...entries('/case-studies', 0.8),
    ...entries('/reviews', 0.8),
    ...entries('/team', 0.8),
    ...entries('/insights', 0.8),
    ...entries('/pricing', 0.8),
    ...services.flatMap((service) => entries(`/services/${service.slug}`, 0.7)),
    ...projects.flatMap((project) => entries(`/project/${project.slug}`, 0.7)),
    ...caseStudies.flatMap((study) => entries(`/case-studies/${study.slug}`, 0.7)),
    ...pages.flatMap((page) => entries(`/${page.slug}`, 0.4).map((entry) => ({ ...entry, lastModified: page.updatedAt }))),
    ...posts.flatMap((post) => entries(`/insights/${post.slug}`, 0.7).map((entry) => ({ ...entry, ...(post.publishedAt ? { lastModified: post.publishedAt } : {}) }))),
  ];
}
