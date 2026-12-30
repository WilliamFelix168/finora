"use client";

import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ACCOUNT_TYPES } from "@/lib/account-types";
import { type AccountValues, saveAccount } from "./actions";

export function AccountForm({
  id,
  defaults,
  today,
}: {
  id?: string;
  defaults: AccountValues;
  today: string;
}) {
  const [state, formAction, pending] = useActionState(saveAccount, {});
  const field = useId();
  // React resets the form after an action, so a rejected submit must bring its values back.
  const values = state.values ?? defaults;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {id && <input type="hidden" name="id" value={id} />}
      <div className="flex flex-col gap-1">
        <label htmlFor={`${field}-name`}>Nama akun</label>
        <Input
          id={`${field}-name`}
          className="h-11"
          name="name"
          maxLength={50}
          defaultValue={values.name}
          required
        />
      </div>
      <fieldset>
        <legend>Jenis</legend>
        <div className="flex flex-wrap gap-x-4">
          {ACCOUNT_TYPES.map(([type, label]) => (
            <label
              key={type}
              className="flex min-h-11 items-center gap-2 whitespace-nowrap"
            >
              <input
                type="radio"
                name="type"
                value={type}
                defaultChecked={values.type === type}
                className="size-5 accent-primary"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${field}-balance`}>Saldo awal</label>
        <Input
          id={`${field}-balance`}
          className="h-11"
          name="openingBalance"
          inputMode="numeric"
          placeholder="Contoh: 1.500.000"
          defaultValue={values.openingBalance}
          required
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${field}-date`}>Tanggal mulai</label>
        <Input
          id={`${field}-date`}
          className="h-11"
          type="date"
          name="openingDate"
          max={today}
          defaultValue={values.openingDate}
          required
        />
      </div>
      {state.error && (
        <p role="alert" className="text-destructive">
          {state.error}
        </p>
      )}
      {state.saved && <output>Akun tersimpan.</output>}
      <Button className="h-11" type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Simpan"}
      </Button>
    </form>
  );
}
