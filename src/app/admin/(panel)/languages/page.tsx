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
        description="Choose the language of each page: Bangla only, English only, or both with the language button in the header. A page in one language opens in it from either address, and search engines are only told about that language."
      />
      <LanguagesForm saved={settings.languages ?? {}} customPages={pages.map((page) => ({ slug: page.slug, title: page.title.en }))} />
    </>
  );
}
