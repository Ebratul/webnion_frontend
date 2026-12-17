import { Check } from 'lucide-react';
import Image from '@/components/ui/SafeImage';
import { DEFAULT_IMAGES } from '@/lib/site';
import type { Dictionary } from '@/i18n';
import { SECTION_IDS } from '@/lib/site';
import { getSiteImages } from '@/lib/siteSettings';
import { PrimaryLink } from '../ui/Button';
import { LineReveal } from '../ui/LineReveal';
import { LineText } from '../ui/LineText';
import { RichText } from '../ui/RichText';

const photoClass = 'rounded-2xl object-cover';

export const Outcomes = async ({ t }: { t: Dictionary['outcomes'] }) => {
  const images = await getSiteImages();

  return (
  <section aria-labelledby="outcomes-title" className="section-b">
    <div className="container-page">
      <div className="rounded-[2rem] bg-[#f7eee8] p-6 sm:p-10 lg:p-14 dark:bg-surface">
        <div className="grid gap-10 md:grid-cols-2 lg:gap-14">
          <div className="flex flex-col justify-between gap-10">
            <LineReveal>
              <h2 id="outcomes-title" className="text-3xl font-medium sm:text-4xl lg:text-[2.75rem]">
                <LineText text={t.title} />
              </h2>
              <div data-line-item className="mt-7">
                <PrimaryLink href={`#${SECTION_IDS.contact}`}><RichText text={t.cta} /></PrimaryLink>
              </div>
            </LineReveal>

            <div className="reveal grid grid-cols-2 gap-5">
              <Image src={images.outcomeFounder} fallbackSrc={DEFAULT_IMAGES.outcomeFounder} alt={t.photoFounder} width={560} height={644} sizes="(min-width: 768px) 260px, 45vw" className={`aspect-[5/6] w-full object-top ${photoClass}`} />
              <Image src={images.outcomeHandover} fallbackSrc={DEFAULT_IMAGES.outcomeHandover} alt={t.photoHandover} width={560} height={644} sizes="(min-width: 768px) 260px, 45vw" className={`aspect-[5/6] w-full ${photoClass}`} />
            </div>
          </div>

          <div className="reveal relative aspect-[5/6] md:aspect-auto md:min-h-[36rem]">
            <Image src={images.outcomeTeam} fallbackSrc={DEFAULT_IMAGES.outcomeTeam} alt={t.photoTeam} fill sizes="(min-width: 768px) 520px, 100vw" className={photoClass} />
          </div>
        </div>

        <ul className="reveal mt-10 grid gap-x-5 gap-y-4 border-t border-fg/15 pt-7 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
          {t.items.map((item) => (
            <li key={item} className="flex items-center gap-2.5 text-sm font-medium">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-white">
                <Check aria-hidden className="size-3.5" strokeWidth={3} />
              </span>
              <RichText text={item} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);
};
