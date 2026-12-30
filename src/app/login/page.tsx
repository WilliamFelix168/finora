import Link from "next/link";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <h1 className="text-2xl">Masuk Jadi Aset</h1>
      <LoginForm />
      <Link
        className="inline-flex min-h-11 items-center underline"
        href="/forgot-password"
      >
        Lupa password?
      </Link>
    </main>
  );
}
