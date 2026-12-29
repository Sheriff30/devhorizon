'use client';

import { useOptimistic, useState, useTransition } from 'react';
import { ArrowUp } from 'lucide-react';

import { askSpeaker, unask, vote } from '@/actions/conference';
import { useLanguage } from '@/lib/words-context';
import type { Question } from '@/server/conference';
import { ActionForm, Button, Field, SubmitButton, TextField } from '@/ui';

function QuestionLine({ question }: { question: Question }) {
  const { t } = useLanguage();
  const { id, name, body, is_mine } = question;
  const [{ votes, isOn }, press] = useOptimistic({ votes: question.votes, isOn: question.is_voted }, (then) => ({
    votes: then.votes + (then.isOn ? -1 : 1),
    isOn: !then.isOn,
  }));
  const [, start] = useTransition();
  const handleVote = () =>
    start(async () => {
      press(undefined);
      await vote(id);
    });
  return (
    <li className="flex gap-4 border-b border-border py-5">
      <button
        type="button"
        aria-pressed={isOn}
        aria-label={t('questions.vote', { count: votes })}
        onClick={handleVote}
        className="flex h-14 w-12 shrink-0 cursor-pointer flex-col items-center justify-center border border-border-strong text-[14px] font-bold focus-ring transition-colors hover:border-pop aria-pressed:border-pop aria-pressed:text-pop"
      >
        <ArrowUp aria-hidden="true" className="size-4" />
        {votes}
      </button>
      <div className="min-w-0">
        <p dir="auto" className="leading-6 break-words whitespace-pre-line">
          {body}
        </p>
        <p className="mt-1 text-[14px] text-fg-muted">
          <bdi>{name}</bdi>
          {is_mine && (
            <Button size="sm" variant="ghost" className="ms-2" onClick={() => void unask(id)}>
              {t('questions.remove')}
            </Button>
          )}
        </p>
      </div>
    </li>
  );
}

type Props = { talk: string; name: string; questions: Question[] };

export function Questions({ talk, name, questions }: Props) {
  const { t } = useLanguage();
  // A new key empties the form once it has gone through.
  const [sent, setSent] = useState(0);
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      {questions.length === 0 ? (
        <p className="border-t border-border py-5 text-fg-muted">{t('questions.none')}</p>
      ) : (
        <ul className="border-t border-border">
          {questions.map((question) => (
            <QuestionLine key={question.id} question={question} />
          ))}
        </ul>
      )}
      <ActionForm
        key={sent}
        action={askSpeaker}
        onDone={() => setSent(sent + 1)}
        className="flex flex-col items-start gap-4"
      >
        <input type="hidden" name="talk" value={talk} />
        <Field
          name="name"
          required
          maxLength={40}
          defaultValue={name}
          autoComplete="name"
          label={t('questions.name')}
          className="w-full"
        />
        <TextField name="body" required maxLength={400} label={t('questions.body')} className="w-full" />
        <SubmitButton size="lg">{t('questions.send')}</SubmitButton>
      </ActionForm>
    </div>
  );
}
