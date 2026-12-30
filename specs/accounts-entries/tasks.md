# Accounts and entries: tasks

Status: draft for user review (2026-12-13). Implements `requirements.md` and `design.md` in this folder.
Work one task at a time. Mark a task done only after its check passes. Agree who leads each task before starting (pair programming, see `AGENTS.md`).

Local toolchain checked 2026-12-13: Node v26.2.0, npm 11.13.0, git 2.54.0. **Missing: Docker** (needed by `supabase start`) and the Supabase CLI (run through `npx supabase`). pnpm and bun are not installed, so this plan uses npm.

## Phase 0: setup

- [x] **T0.1 Install Docker Desktop** (done 2026-12-13: Docker Desktop 4.102.0, per-user, WSL 2; `hello-world` and `npx supabase start` passed) (on Windows it needs WSL2: run `wsl --install` in an admin terminal, reboot, then install Docker Desktop with the WSL2 backend) and confirm `docker --version` and `docker run hello-world` work. Needed for the local Supabase stack used by integration tests. Verify: both commands succeed.
  - **Trying Kiri first (user choice, 2026-12-13):** Kiri 0.3.2 (beta, unsigned installer) can replace Docker Desktop; its first run installs WSL2 after one admin approval and a restart. Kiri serves the Docker API on `\\.\pipe\kiri` through a `kiri` docker context, not the default pipe. If `npx supabase start` reports it cannot connect to the Docker daemon, retry with `DOCKER_HOST=npipe:////./pipe/kiri`. Kiri passes only if `npx supabase start` brings every container up **and** Windows reaches `http://localhost:54321` and the Studio and email-capture ports it prints. Otherwise uninstall Kiri and install Docker Desktop (WSL2 backend).
  - **Result: tried and failed on 2026-12-13** (`exec` errors in `edge_runtime` and `pg_meta`; details in `files.md`). Do not try Kiri again; use Docker Desktop.
- [x] **T0.2 Scaffold Next.js** (done 2026-12-13: Next.js 16.5.1, React 19.3.1, Tailwind 4.3.3; `npm run build` passes, dev server `/` returns 200) with TypeScript, Tailwind, App Router, and `src/` directory, using npm. `create-next-app` refuses a folder that already has files such as `AGENTS.md`, `files.md`, and `specs/`, so scaffold into a temporary sibling folder (for example `../jadiaset-scaffold`), move its files into the repository root, merge its `.gitignore` with ours, delete the temporary folder, and remove the empty `drizzle/` only if Drizzle Kit recreates it. Verify: `npm run dev` serves the start page; `npm run build` passes. Record the installed Next.js version in `files.md`, because the session guard file name depends on it.
- [x] **T0.3 Add Biome** (done 2026-12-13: `create-next-app --biome` installed Biome 2.4.2; `npm run lint` passes) for lint and format; remove the scaffold's ESLint config if Biome replaces it. Add `lint` and `format` scripts. Verify: `npm run lint` passes on the scaffold.
- [x] **T0.4 Add shadcn/ui** (done 2026-12-13: Base UI variant, later switched to Radix, via `shadcn init -t next -b base`; button, input, select, dialog, sonner added; a temporary page rendered them and was then deleted) (prefer its Base UI variant if the CLI offers it) and add the button, input, select, dialog, and Sonner toast components. Verify: a test page renders each one; `npm run build` passes.
- [x] **T0.5 Add Vitest** with one passing sample test and a `test` script. Verify: `npm test` passes.
- [x] **T0.6 Add Playwright** with one smoke test that opens the start page at 360 px width. Verify: `npx playwright test` passes.
- [x] **T0.7 Local Supabase:** `npx supabase init`, then `npx supabase start`. Put local URLs and keys in `.env.local`; add `.env.example` with names only; confirm `.env*.local` is in `.gitignore`. Verify: Supabase Studio opens locally; no secret is tracked by git. Security: the local stack binds to 0.0.0.0 with default keys and no Studio login, so run `npx supabase stop` when not testing, avoid public Wi-Fi while it runs, and keep only fake data locally.
- [x] **T0.8 Drizzle setup:** install Drizzle, the `postgres` driver, and Drizzle Kit; create `src/db/client.ts` with `prepare: false`; add `db:generate` and `db:migrate` scripts. Verify: an empty migration runs against the local stack.
- [ ] **T0.9 Cloud project (can wait until first deploy):** create the Supabase project in `ap-southeast-1` and the Vercel project with functions in `sin1`; use the transaction pooler URL (port 6543) on Vercel; set the same confirmation email template and auth settings as T3.1 in the cloud project; disable the Data API there. Verify: a deployed start page loads. (Design: Deployment)

## Phase 1: shared foundations

- [x] **T1.1 Money helpers** `parseRupiah` and `formatRupiah` in `src/lib/money.ts`. Covers R-ENT-3, R-ENT-4. Verify: unit tests for `50.000`, `50000`, `50rb`, `0`, negative, decimals, over the maximum, empty input.
- [x] **T1.2 Date helpers** in `src/lib/dates.ts`: today and month range in `Asia/Jakarta`. Covers R-LST-1, R-FST-1, R-ENT-7. Verify: unit tests with a fixed UTC instant at 00:30 WIB and 23:30 WIB, and the last day of a month.
- [x] **T1.3 Validation schemas** with Zod for account, asset, category, and each entry type. Covers R-ACC-1, R-AST-1, R-CAT-2, R-ENT-1 to R-ENT-3, R-ENT-9, R-ENT-15, R-ENT-16. Verify: unit tests for each schema's valid and invalid cases.

## Phase 2: database

- [x] **T2.1 Schema and constraints:** tables `accounts`, `assets`, `categories`, `entries` with checks, unique indexes, composite foreign keys, and indexes from the design. Covers R-ACC-2, R-AST-1, R-CAT-2, R-ENT-1 to R-ENT-3, R-ENT-8, R-ENT-9, R-ENT-15, R-ENT-16, R-FST-3. Verify: integration tests that each invalid row shape is rejected by the database.
- [x] **T2.2 RLS and `withUser`:** policies on every table and `src/server/with-user.ts`. Covers R-AUTH-7. Verify: two-user integration test; user B cannot read, update, delete, or reference user A's rows.
- [x] **T2.3 Seeding trigger** on `auth.users` insert creating the ten default categories. Covers R-AUTH-1, R-CAT-1. Verify: integration test creates a user and finds exactly those categories.

## Phase 3: sign-in

- [x] **T3.1 Sign-up, login, logout** pages with email confirmation on and password minimum 8, plus the `/auth/confirm` page and a `confirmation` email template in `supabase/config.jsonc` that links to it. Covers R-AUTH-1, R-AUTH-2, R-AUTH-3, R-AUTH-5, R-AUTH-8, R-AUTH-9, R-AUTH-10. Verify: Playwright flow on `http://127.0.0.1:3000` against the local stack (local Supabase captures confirmation emails); wrong password shows the generic message; an invalid link shows an error and no session.
- [ ] **T3.2 Password reset.** Covers R-AUTH-4, R-AUTH-11. A `recovery` email template links to `/auth/reset-password` (set it in the cloud project too). Verify: Playwright; same confirmation for known and unknown email; the new password works and the old one does not.
- [ ] **T3.3 Session guard** redirecting signed-out visitors. Covers R-AUTH-6. Verify: Playwright opens a signed-in page while signed out and lands on login.

## Phase 4: accounts, assets, categories

- [ ] **T4.1 Account service and page:** create, edit, archive, reopen, balance, negative warning. Covers R-ACC-1 to R-ACC-12. Verify: integration tests for opening-date rules, archive at Rp0 and not at Rp0, balance formula, edit of opening balance.
- [ ] **T4.2 Onboarding** first-account flow with start month, reusing the create action from T4.1. Covers R-ONB-1, R-ONB-2. Verify: integration test rejects a future start month; Playwright shows the prompt for a new user.
- [ ] **T4.3 Asset service and page:** create, rename, change opening date, archive, reopen, net contribution. Covers R-AST-1 to R-AST-6. Verify: integration tests for opening-date rules and net contribution.
- [ ] **T4.4 Category service and page:** add, rename, archive, reopen. Covers R-CAT-2 to R-CAT-5. Verify: integration tests for uniqueness per kind and rename showing on past entries.

## Phase 5: entries

- [ ] **T5.1 Entry service:** create, edit, delete for all five types with cross-row rules (opening dates with row lock, category kind, archived values, future date). Covers R-ENT-1 to R-ENT-16, R-ACC-5, R-AST-2. Verify: integration tests per rule, including refund and recompute after edit and delete.
- [ ] **T5.2 Entry forms** for each type with delete confirmation. Covers R-ENT-11, R-ENT-13, R-ENT-14. Verify: Playwright creates, edits, and deletes one entry of each type.
- [ ] **T5.3 Quick form:** amount focus, defaults by `created_at`, keep values after save, `client_request_id` regenerated after every save, disabled save while pending, numeric keypad. Covers R-FST-1 to R-FST-4, R-RSP-3. Verify: integration test for a repeated id and for two different entries in one open form; Playwright double tap saves once.
- [ ] **T5.4 Repeat ("ulangi").** Covers R-FST-5. Verify: Playwright; prefilled form dated today, nothing saved until save is pressed.

## Phase 6: list and spending

- [ ] **T6.1 Entry list** with per-type rows, filters (account, asset, category, type, date range), keyset pagination of 50. Covers R-LST-1 to R-LST-4. Verify: integration tests for source-or-destination filters and pagination with an edit between pages.
- [ ] **T6.2 Spending per category** with links to source entries. Covers R-SPD-1, R-SPD-2. Verify: integration test excludes transfers, contributions, and withdrawals and nets refunds; Playwright follows a total to its entries.

## Phase 7: acceptance

- [ ] **T7.1 Responsive pass** on every page at 360 px and 44 px tap targets. Covers R-RSP-1, R-RSP-2. Verify: Playwright checks no horizontal scroll on each page.
- [ ] **T7.2 Timed quick entry** on a real phone. Covers R-FST-6. Verify: manual run under 10 seconds, result recorded in `files.md`.
- [ ] **T7.3 Full check:** `npm run lint`, `npm test`, `npx playwright test`, `npm run build` all pass.

## Review notes

- Every R-* ID in `requirements.md` is covered by at least one task above.
- Riskiest tasks: T2.2 (isolation) and T5.1 (cross-row rules). Do them with tests first.
- T0.1 blocks every integration test.
