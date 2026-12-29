import { PageTitle } from '@/components/label';
import { SpeakerCard } from '@/components/speaker-card';
import { getSpeakers, getTalks } from '@/server/conference';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props) => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/speakers', title: t('speakers.title'), description: t('speakers.text') });
};

export default async function SpeakersPage({ params }: Props) {
  const { lang, t } = await languageOf(params);
  const [speakers, talks] = await Promise.all([getSpeakers(lang), getTalks(lang)]);
  return (
    <div className="pt-8 md:pt-10">
      <PageTitle>{t('speakers.title')}</PageTitle>
      <ul className="mt-6 grid gap-6 border-t border-border pt-6 sm:grid-cols-2 lg:grid-cols-4">
        {speakers.map(({ slug }) => {
          const talk = talks.find(({ speaker }) => speaker.slug === slug);
          return (
            talk && (
              <li key={slug}>
                <SpeakerCard talk={talk} as="h2" />
              </li>
            )
          );
        })}
      </ul>
    </div>
  );
}
