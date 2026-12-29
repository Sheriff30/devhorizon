# DevHorizon

A tech conference: who speaks, when, and a ticket with your name on it.

**Live:** https://devhorizon-eight.vercel.app

## What it does

- Home, schedule and speakers from a design by Frontend Mentor, matched at three sizes, in English and Arabic, light and dark
- Star the talks you want: they become your schedule, which downloads as a calendar with the times right wherever you are
- Filters for the day, the tracks and your own stars, kept in the address
- A page for each talk, with questions for the speaker that others can vote up
- A free ticket with a number, a barcode that scans, and a page and a picture to share
- No account needed: a visitor becomes a guest, and keeps it all if they sign up later

## How it is built

- Next.js 16 (App Router): pages are Server Components, changes are server actions, and forms work before the scripts arrive
- Supabase for accounts and data, reached only from the server. The key in `.env.production` is the project's public one, made to be seen: Row Level Security is what protects the data.
- Tailwind CSS 4, Radix UI, Zod
- English and Arabic, light and dark, each language with its own addresses
- `claim()` gives out ticket numbers one at a time, so there are no doubles and no more than 1,200
- The barcode is Code 39, drawn bar by bar from the ticket’s code
- The calendar follows RFC 5545, long lines folded by bytes so that Arabic isn’t cut in half
- The design’s files are not in this repository, and some of its portraits were swapped for others from Unsplash

## Run it

```bash
pnpm install
cp .env.example .env.local   # your Supabase project's URL and publishable key
pnpm dev
```

Run `supabase/migrations` on the project, add the `devhorizon` schema under **Settings → Data API → Exposed schemas**, and turn on **Authentication → Sign In / Up → Allow anonymous sign-ins**.

`pnpm check` runs the formatting, lint, type and test checks.
