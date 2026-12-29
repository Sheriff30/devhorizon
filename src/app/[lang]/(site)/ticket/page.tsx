import { Label, PageTitle } from '@/components/label';
import { Ticket } from '@/components/ticket';
import { TicketForm } from '@/components/ticket-form';
import { TicketTools } from '@/components/ticket-tools';
import { getMyTicket, getTicketsLeft } from '@/server/conference';
import { metadataOf } from '@/server/metadata';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props) => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/ticket', title: t('ticket.title'), description: t('ticket.text') });
};

const OPENS = Date.UTC(2027, 10, 15);
const DAY = 86_400_000;

export default async function TicketPage({ params }: Props) {
  const { t } = await languageOf(params);
  const [ticket, left, user] = await Promise.all([getMyTicket(), getTicketsLeft(), getUser()]);
  // oxlint-disable-next-line react/purity -- today, for this request
  const days = Math.max(0, Math.ceil((OPENS - Date.now()) / DAY));
  return (
    <div className="pt-8 md:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-border pb-6 print:hidden">
        <PageTitle>{t('ticket.title')}</PageTitle>
        <p className="text-[14px] font-medium text-pop uppercase">
          {t('ticket.days', { count: days })} / {t('ticket.left', { count: left })}
        </p>
      </div>
      {ticket ? (
        <>
          <div className="my-8 max-w-240">
            <Ticket ticket={ticket} />
          </div>
          <TicketTools code={ticket.code} name={ticket.name} />
          <section className="mt-12 print:hidden">
            <Label>{t('ticket.edit')}</Label>
            <TicketForm ticket={ticket} name="" />
          </section>
        </>
      ) : (
        <>
          <p className="my-6 max-w-prose leading-7 text-fg-muted">{t('ticket.text')}</p>
          <TicketForm ticket={null} name={user?.name.slice(0, 32) ?? ''} />
        </>
      )}
    </div>
  );
}
