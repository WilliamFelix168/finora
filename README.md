# Jadi Aset

Personal finance tracker that answers "how much of my income became assets". Next.js, Supabase, Drizzle.

## Setup

Needs Node.js and Docker.

```bash
npm install
npx supabase start            # local database, auth and mail
cp .env.example .env.local    # fill in values from: npx supabase status
npm run db:migrate
npm run dev                   # open http://127.0.0.1:3000
```

Use `127.0.0.1`, not `localhost`: confirmation links point there. Local emails arrive at http://127.0.0.1:54324.

The local stack uses default keys and listens on your network. Run `npx supabase stop` when you are done.

## Checks

```bash
npm run lint
npm test                      # unit tests
npm run test:int              # database tests, needs Supabase running
npx playwright install chromium
npm run test:e2e              # browser tests, needs Supabase running
```
