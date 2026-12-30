import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { createSupabaseClient } from "@/server/supabase";
import { logout } from "./actions";

// Shows whose account is open, so a user notices if it is not theirs.
async function AccountEmail() {
  // Supabase reads the clock, so this must run at request time, not while prerendering.
  await connection();
  const supabase = await createSupabaseClient();
  const { data } = await supabase.auth.getClaims();
  return <p className="break-all">Masuk sebagai {data?.claims.email}</p>;
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <h1 className="text-2xl">Jadi Aset</h1>
      <Suspense fallback={<p>Memuat akun...</p>}>
        <AccountEmail />
      </Suspense>
      <Link
        className="inline-flex min-h-11 items-center underline"
        href="/accounts"
      >
        Akun dan saldo
      </Link>
      <form action={logout}>
        <Button className="h-11 w-full" type="submit">
          Keluar
        </Button>
      </form>
    </main>
  );
}
