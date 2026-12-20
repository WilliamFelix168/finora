import { existsSync } from "node:fs";
import postgres from "postgres";
import { afterAll, expect, it } from "vitest";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const sql = postgres(process.env.DATABASE_URL as string, {
  max: 1,
  onnotice: () => {},
});
afterAll(() => sql.end());

const ROLLBACK = Symbol("rollback");

// R-CAT-1: seeded categories, exactly as written in the requirements.
const EXPECTED = [
  ["expense", "Hiburan"],
  ["expense", "Kesehatan"],
  ["expense", "Lainnya"],
  ["expense", "Makan"],
  ["expense", "Belanja"],
  ["expense", "Tagihan"],
  ["expense", "Transport"],
  ["income", "Bonus"],
  ["income", "Gaji"],
  ["income", "Lainnya"],
].sort();

it("creates exactly the ten default categories when a user is inserted into auth.users", async () => {
  try {
    await sql.begin(async (tx) => {
      const [user] =
        await tx`insert into auth.users (id) values (gen_random_uuid()) returning id`;
      const rows =
        await tx`select kind, name, archived_at from categories where user_id = ${user.id}`;
      expect(rows.map((r) => [r.kind, r.name]).sort()).toEqual(EXPECTED);
      expect(rows.every((r) => r.archived_at === null)).toBe(true);
      throw ROLLBACK;
    });
  } catch (error) {
    if (error !== ROLLBACK) throw error;
  }
});

it("gives each user their own set", async () => {
  try {
    await sql.begin(async (tx) => {
      const [a] =
        await tx`insert into auth.users (id) values (gen_random_uuid()) returning id`;
      const [b] =
        await tx`insert into auth.users (id) values (gen_random_uuid()) returning id`;
      const rows =
        await tx`select user_id from categories where user_id in (${a.id}, ${b.id})`;
      expect(rows.filter((r) => r.user_id === a.id)).toHaveLength(10);
      expect(rows.filter((r) => r.user_id === b.id)).toHaveLength(10);
      throw ROLLBACK;
    });
  } catch (error) {
    if (error !== ROLLBACK) throw error;
  }
});

// Real sign-up inserts into auth.users as supabase_auth_admin, which has no access to public.categories
// and is subject to RLS. postgres (used above) bypasses both, so only this role proves the SECURITY DEFINER path.
// Committed data on a separate connection, cleaned up below. Assumes the local-stack password for that role.
it("seeds when the insert is made as supabase_auth_admin, the role sign-up uses", async () => {
  const url = new URL(process.env.DATABASE_URL as string);
  url.username = "supabase_auth_admin";
  const authAdmin = postgres(url.href, { max: 1, onnotice: () => {} });
  let id = "";
  try {
    [{ id }] =
      await authAdmin`insert into auth.users (id) values (gen_random_uuid()) returning id`;
    const rows =
      await sql`select kind, name from categories where user_id = ${id}`;
    expect(rows).toHaveLength(10);
  } finally {
    await authAdmin.end();
    if (id) {
      await sql`delete from categories where user_id = ${id}`;
      await sql`delete from auth.users where id = ${id}`;
    }
  }
});
