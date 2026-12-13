import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

// Cached on globalThis so dev hot reloads reuse one pool instead of leaking connections.
const globalForDb = globalThis as { sql?: ReturnType<typeof postgres> };
// prepare: false because the Supabase transaction pooler does not support prepared statements.
const sql = globalForDb.sql ?? postgres(url, { prepare: false });
if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;

export const db = drizzle(sql);
