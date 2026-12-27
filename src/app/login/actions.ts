"use server";

import { redirect } from "next/navigation";
import { createSupabaseClient } from "@/server/supabase";

export type LoginState = { email: string; error?: string };

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: String(formData.get("password") ?? ""),
  });
  if (error) {
    console.error("login failed", error.code);
    // One message for both credential causes, so it never reveals whether the email exists (R-AUTH-3).
    const wrongCredentials =
      error.code === "invalid_credentials" ||
      error.code === "email_not_confirmed";
    return {
      email,
      error: wrongCredentials
        ? "Gagal masuk. Cek email, password, dan konfirmasi email kamu."
        : "Sedang ada gangguan atau terlalu banyak percobaan. Coba lagi nanti.",
    };
  }
  redirect("/");
}
