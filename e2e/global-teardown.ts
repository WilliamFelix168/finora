import postgres from "postgres";

// Removes the users the browser tests created on the local stack.
export default async function teardown() {
  process.loadEnvFile(".env.local");
  const url = process.env.DATABASE_URL as string;
  // Never delete users outside the local stack.
  if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) return;

  const sql = postgres(url);
  try {
    await sql.begin(async (tx) => {
      for (const table of ["entries", "accounts", "assets", "categories"]) {
        await tx`delete from ${tx(table)} where user_id in (select id from auth.users where email like 'e2e-%@mail.test')`;
      }
      await tx`delete from auth.users where email like 'e2e-%@mail.test'`;
    });
  } finally {
    await sql.end();
  }
}
