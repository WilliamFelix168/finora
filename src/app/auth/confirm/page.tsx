import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { confirmEmail } from "./actions";

// Opening the link only shows a button, so email scanners cannot use up the token.
async function ConfirmForm({
  searchParams,
}: Pick<PageProps<"/auth/confirm">, "searchParams">) {
  const { token_hash, failed } = await searchParams;
  if (typeof token_hash !== "string" || !token_hash) {
    redirect("/auth/invalid-link");
  }
  return (
    <form action={confirmEmail} className="flex flex-col gap-4">
      <input type="hidden" name="token_hash" value={token_hash} />
      {failed && (
        <p role="alert" className="text-destructive">
          Sedang ada gangguan. Coba tekan lagi sebentar.
        </p>
      )}
      <Button className="h-11 w-full" type="submit">
        Konfirmasi
      </Button>
    </form>
  );
}

export default function ConfirmPage({
  searchParams,
}: PageProps<"/auth/confirm">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <h1 className="text-2xl">Konfirmasi email</h1>
      <p>
        Tekan tombol ini hanya kalau kamu sendiri yang baru mendaftar di Jadi
        Aset.
      </p>
      <Suspense fallback={<p>Memuat...</p>}>
        <ConfirmForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
