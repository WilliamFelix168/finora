"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signUp } from "./actions";

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUp, { email: "" });

  if (state.sent) {
    return <output>Cek email kamu untuk mengaktifkan akun.</output>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="email">Email</label>
        <Input
          id="email"
          className="h-11"
          type="email"
          name="email"
          autoComplete="email"
          defaultValue={state.email}
          required
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="password">Password (minimal 8 karakter)</label>
        <Input
          id="password"
          className="h-11"
          type="password"
          name="password"
          autoComplete="new-password"
          required
        />
      </div>
      {state.error && (
        <p role="alert" className="text-destructive">
          {state.error}
        </p>
      )}
      <Button className="h-11" type="submit" disabled={pending}>
        {pending ? "Memproses..." : "Daftar"}
      </Button>
    </form>
  );
}
