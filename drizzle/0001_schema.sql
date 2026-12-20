CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"opening_balance" bigint NOT NULL,
	"opening_date" date NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "accounts_id_user_id_key" UNIQUE("id","user_id"),
	CONSTRAINT "accounts_type_check" CHECK ("accounts"."type" in ('bank', 'ewallet', 'cash')),
	CONSTRAINT "accounts_opening_balance_check" CHECK ("accounts"."opening_balance" >= 0),
	CONSTRAINT "accounts_name_length_check" CHECK (char_length("accounts"."name") between 1 and 50)
);
--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"opening_date" date NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "assets_id_user_id_key" UNIQUE("id","user_id"),
	CONSTRAINT "assets_name_length_check" CHECK (char_length("assets"."name") between 1 and 50)
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "categories_id_user_id_key" UNIQUE("id","user_id"),
	CONSTRAINT "categories_kind_check" CHECK ("categories"."kind" in ('income', 'expense')),
	CONSTRAINT "categories_name_length_check" CHECK (char_length("categories"."name") between 1 and 50)
);
--> statement-breakpoint
CREATE TABLE "entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"date" date NOT NULL,
	"amount" bigint NOT NULL,
	"note" text,
	"account_id" uuid NOT NULL,
	"to_account_id" uuid,
	"asset_id" uuid,
	"category_id" uuid,
	"client_request_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "entries_user_client_request_key" UNIQUE("user_id","client_request_id"),
	CONSTRAINT "entries_type_check" CHECK ("entries"."type" in ('income', 'expense', 'transfer', 'contribution', 'withdrawal')),
	CONSTRAINT "entries_shape_check" CHECK ((
        ("entries"."type" = 'income' and "entries"."to_account_id" is null and "entries"."asset_id" is null and "entries"."category_id" is not null and "entries"."amount" > 0)
        or ("entries"."type" = 'expense' and "entries"."to_account_id" is null and "entries"."asset_id" is null and "entries"."category_id" is not null and "entries"."amount" <> 0)
        or ("entries"."type" = 'transfer' and "entries"."to_account_id" is not null and "entries"."to_account_id" <> "entries"."account_id" and "entries"."asset_id" is null and "entries"."category_id" is null and "entries"."amount" > 0)
        or ("entries"."type" in ('contribution', 'withdrawal') and "entries"."to_account_id" is null and "entries"."asset_id" is not null and "entries"."category_id" is null and "entries"."amount" > 0)
      )),
	CONSTRAINT "entries_amount_cap_check" CHECK (abs("entries"."amount") <= 999999999999),
	CONSTRAINT "entries_note_length_check" CHECK (char_length("entries"."note") <= 200)
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "assets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_account_fk" FOREIGN KEY ("account_id","user_id") REFERENCES "public"."accounts"("id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_to_account_fk" FOREIGN KEY ("to_account_id","user_id") REFERENCES "public"."accounts"("id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_asset_fk" FOREIGN KEY ("asset_id","user_id") REFERENCES "public"."assets"("id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_category_fk" FOREIGN KEY ("category_id","user_id") REFERENCES "public"."categories"("id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "accounts_user_name_key" ON "accounts" USING btree ("user_id",lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "assets_user_name_key" ON "assets" USING btree ("user_id",lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "categories_user_kind_name_key" ON "categories" USING btree ("user_id","kind",lower("name"));--> statement-breakpoint
CREATE INDEX "entries_list_idx" ON "entries" USING btree ("user_id","date" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "entries_account_idx" ON "entries" USING btree ("user_id","account_id");--> statement-breakpoint
CREATE INDEX "entries_to_account_idx" ON "entries" USING btree ("user_id","to_account_id");--> statement-breakpoint
CREATE INDEX "entries_asset_idx" ON "entries" USING btree ("user_id","asset_id");--> statement-breakpoint
CREATE INDEX "entries_category_idx" ON "entries" USING btree ("user_id","category_id");