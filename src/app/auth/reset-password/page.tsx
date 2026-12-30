import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ResetForm } from "./reset-form";

async function Form({
  searchParams,
}: Pick<PageProps<"/auth/reset-password">, "searchParams">) {
  const { token_hash } = await searchParams;
  if (typeof token_hash !== "string" || !token_hash) {
    redirect("/auth/invalid-link");
  }
  return <ResetForm tokenHash={token_hash} />;
}

export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/auth/reset-password">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <h1 className="text-2xl">Password baru</h1>
      <Suspense fallback={<p>Memuat...</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
