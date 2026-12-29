import { Star, Ticket, type LucideIcon } from 'lucide-react';

/** A person's own pages. */
export const ACCOUNT_LINKS: { path: string; label: string; Icon: LucideIcon }[] = [
  { path: '/ticket', label: 'account.ticket', Icon: Ticket },
  { path: '/schedule?mine=1', label: 'account.mine', Icon: Star },
];
