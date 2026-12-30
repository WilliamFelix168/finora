"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { archive, reopen } from "./actions";

export function ArchiveButton({
  id,
  archived,
}: {
  id: string;
  archived: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    archived ? reopen : archive,
    {},
  );

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      {state.error && (
        <p role="alert" className="text-destructive">
          {state.error}
        </p>
      )}
      <Button
        className="h-11"
        variant="outline"
        type="submit"
        disabled={pending}
      >
        {archived ? "Buka lagi" : "Arsipkan"}
      </Button>
    </form>
  );
}
