"use server";

import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { createSupabaseClient } from "@/server/supabase";

export type ForgotState = { error?: string; sent?: boolean };

export async function requestReset(
  _previous: ForgotState,
  formData: FormData,
): Promise<ForgotState> {
  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    String(formData.get("email") ?? ""),
  );
  if (error) console.error("reset request failed", error.code);
  // Only an outage is reported; any other error could reveal that the email exists (R-AUTH-4).
  if (isAuthRetryableFetchError(error)) {
    return { error: "Sedang ada gangguan. Coba lagi nanti." };
  }
  return { sent: true };
}
