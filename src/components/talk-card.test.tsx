import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { star } from '@/actions/conference';
import { renderWith } from '@/testing/render';

import { SpeakerCard } from './speaker-card';
import { TalkCard } from './talk-card';

vi.mock('@/actions/conference', () => ({ star: vi.fn() }));
const TALK = {
  slug: 'one',
  day: 1,
  track: 'tooling' as const,
  room: 'D',
  startsAt: '2027-11-15T17:00:00Z',
  endsAt: '2027-11-15T18:00:00Z',
  start: '9:00',
  end: '10:00',
  title: 'Monorepos at Scale',
  text: 'Lessons.',
  isHighlight: false,
  isStarred: false,
  speaker: {
    slug: 'james',
    name: 'James Okonkwo',
    role: 'Director',
    company: 'Cartwell',
    bio: 'James oversees.',
    isFeatured: true,
  },
};

describe('a talk', () => {
  beforeEach(() => vi.clearAllMocks());

  it('opens and closes', async () => {
    const { person } = renderWith(<TalkCard talk={TALK} />);
    expect(screen.queryByRole('link', { name: 'Questions and details' })).toBeNull();
    await person.click(screen.getByRole('button', { name: 'Show details' }));
    expect(screen.getByRole('link', { name: 'Questions and details' }).getAttribute('href')).toBe('/en/talks/one');
    expect(screen.getByRole('button', { name: 'Hide details' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('takes a star, and says so when it could not', async () => {
    vi.mocked(star).mockResolvedValue(false);
    const { person } = renderWith(<TalkCard talk={TALK} />);
    await person.click(screen.getByRole('button', { name: /Keep “Monorepos/ }));
    expect(star).toHaveBeenCalledWith('one');
    expect(await screen.findByText(/didn’t go through/)).toBeTruthy();
  });
});

describe('a speaker', () => {
  it('tells the rest when pressed', async () => {
    const { person } = renderWith(<SpeakerCard talk={TALK} />);
    await person.click(screen.getByRole('button', { name: 'About James Okonkwo' }));
    expect(screen.getByRole('dialog', { name: 'James Okonkwo' }).textContent).toContain('James oversees.');
  });
});
