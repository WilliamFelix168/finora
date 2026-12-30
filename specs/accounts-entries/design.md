# Accounts and entries: design

Status: draft for user review (2026-12-13). Implements `requirements.md` (R-* IDs below refer to it).
The repository has no scaffold yet. File paths, routes, and package names are proposals until the Next.js app exists; check them against the real scaffold before implementing.

## Approach in one paragraph

Next.js (App Router) renders pages on the server and changes data through Server Actions. Supabase Auth handles sign-in. Drizzle talks to Supabase PostgreSQL. Every query runs inside one transaction helper that tells Postgres which user is acting, and row-level security (RLS) makes the database itself refuse other users' rows. Balances and totals are computed on read from entries. They are never stored.

## Tech stack and UI

Confirmed by the user 2026-12-13: Next.js, TypeScript, Tailwind CSS, Supabase PostgreSQL, **Drizzle**. UI components: **shadcn/ui** (components copied into the repo, styled with Tailwind, built on accessible primitives; it also supplies the Sonner toast, dialog, and select used here). Uses the Radix variant (style `radix-nova`; the user switched from Base UI on 2026-12-13). Add `clsx` only if shadcn's helper does not already cover it.

**No TanStack Query.** Pages read on the server and Server Actions write, then revalidate, so there is no client-side cache to manage. "Muat lagi" (R-LST-3) loads the next page through a Server Action or a URL cursor. Add TanStack Query later only if a screen needs client-side polling or optimistic updates that the server flow cannot provide.

Tooling (user chose 2026-12-13): **Zod** (shared validation), **Vitest** (unit and integration), **Playwright** (browser), **Biome** (lint and format), **Vercel** (hosting).

Package names and versions are not verified: there is no `package.json` yet.

## Deployment

- Supabase project in Singapore (`ap-southeast-1`); Vercel functions pinned to `sin1`. Vercel's default region is US East, and every `withUser` transaction makes several database round trips, which would threaten the 10-second quick-entry target (R-FST-6).
- On serverless, Drizzle connects through the Supabase transaction pooler (port 6543) with `postgres(url, { prepare: false })`, because prepared statements break under transaction pooling. `set local role` and the claims set inside one transaction still work there.
- Vercel's free Hobby plan is for non-commercial use only. Selling the app means moving to Vercel Pro or other hosting; a Tencent Cloud VM in Singapore is the alternative, and with a long-running server the pooler rule above changes.

## Layers and responsibilities

| Layer | Proposed location | Responsibility |
|---|---|---|
| Schema | `src/db/schema.ts`, `drizzle/` | Tables, constraints, indexes, RLS policies, sign-up seeding trigger |
| User transaction helper | `src/server/with-user.ts` | Open a transaction, set the acting user and the `authenticated` role, run the callback |
| Services | `src/server/{accounts,assets,categories,entries,spending}.ts` | Business rules; take `(tx, userId, input)`; return a typed result, never throw for expected failures |
| Validation | `src/lib/validation.ts` | One schema per form, shared by client and server action |
| Money and dates | `src/lib/money.ts`, `src/lib/dates.ts` | Parse and format rupiah; "today" and month ranges in `Asia/Jakarta` |
| Server Actions | `src/app/**/actions.ts` | Check the session, validate input, call a service inside `withUser`, map the result to an Indonesian message |
| Pages | `src/app/(app)/...` | Server Components that read; small client components only for forms |
| Session guard | request middleware (name depends on the installed Next.js version) | Redirect signed-out visitors (R-AUTH-6) |

Proposed pages (English route names, Indonesian page text): `/login`, `/signup`, `/forgot-password`, `/transactions` (list and quick form), `/accounts`, `/assets`, `/categories`, `/summary` (spending per category).

## Data model

All tables have `user_id uuid not null` referencing `auth.users`. All foreign keys use `on delete restrict`, because accounts, assets, and categories are archived, never deleted.

- **accounts**: `id`, `user_id`, `name`, `type` (`bank` | `ewallet` | `cash`), `opening_balance bigint check (>= 0)`, `opening_date date`, `archived_at timestamptz null`. Unique `(user_id, lower(name))` (R-ACC-2). Unique `(id, user_id)` for composite foreign keys.
- **assets**: `id`, `user_id`, `name`, `opening_date date`, `archived_at`. Unique `(user_id, lower(name))`, unique `(id, user_id)`.
- **categories**: `id`, `user_id`, `kind` (`income` | `expense`), `name`, `archived_at`. Unique `(user_id, kind, lower(name))`, unique `(id, user_id)`.
- **entries**: one table for all five types.
  - Columns: `id`, `user_id`, `type`, `date date`, `amount bigint`, `note text`, `account_id`, `to_account_id`, `asset_id`, `category_id`, `client_request_id uuid null`, `created_at`, `updated_at`.
  - `account_id` is the account side of every type. For a transfer it is the source, and `to_account_id` is the destination.
  - Composite foreign keys `(account_id, user_id)`, `(to_account_id, user_id)`, `(asset_id, user_id)`, `(category_id, user_id)` stop an entry from pointing at another user's rows.
  - Check constraints by type:

| type | account_id | to_account_id | asset_id | category_id | amount |
|---|---|---|---|---|---|
| income | required | null | null | required | > 0 |
| expense | required | null | null | required | not 0 |
| transfer | required | required, different from account_id | null | null | > 0 |
| contribution | required | null | required | null | > 0 |
| withdrawal | required | null | required | null | > 0 |

  - Also: `type in ('income', 'expense', 'transfer', 'contribution', 'withdrawal')`, `abs(amount) <= 999999999999` (R-ENT-3), `char_length(note) <= 200` (R-ENT-9), unique `(user_id, client_request_id)`. Unique `(user_id, client_request_id)` covers only the idempotency half of R-FST-3; the disabled save button is UI.
  - Every `name` column also has `char_length(name) between 1 and 50` (matches the Zod rule), and `type`/`kind` columns have an `in (...)` CHECK so the shape CHECK cannot be bypassed by an unknown value.
  - Indexes: `(user_id, date desc, id desc)` for the list; `(user_id, account_id)`, `(user_id, to_account_id)`, `(user_id, asset_id)`, `(user_id, category_id)`.

Amounts use `bigint` with Drizzle's `number` mode. The maximum Rp999.999.999.999 is far below the safe integer limit, so no `BigInt` handling is needed.

### Rules the database cannot hold, so services enforce them

The database cannot check these because they depend on other rows or on today's date. Each runs inside the same transaction as the write, with the related account or asset row locked (`for update`) so a concurrent change to an opening date cannot slip past.

- Entry date is not after today in `Asia/Jakarta` (R-ENT-7) and not before the opening date of each account or asset it uses (R-ACC-5, R-AST-2).
- Category kind matches entry type (R-ENT-10).
- Opening date of a new account or asset is not before the earliest account opening date (R-ACC-3, R-AST-1).
- Opening date changes only if no entry is dated earlier (R-ACC-6, R-AST-3).
- Archiving an account needs a balance of Rp0 (R-ACC-8).
- Used accounts, assets, and categories can be chosen for new entries only if not archived (R-ACC-7, R-CAT-4, R-AST-5). An existing entry keeps its archived value (R-ENT-14).

## Computing results

**Account balance (R-ACC-9)**, computed on read for every account in one query:

```
opening_balance
+ income  - expense          (account_id side; a negative expense is a refund)
+ transfers where to_account_id = this account
- transfers where account_id    = this account
- contributions + withdrawals
```

**Category spending (R-SPD-1):** sum of `amount` for `type = 'expense'` in the month's date range, grouped by category. Transfers, contributions, and withdrawals are not `expense`, so they drop out.

**Asset net contribution (R-AST-6):** sum of contributions minus sum of withdrawals for the asset, with no date limit.

**Why not store balances:** a stored balance can drift after an edit or delete (R-ENT-12). At personal scale a live sum over indexed rows is fast and always right.

**Month and "today" (R-LST-1, R-FST-1):** `dates.ts` uses `Intl.DateTimeFormat` with `timeZone: 'Asia/Jakarta'` to get today's date string and a month's first date and exclusive end (the 1st of the next month), so queries use `date >= start AND date < end`, never `between`. The server clock is never read directly, so a UTC host gives the right date between 00:00 and 07:00 WIB.

**Amount input (R-ENT-4):** `parseRupiah` accepts digits with optional `.` thousands separators and an optional `rb` suffix, an optional `Rp` prefix and an optional leading `-`, and returns a whole number (negative allowed) or an error code (`empty`, `invalid`, `decimal`, `zero`, `too_large`). A comma or a `.` that is not a thousands group (`50,5`, `1.5rb`, `50.5`) is an error, never a guess. The per-type sign rule (only expense may be negative, R-ENT-5, R-ENT-6) is enforced by the entry service (T5.1), not here. It has no dependencies.

## Data flow

1. **Read page:** Server Component reads the session, calls a service inside `withUser(userId, tx => ...)`, renders.
2. **Write:** form submits to a Server Action. The action validates with the shared schema, calls the service inside `withUser`, then revalidates the affected pages.
3. **List and pagination (R-LST-1 to R-LST-3):** filters live in the URL search params. Pagination uses a keyset cursor `(date, id)`, not offsets, so an edit or delete between pages cannot duplicate or skip rows. A page fetches 51 rows to know whether to show "muat lagi".
4. **Quick form defaults (R-FST-1):** the last used account and category come from the user's newest entry of that type by `created_at`, not by `date`, so a back-dated entry does not change the defaults. No extra storage, and it works across devices.
5. **Double submit (R-FST-3):** the button is disabled while the action is pending. Each form submission also carries a `client_request_id`. A repeated id returns the existing entry instead of creating another, which protects the exact-balance goal if a retry slips through. The form generates a new id for each submission attempt and regenerates it after every successful save. Because the quick form stays open after save (R-FST-2), an id generated once at mount would make the next real entry look like a repeat and drop it silently.

## Data isolation (R-AUTH-7)

Drizzle connects with a database role that owns the tables and bypasses RLS by default, so policies alone do nothing. The design:

- Enable RLS on every table with policies `user_id = auth.uid()` for select, insert, update, and delete.
- `withUser(userId, fn)` opens a transaction and runs `select set_config('request.jwt.claim.sub', <userId>, true)` and `set local role authenticated` before `fn`. Every query in the app goes through it, so the database enforces isolation even if a service forgets a filter.
- The user id comes from the verified Supabase session, never from request input.
- The composite foreign keys above stop cross-user references at insert time.

Tradeoff: one wrapper and a role switch per request, in exchange for isolation that does not rely on every query remembering `where user_id = ...`. Verify with a two-user integration test (see Testing).

## Sign-up and seeding (R-AUTH-1, R-CAT-1)

Supabase Auth owns users and passwords. A database trigger on `auth.users` insert creates the ten seeded categories, so seeding cannot be skipped if the app crashes after sign-up. The trigger lives in a custom Drizzle migration.

Email confirmation is on, so sign-up returns no session (R-AUTH-1). The page `/auth/confirm` shows a button, so email scanners that open the link cannot use up the token; its Server Action verifies the token and creates the session (R-AUTH-8), or shows an error without one (R-AUTH-9). `src/proxy.ts` refreshes the session cookie and redirects signed-out visitors (R-AUTH-6). The home page shows the signed-in email. The default confirmation email links to Supabase's `/auth/v1/verify`, so a custom `confirmation` template links to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`, and the action calls `verifyOtp({ type, token_hash })`. Local browser tests use `http://127.0.0.1:3000`, the same host as `site_url`, because cookies are not shared with `localhost`.

## Data API disabled (decided 2026-12-25)

Business rules (future date, opening date, archived records) live in the services. RLS only limits a user to their own rows, so the Supabase Data API (`/rest/v1`) would let a signed-in user skip those rules. The Data API is disabled, locally and in the cloud project. Auth (`/auth/v1`) stays on, and the `authenticated` grants and RLS stay because `withUser` needs them. Alternative rejected: copying every rule into database constraints or triggers.

## Logout on other devices (decided 2026-12-27)

Logout revokes the sessions of all devices. The guard in `src/proxy.ts` uses `getUser()`, which asks Auth, so other devices are signed out on their next request. Cost: one Auth request per page. Rejected: `getClaims()` (local signature check), which keeps a revoked session alive until the access token expires (up to 1 hour).

## Error handling

- Services return `{ ok: true, value } | { ok: false, code, field? }`. Unexpected exceptions are not caught in services.
- Actions map each `code` to an Indonesian message. Unique-violation errors map to "nama sudah dipakai" (R-ACC-2, R-AST-1, R-CAT-2).
- Login errors are one generic message (R-AUTH-3). Password reset shows the same confirmation whether or not the email exists (R-AUTH-4).
- Unknown errors show a generic message, are logged server side, and never expose SQL or stack text.
- A request for another user's record returns "not found", the same as a missing record (R-AUTH-7).

## Testing

Real Postgres is required because correctness lives in constraints, RLS, and SQL sums. Use the Supabase CLI local stack (`supabase start`, needs Docker) as the test database. A plain Postgres container has no `auth` schema, `auth.uid()`, `authenticated` role, or `auth.users`, so the RLS policies and the seeding trigger could not run there. `tasks.md` must set this up.

| Level | What | Covers |
|---|---|---|
| Unit | `parseRupiah`, `formatRupiah`, Jakarta "today" and month range with a fixed UTC instant at 00:30 WIB | R-ENT-4, R-LST-1, R-FST-1 |
| Integration (real Postgres) | Balance per entry type including refund; negative balance still allowed | R-ACC-9, R-ACC-10, R-ENT-6 |
| Integration | Two users: user B cannot read, update, or delete user A's rows, and cannot reference A's account | R-AUTH-7 |
| Integration | Opening date rules, archive at Rp0 and not at Rp0, entry before opening date | R-ACC-3 to R-ACC-8, R-AST-1 to R-AST-3 |
| Integration | Type shape constraints, same-account transfer rejected, category kind, future date | R-ENT-1 to R-ENT-10 |
| Integration | List filters match source or destination, keyset pagination, spending excludes transfers, contributions, and withdrawals, asset net contribution | R-LST-*, R-SPD-*, R-AST-6 |
| Integration | Repeated `client_request_id` creates one entry; two different entries saved in the same open form both save | R-FST-2, R-FST-3 |
| Browser | 360 px width has no horizontal scroll, tap targets at least 44 px, numeric keypad, timed quick entry under 10 seconds, double tap saves once | R-RSP-*, R-FST-* |

## Decisions (all five confirmed by the user, 2026-12-13)

1. **Isolation approach:** RLS plus the `withUser` wrapper (above), not application-level filtering alone. Recommended.
2. **Email confirmation on sign-up:** Supabase defaults to requiring it. For a personal MVP it can be turned off, but confirmation prevents typo emails and fake sign-ups. Recommended: on, if the free-tier email limit is enough for you.
3. **Password length:** 8 to 72 characters. Supabase rejects anything longer than 72. Session length: Supabase default.
4. **New dependency:** a validation library such as Zod for the shared schemas. Alternative: hand-written validators, which duplicate rules between client and server.
5. **Idempotency key (`client_request_id`):** small extra column beyond the requirements. Recommended; drop it if you prefer fewer moving parts.
