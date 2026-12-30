"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resetPassword } from "./actions";

export function ResetForm({ tokenHash }: { tokenHash: string }) {
  const [state, formAction, pending] = useActionState(resetPassword, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="token_hash" value={tokenHash} />
      <div className="flex flex-col gap-1">
        <label htmlFor="password">Password baru (minimal 8 karakter)</label>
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
        {pending ? "Memproses..." : "Simpan password"}
      </Button>
    </form>
  );
}
