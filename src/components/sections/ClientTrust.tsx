import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import type { ClientLogo, Project } from '@/lib/types';
import { ClientLogos } from './ClientLogos';
import { ProjectMosaic } from './ProjectMosaic';
import { RichText, plainText } from '../ui/RichText';

interface ClientTrustProps {
  locale: Locale;
  t: Dictionary['trust'];
  projects: Project[];
  clients: ClientLogo[];
}

export const ClientTrust = ({ locale, t, projects, clients }: ClientTrustProps) => (
  <section aria-label={plainText(t.label)}>
    {projects.length > 0 && <ProjectMosaic locale={locale} projects={projects} />}

    {clients.length > 0 && (
      <div className="section-y">
        <div className="container-page text-center">
          <h2 className="inline-block rounded-full border border-line px-6 py-1.5 text-sm font-medium tracking-normal"><RichText text={t.label} /></h2>
        </div>
        <div className="container-page mt-7"><ClientLogos clients={clients} /></div>
      </div>
    )}
  </section>
);
