import { sql } from "drizzle-orm";
import { db } from "../db/client";

export type UserTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Runs fn as the `authenticated` role with auth.uid() = userId, so RLS applies to every query inside.
// userId must come from the verified session, never from request input.
export function withUser<T>(
  userId: string,
  fn: (tx: UserTx) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('request.jwt.claim.sub', ${userId}, true)`,
    );
    await tx.execute(sql`set local role authenticated`);
    return fn(tx);
  });
}
