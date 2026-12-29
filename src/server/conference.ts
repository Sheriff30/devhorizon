import 'server-only';

import { cache } from 'react';

import type { Lang } from '@/lib/lang';

import { supabase } from './supabase';
import { getUser } from './user';

const HOUR = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' });
/** The time on the wall in San Francisco: "9:00", "13:00". */
const wall = (at: string) => HOUR.format(new Date(at)).replace(/^0/, '');

export const getSpeakers = cache(async (lang: Lang) => {
  const { data, error } = await (await supabase()).from('speakers').select('*').order('position');
  if (error) throw error;
  const isArabic = lang === 'ar';
  return data.map((row) => ({
    slug: row.slug,
    name: isArabic ? row.name_ar : row.name_en,
    role: isArabic ? row.role_ar : row.role_en,
    company: row.company,
    bio: isArabic ? row.bio_ar : row.bio_en,
    isFeatured: row.is_featured,
  }));
});
export type Speaker = Awaited<ReturnType<typeof getSpeakers>>[number];

const getStars = cache(async () => {
  if (!(await getUser())) return new Set<string>();
  const { data, error } = await (await supabase()).from('stars').select('talk');
  if (error) throw error;
  return new Set(data.map(({ talk }) => talk));
});

export const getTalks = cache(async (lang: Lang) => {
  const talks = await (await supabase()).from('talks').select('*').order('starts_at');
  if (talks.error) throw talks.error;
  const [speakers, stars] = [await getSpeakers(lang), await getStars()];
  const isArabic = lang === 'ar';
  return talks.data.flatMap((row) => {
    const speaker = speakers.find(({ slug }) => slug === row.speaker);
    if (!speaker) return [];
    const { slug, day, track, room, starts_at: startsAt, ends_at: endsAt } = row;
    return [
      ({
	slug,
	day,
	track,
	room,
	startsAt,
	endsAt,
	start: wall(startsAt),
	end: wall(endsAt),
	title: isArabic ? row.title_ar : row.title_en,
	text: isArabic ? row.description_ar : row.description_en,
	isHighlight: row.is_highlight,
	isStarred: stars.has(slug),
	speaker
}),
    ];
  });
});
export type Talk = Awaited<ReturnType<typeof getTalks>>[number];

export const getQuestions = async (talk: string) => {
  const { data, error } = await (await supabase()).rpc('questions_of', { p_talk: talk });
  if (error) throw error;
  return data;
};
export type Question = Awaited<ReturnType<typeof getQuestions>>[number];

export const getMyTicket = async () => {
  if (!(await getUser())) return null;
  const { data, error } = await (await supabase()).from('tickets').select('number, code, name, role').maybeSingle();
  if (error) throw error;
  return data;
};
export type TicketFacts = NonNullable<Awaited<ReturnType<typeof getMyTicket>>>;
export const getTicket = cache(async (code: string): Promise<TicketFacts | null> => {
  const { data, error } = await (await supabase()).rpc('ticket', { p_code: code });
  if (error) throw error;
  return data[0] ?? null;
});
export const getTicketsLeft = async () => {
  const { data, error } = await (await supabase()).rpc('tickets_left');
  if (error) throw error;
  return data;
};
