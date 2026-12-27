"use server";

import { signUpSchema } from "@/lib/validation";
import { createSupabaseClient } from "@/server/supabase";

export type SignUpState = { email: string; error?: string; sent?: boolean };

export async function signUp(
  _previous: SignUpState,
  formData: FormData,
): Promise<SignUpState> {
  const email = String(formData.get("email") ?? "");
  const input = signUpSchema.safeParse({
    email,
    password: formData.get("password"),
  });
  if (!input.success) return { email, error: input.error.issues[0].message };

  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.signUp(input.data);
  if (error) {
    console.error("signUp failed", error.code);
    return { email, error: "Pendaftaran gagal. Coba lagi nanti." };
  }
  return { email, sent: true };
}
