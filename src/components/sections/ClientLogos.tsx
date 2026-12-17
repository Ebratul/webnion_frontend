import Image from '@/components/ui/SafeImage';
import type { ClientLogo } from '@/lib/types';
export const ClientLogos = ({ clients }: { clients: ClientLogo[] }) => (
  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:gap-4">
    {clients.map((client) => (
      <li key={client.id} className="flex min-w-0 items-center justify-center rounded-xl border border-line bg-white p-3 sm:p-4">
        <div className="relative h-14 w-full max-w-36 sm:h-16">
          <Image src={client.logo} alt={client.name} fill sizes="(min-width: 1024px) 144px, 40vw" className="object-contain" />
        </div>
      </li>
    ))}
  </ul>
);

