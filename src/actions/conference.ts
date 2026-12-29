'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';

import { type FormAction, readForm, typedIn } from '@/lib/form';
import { supabase } from '@/server/supabase';
import { ensureUser } from '@/server/user';

const text = (longest: number) => z.string().trim().min(1, 'errors.required').max(longest, 'errors.long');
const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);

/** Puts a talk in somebody's schedule, or takes it out. A visitor needs no account: they become a guest. */
export const star = async (talk: string): Promise<boolean> => {
  if (!slug.safeParse(talk).success) return false;
  await ensureUser();
  const { error } = await (await supabase()).rpc('star', { p_talk: talk });
  refresh();
  return !error;
};

const QUESTION = z.object({ talk: slug, name: text(40), body: text(400) });
export const askSpeaker: FormAction = async (_state, form) => {
  const { data, failed } = readForm(QUESTION, form);
  if (failed) return failed;
  await ensureUser();
  const { error } = await (await supabase()).rpc('ask', { p_talk: data.talk, p_name: data.name, p_body: data.body });
  if (error) return { problem: error.code === 'P0001' ? 'errors.tooMany' : 'errors.connection', values: typedIn(form) };
  refresh();
  return { done: 'questions.done' };
};
export const vote = async (question: string): Promise<boolean> => {
  if (!z.uuid().safeParse(question).success) return false;
  await ensureUser();
  const { error } = await (await supabase()).rpc('vote', { p_question: question });
  refresh();
  return !error;
};
export const unask = async (question: string) => {
  if (z.uuid().safeParse(question).success) await (await supabase()).rpc('unask', { p_question: question });
  refresh();
};

const TICKET = z.object({ name: text(32), role: text(40) });
export const claimTicket: FormAction = async (_state, form) => {
  const { data, failed } = readForm(TICKET, form);
  if (failed) return failed;
  await ensureUser();
  const { error } = await (await supabase()).rpc('claim', { p_name: data.name, p_role: data.role });
  if (error) return { problem: error.code === 'P0001' ? 'errors.full' : 'errors.connection', values: typedIn(form) };
  refresh();
  return { done: 'ticket.changed' };
};
