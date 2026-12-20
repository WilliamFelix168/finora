import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  foreignKey,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

const userId = () =>
  uuid("user_id")
    .notNull()
    .references(() => authUsers.id, { onDelete: "restrict" });

const archivedAt = () => timestamp("archived_at", { withTimezone: true });

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    openingBalance: bigint("opening_balance", { mode: "number" }).notNull(),
    openingDate: date("opening_date", { mode: "string" }).notNull(),
    archivedAt: archivedAt(),
  },
  (t) => [
    unique("accounts_id_user_id_key").on(t.id, t.userId),
    uniqueIndex("accounts_user_name_key").on(t.userId, sql`lower(${t.name})`),
    check("accounts_type_check", sql`${t.type} in ('bank', 'ewallet', 'cash')`),
    check("accounts_opening_balance_check", sql`${t.openingBalance} >= 0`),
    check(
      "accounts_name_length_check",
      sql`char_length(${t.name}) between 1 and 50`,
    ),
  ],
);

export const assets = pgTable(
  "assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    name: text("name").notNull(),
    openingDate: date("opening_date", { mode: "string" }).notNull(),
    archivedAt: archivedAt(),
  },
  (t) => [
    unique("assets_id_user_id_key").on(t.id, t.userId),
    uniqueIndex("assets_user_name_key").on(t.userId, sql`lower(${t.name})`),
    check(
      "assets_name_length_check",
      sql`char_length(${t.name}) between 1 and 50`,
    ),
  ],
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    archivedAt: archivedAt(),
  },
  (t) => [
    unique("categories_id_user_id_key").on(t.id, t.userId),
    uniqueIndex("categories_user_kind_name_key").on(
      t.userId,
      t.kind,
      sql`lower(${t.name})`,
    ),
    check("categories_kind_check", sql`${t.kind} in ('income', 'expense')`),
    check(
      "categories_name_length_check",
      sql`char_length(${t.name}) between 1 and 50`,
    ),
  ],
);

export const entries = pgTable(
  "entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    type: text("type").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(),
    note: text("note"),
    accountId: uuid("account_id").notNull(),
    toAccountId: uuid("to_account_id"),
    assetId: uuid("asset_id"),
    categoryId: uuid("category_id"),
    clientRequestId: uuid("client_request_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    // Composite FKs: an entry can only point at rows owned by the same user.
    foreignKey({
      name: "entries_account_fk",
      columns: [t.accountId, t.userId],
      foreignColumns: [accounts.id, accounts.userId],
    }).onDelete("restrict"),
    foreignKey({
      name: "entries_to_account_fk",
      columns: [t.toAccountId, t.userId],
      foreignColumns: [accounts.id, accounts.userId],
    }).onDelete("restrict"),
    foreignKey({
      name: "entries_asset_fk",
      columns: [t.assetId, t.userId],
      foreignColumns: [assets.id, assets.userId],
    }).onDelete("restrict"),
    foreignKey({
      name: "entries_category_fk",
      columns: [t.categoryId, t.userId],
      foreignColumns: [categories.id, categories.userId],
    }).onDelete("restrict"),
    unique("entries_user_client_request_key").on(t.userId, t.clientRequestId),
    check(
      "entries_type_check",
      sql`${t.type} in ('income', 'expense', 'transfer', 'contribution', 'withdrawal')`,
    ),
    check(
      "entries_shape_check",
      sql`(
        (${t.type} = 'income' and ${t.toAccountId} is null and ${t.assetId} is null and ${t.categoryId} is not null and ${t.amount} > 0)
        or (${t.type} = 'expense' and ${t.toAccountId} is null and ${t.assetId} is null and ${t.categoryId} is not null and ${t.amount} <> 0)
        or (${t.type} = 'transfer' and ${t.toAccountId} is not null and ${t.toAccountId} <> ${t.accountId} and ${t.assetId} is null and ${t.categoryId} is null and ${t.amount} > 0)
        or (${t.type} in ('contribution', 'withdrawal') and ${t.toAccountId} is null and ${t.assetId} is not null and ${t.categoryId} is null and ${t.amount} > 0)
      )`,
    ),
    check("entries_amount_cap_check", sql`abs(${t.amount}) <= 999999999999`),
    check("entries_note_length_check", sql`char_length(${t.note}) <= 200`),
    index("entries_list_idx").on(t.userId, t.date.desc(), t.id.desc()),
    index("entries_account_idx").on(t.userId, t.accountId),
    index("entries_to_account_idx").on(t.userId, t.toAccountId),
    index("entries_asset_idx").on(t.userId, t.assetId),
    index("entries_category_idx").on(t.userId, t.categoryId),
  ],
);
