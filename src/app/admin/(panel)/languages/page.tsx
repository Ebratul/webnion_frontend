import type { Metadata } from 'next';
import { LanguagesForm } from '@/components/admin/LanguagesForm';
import { PageHeader } from '@/components/admin/ui';
import { adminFetch } from '@/lib/admin/session';
import type { SiteSettings } from '@/lib/siteSettings';

export const metadata: Metadata = { title: 'Languages' };

export default async function LanguagesAdminPage() {
  const [settings, pages] = await Promise.all([
    adminFetch<SiteSettings>('/site-settings'),
    adminFetch<{ slug: string; title: { en: string; bn: string } }[]>('/pages/all').catch(() => []),
  ]);

  return (
    <>
      <PageHeader
        title="Languages"
        description="Choose the language each page opens in: Bangla, English, or Auto (the visitor’s browser language). Every page keeps the Bangla / English button."
      />
      <LanguagesForm saved={settings.languages ?? {}} customPages={pages.map((page) => ({ slug: page.slug, title: page.title.en }))} />
    </>
  );
}
