import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageBanner } from '@/components/layout/PageBanner';
import { PageShell } from '@/components/layout/PageShell';
import { FilterChips } from '@/components/ui/FilterChips';
import { ShowMoreGrid } from '@/components/ui/ShowMoreGrid';
import { ProjectCard } from '@/components/ui/ProjectCard';
import { isLocale } from '@/i18n/config';
import { getHomeData } from '@/lib/api';
import { isProjectType, PROJECT_TYPES, projectType } from '@/lib/projectTypes';
import { getSiteDictionary } from '@/lib/siteSettings';
import { RichText, plainText } from '@/components/ui/RichText';

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ type?: string }>;
};

export const revalidate = 60;

export const generateMetadata = async ({ params }: PageProps): Promise<Metadata> => {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = (await getSiteDictionary(locale)).projectPage;

  return {
    title: plainText(t.metaTitle),
    description: plainText(t.subtitle),
    alternates: { canonical: `/${locale}/project`, languages: { en: '/en/project', bn: '/bn/project', 'x-default': '/en/project' } },
    openGraph: { title: plainText(t.metaTitle), description: plainText(t.subtitle), url: `/${locale}/project`, siteName: 'Webnion', type: 'website' },
  };
};

export default async function ProjectsPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const { type } = await searchParams;
  const dictionary = await getSiteDictionary(locale);
  const t = dictionary.projectPage;
  const basePath = `/${locale}/project`;

  const { projects: all } = await getHomeData(locale);
  // E-commerce, Business, School and Landing Page, read from each project's Category
  const active = isProjectType(type) ? type : undefined;
  const projects = active ? all.filter((project) => projectType(project) === active) : all;

  return (
    <PageShell locale={locale}>
      <PageBanner titleLines={t.titleLines} subtitle={t.subtitle} homeHref={`/${locale}`} homeLabel={dictionary.nav.home} crumb={t.crumb} />

      <div className="container-page section-y">
        {all.length > 0 && (
          <FilterChips
            label={t.filterLabel}
            chips={[
              { key: 'all', label: t.allTypes, href: basePath, active: !active },
              ...PROJECT_TYPES.map((key) => ({ key, label: t.types[key], href: `${basePath}?type=${key}`, active: active === key })),
            ]}
          />
        )}

        {all.length === 0 ? (
          <p className="py-16 text-center text-muted"><RichText text={t.empty} /></p>
        ) : projects.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-muted"><RichText text={t.emptyType.replace('{type}', active ? t.types[active] : '')} /></p>
            <Link href={basePath} scroll={false} className="mt-4 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline dark:text-accent">
              <RichText text={t.seeAll} />
            </Link>
          </div>
        ) : (
          // A new filter starts again from the first twelve
          <ShowMoreGrid key={active ?? 'all'} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" moreLabel={t.showMore} statusLabel={t.showing} locale={locale}>
            {projects.map((project, index) => (
              <li key={project.id} className="reveal">
                <ProjectCard
                  project={project}
                  href={`${basePath}/${project.slug}`}
                  viewLabel={dictionary.projects.viewProject}
                  sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw"
                  heading="h2"
                  priority={index < 3}
                />
              </li>
            ))}
          </ShowMoreGrid>
        )}
      </div>
    </PageShell>
  );
}
