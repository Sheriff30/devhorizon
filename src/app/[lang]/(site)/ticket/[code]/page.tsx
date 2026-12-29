import Link from 'next/link';
import { notFound } from 'next/navigation';

import { boxButton } from '@/components/box-button';
import { Ticket } from '@/components/ticket';
import { to } from '@/lib/lang';
import { getTicket } from '@/server/conference';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string; code: string }> };

const read = async (params: Props['params']) => {
  const { code } = await params;
  const { lang, t } = await languageOf(params);
  const ticket = /^DH[0-9A-Z]{8}$/.test(code) ? await getTicket(code) : null;
  if (!ticket) notFound();
  return { lang, t, ticket };
};

export const generateMetadata = async ({ params }: Props) => {
  const { lang, t, ticket } = await read(params);
  return metadataOf({
    lang,
    path: `/ticket/${ticket.code}`,
    title: t('ticket.of', { name: ticket.name }),
    description: t('ticket.ofText'),
    isPrivate: true,
  });
};

export default async function SharedTicketPage({ params }: Props) {
  const { lang, t, ticket } = await read(params);
  return (
    <div className="pt-8 md:pt-16">
      <h1 className="font-display text-[32px] leading-9.5 font-bold break-words md:text-[48px] md:leading-14">
        {t('ticket.of', { name: ticket.name })}
      </h1>
      <p className="mt-3 mb-8 text-fg-muted">{t('ticket.ofText')}</p>
      <div className="max-w-240">
        <Ticket ticket={ticket} />
      </div>
      <Link href={to(lang, '/ticket')} className={boxButton({ size: 'big', tone: 'pop', className: 'mt-10' })}>
        {t('ticket.yours')}
      </Link>
    </div>
  );
}
