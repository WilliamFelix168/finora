"use server";

import { redirect } from "next/navigation";
import { createSupabaseClient } from "@/server/supabase";

export async function confirmEmail(formData: FormData) {
  const tokenHash = String(formData.get("token_hash") ?? "");
  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.verifyOtp({
    type: "email",
    token_hash: tokenHash,
  });
  if (error?.code === "otp_expired") redirect("/auth/invalid-link");
  if (error) {
    // The token may still be good (outage, rate limit), so keep it and let the user retry.
    console.error("confirm failed", error.code);
    const query = new URLSearchParams({ token_hash: tokenHash, failed: "1" });
    redirect(`/auth/confirm?${query}`);
  }
  redirect("/");
}
