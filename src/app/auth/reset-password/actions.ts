"use server";

import { redirect } from "next/navigation";
import { signUpSchema } from "@/lib/validation";
import { createSupabaseClient } from "@/server/supabase";

export type ResetState = { error?: string };

export async function resetPassword(
  _previous: ResetState,
  formData: FormData,
): Promise<ResetState> {
  // Checked before verifyOtp, so a short password does not use up the link.
  const password = signUpSchema.shape.password.safeParse(
    formData.get("password"),
  );
  if (!password.success) return { error: password.error.issues[0].message };

  const supabase = await createSupabaseClient();
  const verified = await supabase.auth.verifyOtp({
    type: "recovery",
    token_hash: String(formData.get("token_hash") ?? ""),
  });
  if (verified.error?.code === "otp_expired") redirect("/auth/invalid-link");
  if (verified.error) {
    console.error("reset verify failed", verified.error.code);
    return { error: "Sedang ada gangguan. Coba lagi sebentar." };
  }

  const { error } = await supabase.auth.updateUser({ password: password.data });
  // same_password: the account already has the password the user asked for.
  if (error && error.code !== "same_password") {
    console.error("reset update failed", error.code);
    // The link is used up now, so end the recovery session and ask for a new one.
    await supabase.auth.signOut();
    return { error: "Password belum diganti. Minta link baru." };
  }
  // A reset may mean someone else knows the old password.
  const others = await supabase.auth.signOut({ scope: "others" });
  if (others.error) throw others.error;
  redirect("/");
}
