import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseClient } from "./supabase";

/** Signed-in user id for withUser. src/proxy.ts already asked Auth whether the session was revoked. */
export async function requireUserId(): Promise<string> {
  // Supabase reads the clock, so this must run at request time, not while prerendering.
  await connection();
  const supabase = await createSupabaseClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/login");
  return data.claims.sub;
}
