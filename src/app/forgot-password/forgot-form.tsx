"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestReset } from "./actions";

export function ForgotForm() {
  const [state, formAction, pending] = useActionState(requestReset, {});

  if (state.sent) {
    return (
      <output>
        Kalau email itu terdaftar, link atur ulang password sudah dikirim.
      </output>
    );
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
          required
        />
      </div>
      {state.error && (
        <p role="alert" className="text-destructive">
          {state.error}
        </p>
      )}
      <Button className="h-11" type="submit" disabled={pending}>
        {pending ? "Memproses..." : "Kirim link"}
      </Button>
    </form>
  );
}
