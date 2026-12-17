import Image from '@/components/ui/SafeImage';
import type { Dictionary } from '@/i18n';
import type { Technology } from '@/lib/types';
import { DraggableMarquee } from '../ui/DraggableMarquee';
import { SectionHeading } from '../ui/SectionHeading';
import { RichText } from '../ui/RichText';

const TechList = ({ items, hidden }: { items: Technology[]; hidden?: boolean }) => (
  // The second copy exists only to make the loop seamless, so screen readers skip it
  <ul aria-hidden={hidden || undefined} className="flex">
    {items.map((item) => (
      <li key={item.id} className="mr-5 flex w-72 shrink-0 gap-3 rounded-xl border border-primary bg-surface p-4 transition-colors duration-200 hover:border-accent">
        <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-white">
          <Image src={item.logo} alt="" width={44} height={44} sizes="44px" draggable={false} className="size-full object-contain p-0.5" />
        </span>
        <span className="min-w-0">
          <span translate="no" className="block text-sm font-semibold"><RichText text={item.name} /></span>
          <span className="mt-1 block text-xs leading-relaxed text-muted"><RichText text={item.description} /></span>
        </span>
      </li>
    ))}
  </ul>
);

const Row = ({ items, direction }: { items: Technology[]; direction?: 'reverse' }) => (
  <div className="marquee-track" data-direction={direction}>
    <TechList items={items} />
    <TechList items={items} hidden />
  </div>
);

export const Technologies = ({ t, items }: { t: Dictionary['technologies']; items: Technology[] }) => {
  if (items.length === 0) return null;
  const middle = Math.ceil(items.length / 2);

  return (
    <section aria-labelledby="technologies-title" className="section-y flush-light">
      <div className="container-page">
        <SectionHeading id="technologies-title" title={t.title} />

        <DraggableMarquee className="mt-12">
          <div className="marquee-wrap fade-edges flex flex-col gap-5 overflow-hidden">
            <Row items={items.slice(0, middle)} />
            <Row items={items.slice(middle)} direction="reverse" />
          </div>
        </DraggableMarquee>
      </div>
    </section>
  );
};
