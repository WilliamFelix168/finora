import Link from "next/link";

export default function InvalidLinkPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 px-4 py-12">
      <h1 className="text-2xl">Link tidak berlaku</h1>
      <p>Link salah, sudah dipakai, atau kedaluwarsa.</p>
      <Link
        className="inline-flex min-h-11 items-center underline"
        href="/login"
      >
        Ke halaman masuk
      </Link>
    </main>
  );
}
