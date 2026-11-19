import Link from 'next/link';
import { RichText, plainText } from './RichText';

export interface FilterChip {
  key: string;
  label: string;
  href: string;
  active: boolean;
}

const chipClass = (active: boolean) =>
  `inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-5 text-sm font-medium transition-colors duration-200 ${
    active ? 'border-primary bg-primary text-white shadow-[0_10px_24px_-14px_var(--primary)]' : 'border-line hover:border-primary hover:text-primary dark:hover:text-accent'
  }`;

// The filter row on Portfolio and Case Studies. On phones it is one row that scrolls sideways from edge to edge,
// starting and ending on the page's own 20px gutter (container-page), so it lines up with the cards below. From 640px the
// chips wrap and centre. Links keep the scroll position, so choosing a filter does not jump to the top.
export const FilterChips = ({ label, chips }: { label: string; chips: FilterChip[] }) => (
  <nav aria-label={plainText(label)} className="no-scrollbar -mx-5 mb-10 flex gap-2.5 overflow-x-auto scroll-px-5 px-5 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
    {chips.map((chip) => (
      <Link key={chip.key} href={chip.href} scroll={false} aria-current={chip.active ? 'page' : undefined} className={chipClass(chip.active)}>
        <RichText text={chip.label} />
      </Link>
    ))}
  </nav>
);
