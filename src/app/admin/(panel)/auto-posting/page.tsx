import type { Metadata } from 'next';
import { AutoPosting, type AutoPostOverview } from '@/components/admin/AutoPosting';
import { PageHeader } from '@/components/admin/ui';
import { adminFetch } from '@/lib/admin/session';

export const metadata: Metadata = { title: 'Auto Posting' };

export default async function AutoPostingPage() {
  const overview = await adminFetch<AutoPostOverview>('/ai/autopost');
  return (
    <>
      <PageHeader
        title="Auto Posting"
        description="Keep a list of blog topics, tick the ones to post, and choose how many hours apart. Each ticked topic, from the top down, is written by AI, illustrated, translated into Bangla and published on the Insights page. When the ticked topics run out, add or tick more."
      />
      <AutoPosting initial={overview} />
    </>
  );
}
