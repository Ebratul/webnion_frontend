import type { Metadata } from 'next';
import { LanguagesForm } from '@/components/admin/LanguagesForm';
import { PageHeader } from '@/components/admin/ui';
import { adminFetch } from '@/lib/admin/session';
import type { SiteSettings } from '@/lib/siteSettings';

export const metadata: Metadata = { title: 'Languages' };

export default async function LanguagesAdminPage() {
  const [settings, pages] = await Promise.all([
    adminFetch<SiteSettings>('/site-settings'),
    adminFetch<{ slug: string; title: { en: string; bn: string }; language?: 'both' | 'en' | 'bn' }[]>('/pages/all').catch(() => []),
  ]);

  return (
    <>
      <PageHeader
        title="Languages"
        description="For each page: show or hide the Bangla / English button in the header, and choose its language. With the button, the language it opens in (or Auto, the visitor’s language); without it, the only language the page is shown in."
      />
      <LanguagesForm saved={settings.languages ?? {}} customPages={pages.map((page) => ({ slug: page.slug, title: page.title.en || page.title.bn, language: page.language ?? 'both' }))} />
    </>
  );
}
