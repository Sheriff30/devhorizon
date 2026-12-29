'use client';

import { claimTicket } from '@/actions/conference';
import { useLanguage } from '@/lib/words-context';
import type { TicketFacts } from '@/server/conference';
import { ActionForm, Field, SubmitButton } from '@/ui';

type Props = { ticket: TicketFacts | null; name: string };

export function TicketForm({ ticket, name }: Props) {
  const { t } = useLanguage();
  return (
    <ActionForm action={claimTicket} className="flex max-w-lg flex-col items-start gap-5">
      <Field
        name="name"
        required
        maxLength={32}
        defaultValue={ticket?.name ?? name}
        autoComplete="name"
        label={t('ticket.name')}
        className="w-full"
      />
      <Field
        name="role"
        required
        maxLength={40}
        defaultValue={ticket?.role}
        autoComplete="organization-title"
        label={t('ticket.role')}
        hint={t('ticket.roleHint')}
        className="w-full"
      />
      <SubmitButton size="lg" variant={ticket ? 'outline' : 'accent'}>
        {t(ticket ? 'ticket.change' : 'ticket.get')}
      </SubmitButton>
    </ActionForm>
  );
}
