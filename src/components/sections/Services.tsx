import Link from 'next/link';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import { SECTION_IDS } from '@/lib/site';
import type { Service } from '@/lib/types';
import { SectionHeading } from '../ui/SectionHeading';
import { ServiceCard } from '../ui/ServiceCard';
import { RichText } from '../ui/RichText';

export const Services = ({ locale, t, services }: { locale: Locale; t: Dictionary['services']; services: Service[] }) => (
  <section id={SECTION_IDS.services} aria-labelledby="services-title" className="section-b">
    <div className="container-page">
      <SectionHeading id="services-title" title={t.title} />

      <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3 md:max-lg:[&>li:last-child:nth-child(odd)]:col-span-2 md:max-lg:[&>li:last-child:nth-child(odd)]:mx-auto md:max-lg:[&>li:last-child:nth-child(odd)]:w-[calc(50%-0.625rem)]">
        {services.map((service) => (
          <li key={service.id} className="reveal">
            <ServiceCard locale={locale} service={service} cta={t.cta} heading="h3" />
          </li>
        ))}
      </ul>

      <div className="mt-8 text-center">
        <Link href={`/${locale}/service`} className="inline-block py-1.5 text-xs font-semibold underline underline-offset-4 transition-colors duration-200 hover:text-accent">
          <RichText text={t.seeAll} />
        </Link>
      </div>
    </div>
  </section>
);
