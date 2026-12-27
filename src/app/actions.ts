"use server";

import { redirect } from "next/navigation";
import { createSupabaseClient } from "@/server/supabase";

export async function logout() {
  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.signOut();
  // On failure the session is still alive, so never pretend the user is signed out.
  if (error) throw error;
  redirect("/login");
}
