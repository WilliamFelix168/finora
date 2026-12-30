# Accounts and entries: requirements

Status: draft for user review (2026-12-13). Source: grill rounds 1 to 4 in `files.md`.
App: Jadi Aset. UI language: Indonesian. Currency: IDR only. Delivery: responsive web app.

## Scope

This module covers sign-in, accounts, categories, simple assets (name and opening date only), and the entries **income**, **expense**, **transfer**, **contribution**, and **withdrawal**, plus the entry list and per-category spending.

Asset valuations, opening asset values, and the portfolio total belong to a later valuation module. They are deferred so this module can already record money moved into and out of investments, which the Rasio jadi aset needs. Valuation is not part of the ratio.

## User stories

- **US-1.** As a user, I want to sign in with my own email and password, so that only I can see and change my records.
- **US-2.** As a user, I want to add my bank, e-wallet, and cash accounts with opening balances, so that I can see all my money in one place.
- **US-3.** As a user, I want to record my daily expenses in a category, so that I can see where my money goes.
- **US-4.** As a user, I want to record an expense or income in under 10 seconds, so that I keep logging every day.
- **US-5.** As a user, I want to record money I move into or take out of an investment asset, so that I can see how much of my income became assets.

## Business rules

- Amounts are whole rupiah. Display format: `Rp50.000`.
- A date has no time of day. "Today" and month boundaries use the `Asia/Jakarta` time zone.
- An opening balance is a zero point. It is never income.
- A refund is an expense with a negative amount in its original category. It is never income.
- Money moved between tracked accounts is a transfer, not income or expense.
- A contribution moves money from an account to an asset. It reduces the account balance and is never an expense. A withdrawal moves money from an asset to an account. It increases the account balance and is never income.
- Used accounts and categories are archived, never deleted.
- Deleting an entry is permanent. There is no audit trail and no month locking.

## Out of scope

- Asset valuations, opening asset values, and the portfolio total (valuation module). Approved Q14 gave assets an opening date and an opening value as a zero point; the date is kept here, the value is deferred.
- Rasio jadi aset and the full monthly summary (summary module).
- Billing and paid plans, bulk paste entry, PWA install, Google login, account deletion, bank connections, multi-currency, credit cards, Q&A bot.

## Acceptance criteria

### Sign-in and data isolation (US-1)

- **R-AUTH-1.** WHEN a visitor submits a valid email and a password of 8 to 72 characters, THE SYSTEM SHALL create the user, create the seeded categories for that user, and ask the user to check their email.
- **R-AUTH-8.** WHEN a user opens a valid confirmation link and chooses "Konfirmasi", THE SYSTEM SHALL sign the user in. Opening the link alone SHALL NOT use it up.
- **R-AUTH-9.** WHEN a user confirms with an expired, used, or invalid link, THE SYSTEM SHALL show an error and create no session.
- **R-AUTH-10.** WHEN a visitor submits sign-up with an email that is already registered, THE SYSTEM SHALL show the same message as for a new email.
- **R-AUTH-2.** WHEN a user submits correct credentials, THE SYSTEM SHALL sign the user in.
- **R-AUTH-3.** WHEN a user submits wrong credentials, THE SYSTEM SHALL show one generic error that does not reveal whether the email exists.
- **R-AUTH-4.** WHEN a user requests a password reset for an email, THE SYSTEM SHALL send reset instructions if the account exists and show the same confirmation either way.
- **R-AUTH-5.** WHEN a user chooses logout, THE SYSTEM SHALL end the session.
- **R-AUTH-11.** WHEN a user submits a new password of 8 to 72 characters through a valid reset link, THE SYSTEM SHALL change the password, sign the user in, and sign out all other devices. IF the link is expired, used, or invalid, THE SYSTEM SHALL show an error and change nothing.
- **R-AUTH-6.** WHEN a signed-out visitor opens a signed-in page, THE SYSTEM SHALL redirect to the login page.
- **R-AUTH-7.** WHEN user A reads or changes a record owned by user B through any page, API, or direct request, THE SYSTEM SHALL refuse and not reveal whether the record exists.

### Onboarding (US-2)

- **R-ONB-1.** WHEN a signed-in user has no account, THE SYSTEM SHALL show a prompt to create the first account on every signed-in page instead of an empty screen.
- **R-ONB-2.** WHEN a user creates the first account, THE SYSTEM SHALL require a start month, reject a start month after the current month, and set that account's opening date to the 1st of that month.

### Accounts (US-2)

- **R-ACC-1.** WHEN a user creates an account, THE SYSTEM SHALL require a name (1 to 50 characters), a type (bank, e-wallet, or cash), and an opening balance (whole rupiah, zero or more).
- **R-ACC-2.** WHEN a user creates an account whose name already exists for that user (including archived accounts), THE SYSTEM SHALL reject it with a clear message.
- **R-ACC-3.** WHEN a user creates an account after the first, THE SYSTEM SHALL default its opening date to today and SHALL reject an opening date earlier than the first account's opening date or later than today.
- **R-ACC-4.** WHEN an account is created, THE SYSTEM SHALL NOT change the balance of any other account or the totals of any month before the new account's opening date.
- **R-ACC-5.** WHEN a user submits an entry dated before the opening date of an account it uses, THE SYSTEM SHALL reject it.
- **R-ACC-6.** WHEN a user changes an account's opening date, THE SYSTEM SHALL accept it only if no entry on that account is dated earlier than the new date.
- **R-ACC-7.** WHEN a user archives an account whose balance is Rp0, THE SYSTEM SHALL hide it from forms for new entries and keep its history.
- **R-ACC-8.** WHEN a user archives an account whose balance is not Rp0, THE SYSTEM SHALL refuse and tell the user to transfer the balance first.
- **R-ACC-9.** THE SYSTEM SHALL calculate an account balance as: opening balance + income − expense + transfers in − transfers out − contributions + withdrawals, using all entries on that account.
- **R-ACC-10.** WHEN an account balance is below Rp0, THE SYSTEM SHALL still allow entries and SHALL show a warning on that account.
- **R-ACC-11.** WHEN a user reopens an archived account, THE SYSTEM SHALL make it available again for new entries.
- **R-ACC-12.** WHEN a user edits an account's name or opening balance, THE SYSTEM SHALL apply the rules of R-ACC-1 and R-ACC-2 and recompute that account's balance, so a mistyped opening balance can be corrected.

### Categories (US-3)

- **R-CAT-1.** WHEN a user signs up, THE SYSTEM SHALL provide expense categories Makan, Transport, Belanja, Tagihan, Hiburan, Kesehatan, Lainnya and income categories Gaji, Bonus, Lainnya.
- **R-CAT-2.** WHEN a user adds or renames a category, THE SYSTEM SHALL require 1 to 50 characters and a name unique within that user's categories of the same kind (income or expense).
- **R-CAT-3.** WHEN a user renames a category, THE SYSTEM SHALL show the new name on all past entries of that category.
- **R-CAT-4.** WHEN a user archives a category, THE SYSTEM SHALL hide it from forms for new entries and keep showing it on existing entries.
- **R-CAT-5.** WHEN a user reopens an archived category, THE SYSTEM SHALL make it available again for new entries.

### Assets (US-5)

- **R-AST-1.** WHEN a user creates an asset, THE SYSTEM SHALL require a name (1 to 50 characters) unique among that user's assets, including archived ones, and an opening date that defaults to today, is not earlier than the first account's opening date, and is not later than today.
- **R-AST-2.** WHEN a user submits a contribution or withdrawal dated before the opening date of its asset, THE SYSTEM SHALL reject it.
- **R-AST-3.** WHEN a user changes an asset's opening date, THE SYSTEM SHALL accept it only if no entry on that asset is dated earlier than the new date.
- **R-AST-4.** WHEN a user renames an asset, THE SYSTEM SHALL apply the rules of R-AST-1 for names and show the new name on all past entries.
- **R-AST-5.** WHEN a user archives an asset, THE SYSTEM SHALL hide it from forms for new entries and keep its history. WHEN a user reopens it, THE SYSTEM SHALL make it available again.
- **R-AST-6.** THE SYSTEM SHALL show per asset its net contribution (contributions − withdrawals), and WHEN a user selects it, SHALL open the entry list filtered to that asset with no date limit, so the listed entries add up to the shown number.

### Entries (US-3)

- **R-ENT-1.** WHEN a user saves an income or expense, THE SYSTEM SHALL require date, amount, account, and category, and accept an optional note.
- **R-ENT-2.** WHEN a user saves a transfer, THE SYSTEM SHALL require date, amount, source account, and destination account, accept an optional note, and not use a category.
- **R-ENT-3.** WHEN a user saves an entry, THE SYSTEM SHALL require an amount that is a whole number of rupiah, not Rp0, and not above Rp999.999.999.999.
- **R-ENT-4.** WHEN a user types an amount as `50.000`, `50000`, or `50rb`, THE SYSTEM SHALL read each as Rp50.000.
- **R-ENT-5.** WHEN a user saves an income, transfer, contribution, or withdrawal with a negative amount, THE SYSTEM SHALL reject it.
- **R-ENT-6.** WHEN a user saves an expense with a negative amount, THE SYSTEM SHALL record it as a refund that reduces spending in that category.
- **R-ENT-7.** WHEN a user saves an entry dated after today, THE SYSTEM SHALL reject it.
- **R-ENT-8.** WHEN a user saves a transfer with the same source and destination account, THE SYSTEM SHALL reject it with a clear message.
- **R-ENT-9.** WHEN a user saves an entry with a note longer than 200 characters, THE SYSTEM SHALL reject it.
- **R-ENT-10.** WHEN a user selects a category for an income, THE SYSTEM SHALL offer only income categories, and for an expense only expense categories.
- **R-ENT-11.** WHEN a user edits an entry, THE SYSTEM SHALL allow changing any field except its type, and SHALL apply all validation rules again.
- **R-ENT-12.** WHEN a user edits or deletes an entry in any month, THE SYSTEM SHALL recompute the affected account balances and category totals.
- **R-ENT-13.** WHEN a user chooses delete, THE SYSTEM SHALL ask for confirmation and, on confirmation, delete the entry permanently.
- **R-ENT-14.** WHEN a user edits an entry that uses an archived account or category, THE SYSTEM SHALL keep that value until the user changes it.
- **R-ENT-15.** WHEN a user saves a contribution, THE SYSTEM SHALL require date, amount, source account, and destination asset, accept an optional note, and not use a category.
- **R-ENT-16.** WHEN a user saves a withdrawal, THE SYSTEM SHALL require date, amount, source asset, and destination account, accept an optional note, and not use a category.

### Entry list and spending view (US-3)

- **R-LST-1.** WHEN a user opens the entry list, THE SYSTEM SHALL show the current month in `Asia/Jakarta`, newest first, each row showing date, type, amount, and note, plus by type: income and expense show account and category; transfer shows source and destination accounts; contribution shows source account and destination asset; withdrawal shows source asset and destination account.
- **R-LST-2.** WHEN a user filters by account, asset, category, type, or a date range, THE SYSTEM SHALL show only matching entries. An account or asset filter SHALL match entries where it is either the source or the destination. A chosen date range replaces the default current month.
- **R-LST-3.** WHEN a list has more than 50 matching entries, THE SYSTEM SHALL show the first 50 with a "muat lagi" control for the next 50.
- **R-LST-4.** THE SYSTEM SHALL calculate balances and category totals from all entries, not only the loaded rows.
- **R-SPD-1.** WHEN a user selects a month, THE SYSTEM SHALL show the total expense per category for that month, net of refunds, excluding transfers, contributions, and withdrawals.
- **R-SPD-2.** WHEN a user selects a category total, THE SYSTEM SHALL open the list of entries that make up that total.

### Fast entry (US-4)

- **R-FST-1.** WHEN a user opens the quick form, THE SYSTEM SHALL focus the amount field, default the date to today in `Asia/Jakarta`, and prefill the last used account and category, remembered separately for income and expense.
- **R-FST-2.** WHEN a user saves from the quick form, THE SYSTEM SHALL clear the amount and note, keep the date, account, and category, and show a "tersimpan" confirmation.
- **R-FST-3.** WHILE a save is in progress, THE SYSTEM SHALL disable the save control so a double tap or double Enter cannot create a duplicate entry.
- **R-FST-4.** WHEN the amount is empty, THE SYSTEM SHALL NOT save.
- **R-FST-5.** WHEN a user chooses "ulangi" on an entry, THE SYSTEM SHALL open a form prefilled with that entry's data, dated today, and SHALL save only after the user presses save.
- **R-FST-6.** WHEN a user opens the quick form and accepts the prefilled account and category, THE SYSTEM SHALL let the user enter an amount and save in under 10 seconds. Verify by a timed manual run on a phone.

### Responsive layout

- **R-RSP-1.** THE SYSTEM SHALL let every page of this module be used at 360 px width without horizontal scrolling.
- **R-RSP-2.** THE SYSTEM SHALL make every tappable control at least 44 px by 44 px.
- **R-RSP-3.** WHEN the user focuses the amount field on a phone, THE SYSTEM SHALL show the numeric keypad.

## Open items for design.md

- Mechanism for R-AUTH-7 (Drizzle connects as a role that bypasses RLS by default).
- How amounts and dates are stored and how balances are computed efficiently.
- Password minimum length and session length.
